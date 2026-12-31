import { NextRequest } from 'next/server'
import { z } from 'zod'
import { rateLimit, clientKey, tooManyRequests } from '@/lib/rate-limit'
import { modelTimeoutMs } from '@/lib/agent-budget'
import { MODELS, shouldFailover, isUnusableStop } from '@/lib/models'
import { anthropicRoutes, routedFetch } from '@/lib/providers/gateway'
import { reserveRun, meter, isOwnerBypass, isSameOriginBrowser, isLikelyBot } from '@/lib/agent-quota'
import { sequenceStats } from '@/lib/amino-acids'
import { chargeAtPH, isoelectricPoint, synthesisDifficulty } from '@/lib/peptide-properties'

// Research-use AI analysis of a designed peptide sequence. Mirrors the fetch
// pattern in /api/chat (no SDK dependency). Returns markdown text.

const MAX_SEQUENCE_LEN = 200 // residues; longer designs aren't bench-realistic here

const analyzeBody = z.object({
  sequence: z.string().max(MAX_SEQUENCE_LEN + 100).transform((value) => value.trim().toUpperCase())
    .pipe(z.string().min(2).max(MAX_SEQUENCE_LEN).regex(/^[ACDEFGHIKLMNPQRSTVWY]+$/)),
  pH: z.number().min(0).max(14).optional(),
  properties: z.record(z.string().min(1).max(64), z.union([z.string().max(128), z.number()]))
    .refine((value) => Object.keys(value).length <= 24).optional(),
})

// Why the reader is seeing the calculated reference instead of a model's analysis.
const REFERENCE_NOTE = {
  ceiling: 'AI analysis is paused because the site is near its daily limit.',
  noAnswer: "AI analysis wasn't available for this sequence.",
} as const

function referenceAnalysis(sequence: string, pH: number, why: keyof typeof REFERENCE_NOTE): string {
  const codes = sequence.split('')
  const stats = sequenceStats(codes)
  const difficulty = synthesisDifficulty(codes)
  const flags = difficulty.flags.slice(0, 5).map((flag) => `- **${flag.label}:** ${flag.detail}`).join('\n')
  return [
    '**Snapshot**',
    `${REFERENCE_NOTE[why]} These are calculated reference values for the ${stats.length}-residue sequence.`,
    '',
    '**Charge & solubility**',
    `- Average mass: ${stats.mass.toFixed(2)} Da`,
    `- Net charge at pH ${pH}: ${chargeAtPH(codes, pH).toFixed(2)}`,
    `- Estimated isoelectric point: ${isoelectricPoint(codes).toFixed(2)}`,
    `- GRAVY: ${stats.gravy.toFixed(2)}`,
    `- Cysteines: ${stats.cysteines}`,
    '',
    '**Stability & synthesis**',
    `Overall heuristic: **${difficulty.score}**.`,
    flags || '- No flagged oxidation, disulfide, aspartimide, aggregation, or proline motifs from the current rules.',
    '',
    '**Similar known peptides**',
    'Not asserted without a model or a direct sequence match. Use the catalog for identity comparisons.',
    '',
    'Unit arithmetic and sequence heuristics from the stated input. This is a research estimate, not a dosing recommendation.',
  ].join('\n')
}

export async function POST(request: NextRequest) {
  // Vercel AI Gateway when AI_GATEWAY_API_KEY is set, else api.anthropic.com
  // (also the fallback when the gateway refuses).
  const anthropic = anthropicRoutes()
  if (!anthropic.length) {
    return Response.json(
      { error: 'AI analysis is not configured (missing AI_GATEWAY_API_KEY or ANTHROPIC_API_KEY).', code: 'unavailable' },
      { status: 500 },
    )
  }

  // Same caller screening as /api/chat: site UI only, no scripts or crawlers.
  if (!isOwnerBypass(request)) {
    if (!isSameOriginBrowser(request)) {
      void meter('analyze', { 'denied:origin': 1 })
      return Response.json({ error: 'This endpoint is only available from the site itself.' }, { status: 403 })
    }
    if (isLikelyBot(request.headers.get('user-agent'))) {
      void meter('analyze', { 'denied:bot': 1 })
      return Response.json({ error: 'Automated clients are not permitted.' }, { status: 403 })
    }
  }

  // Per-IP rate limit — one model call per request, so a looser cap than chat.
  const rl = await rateLimit(clientKey(request, 'analyze'), { limit: 20, windowSec: 60 })
  if (!rl.ok) {
    return tooManyRequests(rl, 'Too many analyses. Please wait a moment and try again.')
  }

  const parsed = analyzeBody.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: 'Invalid sequence, pH, or computed properties.' }, { status: 400 })
  }
  const { sequence } = parsed.data
  const body = parsed.data

  // Daily allowance (separate from the chat agent's) + the shared site-wide
  // spend ceiling. Reserved only once the input is known to be valid.
  const run = await reserveRun(request, 'analyze')
  const headers: Record<string, string> = run.setCookie ? { 'Set-Cookie': run.setCookie } : {}
  if (!run.allowed) {
    return run.reason === 'quota'
      ? Response.json(
          {
            error: `You've used today's ${run.quota?.limit ?? ''} AI analyses. They reset at 00:00 UTC.`,
            code: 'quota_exhausted',
            quota: run.quota,
          },
          { status: 402, headers },
        )
      : Response.json(
          { error: 'AI analysis has reached its capacity for today. Please try again tomorrow.', code: 'capacity' },
          { status: 503, headers },
        )
  }

  // The allowance to report once this run's use has been given back.
  const refundedQuota = run.quota && {
    ...run.quota,
    remaining: Math.min(run.quota.limit, run.quota.remaining + 1),
  }

  // SOFT_1 removes Claude from every model-backed route. Analysis has no
  // Venice/Grok rung, so it degrades deterministically instead of spending.
  if (run.modelTier !== 'full') {
    await run.refund()
    await run.releaseGlobal()
    return Response.json({
      content: referenceAnalysis(sequence, body.pH ?? 7.4, 'ceiling'),
      provider: 'reference',
      reducedModel: true,
      ...(refundedQuota ? { quota: refundedQuota } : {}),
    }, { headers })
  }

  const propLines = body.properties
    ? Object.entries(body.properties)
        .map(([k, v]) => `- ${k}: ${v}`)
        .join('\n')
    : '(none provided)'

  const userPrompt = `Analyze this research peptide design.

Sequence (1-letter): ${sequence}
pH context: ${body.pH ?? 7.4}
Computed properties:
${propLines}

Give a concise, research-framed analysis with these short sections (markdown headings):
1. **Snapshot** — one or two sentences on what kind of peptide this looks like.
2. **Charge & solubility** — interpret net charge / pI / GRAVY for handling and solubility.
3. **Stability & synthesis** — flag oxidation-prone residues, disulfides, aspartimide motifs, aggregation/"difficult sequence" risks.
4. **Similar known peptides** — note any well-characterized peptides with comparable motifs/properties, clearly as comparisons (do not assert identity).
Keep it under ~350 words.`

  const system = `You are a peptide design analyst for AmericanPeptide.com, a research-use platform. Analyze designed peptide sequences from their composition and computed properties.

Rules:
- Research and educational framing only. This is NOT medical advice, dosing, or administration guidance, and not an offer for sale. Do not suggest human use, doses, or routes of administration.
- Be specific and scientific but concise. Use the provided computed properties; do not invent numbers.
- Discuss chemistry: charge/solubility, oxidation (Met/Cys/Trp), disulfides, aspartimide-prone motifs (Asp/Asn-X), hydrophobic aggregation / difficult sequences, proline effects.
- When comparing to known peptides, frame as similarity/precedent, never as a claim that the design IS that peptide.
- Output clean markdown. No preamble like "Great question."`

  const signal = AbortSignal.timeout(modelTimeoutMs())
  try {
    // Try each model in the failover chain; advance only on a retryable
    // upstream failure (model unavailable, overload, 5xx).
    for (const model of MODELS) {
      const response = await routedFetch(
        anthropic,
        model,
        {
          // Thinking is always on from Opus 5.6 / Sonnet 5.6 and is billed
          // against max_tokens. The analysis itself is ~350 words, so cap well
          // above it at low effort rather than risk reasoning consuming the
          // budget and returning an empty text block.
          max_tokens: 4000,
          output_config: { effort: 'low' },
          // Cache the static rules block: reused on every analysis at ~0.1x.
          system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
          messages: [{ role: 'user', content: userPrompt }],
        },
        signal,
      )

      const rawText = await response.text()
      if (!response.ok) {
        // Log detail server-side; don't echo the upstream body to the client.
        console.error(`[analyze] model ${model} error ${response.status}: ${rawText.slice(0, 500)}`)
        if (shouldFailover(response.status)) continue
        break
      }
      const data = JSON.parse(rawText)
      // Find the text block rather than assuming index 0 (robust to thinking/other blocks).
      const textBlock = Array.isArray(data.content)
        ? data.content.find((b: { type?: string }) => b?.type === 'text')
        : null
      // A cut-off answer (thinking ate max_tokens) or whatever text precedes a
      // refusal is worse than no answer: serve the deterministic
      // reference, and say so, instead of half an analysis.
      const usable = !isUnusableStop(data.stop_reason) && data.stop_reason !== 'refusal' && typeof textBlock?.text === 'string' && textBlock.text.trim()
      if (!usable) {
        console.error(`[analyze] model ${model} returned no usable text (stop_reason=${data.stop_reason})`)
        // No model answer, so no charge to the visitor. The site-wide ceiling
        // keeps counting the run: the call was billed, and that bounds retries.
        await run.refund()
      }
      const quota = usable ? run.quota : refundedQuota
      const content = usable ? textBlock.text : referenceAnalysis(sequence, body.pH ?? 7.4, 'noAnswer')
      void meter('analyze', {
        ...(usable ? { answered: 1 } : { 'provider:reference': 1, 'no_answer:anthropic': 1 }),
        'tokens_in:anthropic':
          (data.usage?.input_tokens ?? 0) +
          (data.usage?.cache_creation_input_tokens ?? 0) +
          (data.usage?.cache_read_input_tokens ?? 0),
        'tokens_out:anthropic': data.usage?.output_tokens ?? 0,
      })
      return Response.json({ content, ...(usable ? {} : { provider: 'reference' }), ...(quota ? { quota } : {}) }, { headers })
    }
    await run.refund()
    return Response.json({ error: 'AI analysis service returned an error.' }, { status: 502, headers })
  } catch {
    await run.refund()
    return Response.json(
      { error: signal.aborted ? 'AI analysis timed out.' : 'AI analysis service returned an error.' },
      { status: signal.aborted ? 504 : 502, headers },
    )
  }
}
