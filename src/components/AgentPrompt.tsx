'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, ArrowRight } from 'lucide-react'

// Prominent entry point to the Peptide Agent. Type a question and it hands off
// to /research?q=… which auto-asks on load. The lead feature of the research
// section.
//
// When dropped on an entity page, pass `context` so the hand-off also carries
// &ctx=kind:slug — the research page then tells the Agent which compound / area
// / comparison the user came from, so bare follow-ups ("what's the dose?")
// resolve correctly.

export type AgentContext = {
  kind: 'compound' | 'research-area' | 'comparison'
  slug: string
  name?: string
  pubchemCid?: number
  uniprotId?: string
  nctIds?: string[]
}

function buildIdentifierScope(ctx?: AgentContext): string {
  if (!ctx || ctx.kind !== 'compound') return ''
  const ids: string[] = []
  if (ctx.pubchemCid) ids.push(`PubChem CID ${ctx.pubchemCid}`)
  if (ctx.uniprotId) ids.push(`UniProt ${ctx.uniprotId}`)
  if (ctx.nctIds && ctx.nctIds.length > 0) {
    const clean = ctx.nctIds.filter((id) => /^NCT\d+$/i.test(id)).slice(0, 3)
    if (clean.length > 0) ids.push(`NCT ${clean.join(', ')}`)
  }
  return ids.length > 0 ? ` (${ids.join(' · ')})` : ''
}

const DEFAULT_EXAMPLES = [
  'What is the best-studied peptide for muscle preservation during GLP-1 weight loss?',
  'How do I read a peptide certificate of analysis?',
  'Compare semaglutide and tirzepatide.',
]

export default function AgentPrompt({
  id,
  className = '',
  context,
  heading = 'Ask anything about peptide research',
  subhead = 'Mechanisms, comparisons, clinical evidence, synthesis, certificates of analysis — citation-backed answers grounded in PubMed, PubChem, and ClinicalTrials.gov.',
  examples = DEFAULT_EXAMPLES,
}: {
  /** Anchor for in-page links, e.g. a monograph's "Ask the Agent" chip. */
  id?: string
  className?: string
  context?: AgentContext
  heading?: string
  subhead?: string
  examples?: string[]
}) {
  const router = useRouter()
  const [q, setQ] = useState('')

  function ask(question: string) {
    const text = question.trim()
    if (!text) return
    const scope = buildIdentifierScope(context)
    const scopedText = scope && !text.includes(scope) ? `${text}${scope}` : text
    const ctx = context ? `&ctx=${encodeURIComponent(`${context.kind}:${context.slug}`)}` : ''
    router.push(`/research?q=${encodeURIComponent(scopedText)}${ctx}`)
  }

  return (
    <section
      id={id}
      className={
        'overflow-hidden rounded-3xl border border-accent/25 bg-gradient-to-br from-[#7EE0B5]/[0.10] via-[#7EE0B5]/[0.04] to-transparent p-6 md:p-8 ' +
        className
      }
    >
      <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.08] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
        <Sparkles className="h-3.5 w-3.5" />
        Peptide Agent
      </div>
      <h2 className="mt-3 max-w-2xl text-2xl font-bold leading-tight tracking-tight md:text-3xl">
        {heading}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-subtle">{subhead}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          ask(q)
        }}
        className="mt-5 flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask about a peptide, mechanism, or indication…"
          className="flex-1 rounded-xl border border-hairline-strong bg-surface/60 px-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent/40 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!q.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7EE0B5] px-5 py-3 text-sm font-semibold text-[#0E1512] transition-colors hover:bg-[#A6F0CC] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Ask Peptide Agent
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {examples.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => ask(ex)}
            className="rounded-full border border-hairline bg-fill px-3 py-1.5 text-left text-xs text-ink-subtle transition-colors hover:border-accent/30 hover:text-ink/80"
          >
            {ex}
          </button>
        ))}
      </div>
    </section>
  )
}
