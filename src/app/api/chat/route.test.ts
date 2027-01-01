import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { expectedStudies } from '@/lib/featured-studies.fixture'
import featured from '@/app/research/citations/featured.json'
import { MODELS } from '@/lib/models'
import { resetGatewayBreaker } from '@/lib/providers/gateway'
import { meter } from '@/lib/agent-quota'
import { POST } from './route'

const mocks = vi.hoisted(() => ({
  reserveRun: vi.fn(),
  burst: vi.fn(),
  refund: vi.fn(),
  venice: vi.fn(),
  grok: vi.fn(),
}))

vi.mock('next/server', async (importOriginal) => ({
  ...await importOriginal<typeof import('next/server')>(),
  after: vi.fn(),
}))
vi.mock('@/lib/rate-limit', () => ({
  rateLimit: vi.fn(async () => ({ ok: true })),
  clientKey: vi.fn(() => 'chat:test'),
}))
vi.mock('@/lib/agent-quota', () => ({
  reserveRun: mocks.reserveRun,
  acquireBurst: mocks.burst,
  peekQuota: vi.fn(async () => null),
  clientIp: vi.fn(() => '203.0.113.1'),
  meter: vi.fn(async () => {}),
  isOwnerBypass: () => false,
  isSameOriginBrowser: () => true,
  isLikelyBot: () => false,
}))
vi.mock('@/lib/providers/venice', () => ({ runVeniceAgent: mocks.venice }))
vi.mock('@/lib/providers/grok', () => ({ runGrokAgent: mocks.grok }))

const usage = { input: 0, output: 0 }
const unavailable = { ok: false, status: 503, usage }
const quota = { limit: 5, remaining: 3, period: 'day', resetsAt: '2026-12-01T00:00:00Z' }

function ask(content = 'What belongs in a COA?') {
  return send({ messages: [{ role: 'user', content }] })
}

function send(body: unknown) {
  return POST(new NextRequest('https://americanpeptide.com/api/chat', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }))
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('VENICE_API_KEY', 'test-venice')
  vi.stubEnv('XAI_API_KEY', 'test-grok')
  vi.stubEnv('ANTHROPIC_API_KEY', 'test-anthropic')
  vi.stubEnv('AI_GATEWAY_API_KEY', '')
  vi.stubEnv('VERCEL_OIDC_TOKEN', '')
  vi.stubEnv('AGENT_ANSWER_CACHE', 'off')
  resetGatewayBreaker()
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unexpected upstream call')))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  mocks.reserveRun.mockResolvedValue({ allowed: true, quota, modelTier: 'full', refund: mocks.refund })
  mocks.burst.mockResolvedValue({ status: 'acquired', release: vi.fn() })
  mocks.venice.mockResolvedValue(unavailable)
  mocks.grok.mockResolvedValue(unavailable)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('chat provider failover', () => {
  it('uses Grok after Venice fails and skips Anthropic after success', async () => {
    mocks.grok.mockResolvedValue({ ok: true, status: 200, text: 'A certificate documents the assay.', usage })
    const response = await ask()
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ provider: 'grok', quota })
    expect(mocks.venice).toHaveBeenCalledBefore(mocks.grok)
    expect(fetch).not.toHaveBeenCalled()
    expect(mocks.refund).not.toHaveBeenCalled()
  })

  it('tries the next Anthropic model after a retryable response', async () => {
    const fetchMock = vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 529 }))
      .mockResolvedValueOnce(Response.json({
        content: [{ type: 'text', text: 'A certificate documents the assay.' }],
        stop_reason: 'end_turn',
      }))
    const response = await ask()
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ provider: 'anthropic' })
    expect(fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).model)).toEqual(MODELS.slice(0, 2))
    expect(mocks.grok).toHaveBeenCalledBefore(fetchMock)
  })

  it('moves to the next Anthropic model when one hangs past the per-call limit', async () => {
    vi.stubEnv('AGENT_MODEL_TIMEOUT_MS', '20')
    const fetchMock = vi.mocked(fetch)
      .mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
        init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason))
      }))
      .mockResolvedValueOnce(Response.json({
        content: [{ type: 'text', text: 'A certificate documents the assay.' }],
        stop_reason: 'end_turn',
      }))
    expect(await (await ask()).json()).toMatchObject({ provider: 'anthropic' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('meters each provider that gave no answer', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 401 }))
    await ask()
    for (const provider of ['venice', 'grok', 'anthropic']) {
      expect(meter).toHaveBeenCalledWith('chat', { [`no_answer:${provider}`]: 1 })
    }
  })

  it('sends the Anthropic rung through Vercel AI Gateway when a gateway key is set', async () => {
    vi.stubEnv('AI_GATEWAY_API_KEY', 'test-gateway')
    vi.stubEnv('ANTHROPIC_API_KEY', '')
    const fetchMock = vi.mocked(fetch).mockResolvedValueOnce(Response.json({
      content: [{ type: 'text', text: 'A certificate documents the assay.' }],
      stop_reason: 'end_turn',
    }))
    const response = await ask()
    expect(await response.json()).toMatchObject({ provider: 'anthropic' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://ai-gateway.vercel.sh/v1/messages')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-gateway')
    expect((init?.headers as Record<string, string>)['x-api-key']).toBeUndefined()
    const body = JSON.parse(String(init?.body))
    expect(body.model).toBe(`anthropic/${MODELS[0]}`)
    expect(body.system[0].cache_control).toEqual({ type: 'ephemeral' })
  })

  it('falls back to the direct Anthropic key when the gateway refuses', async () => {
    vi.stubEnv('AI_GATEWAY_API_KEY', 'test-gateway')
    const fetchMock = vi.mocked(fetch)
      .mockResolvedValueOnce(new Response('{"error":"no credit"}', { status: 402 }))
      .mockResolvedValueOnce(Response.json({
        content: [{ type: 'text', text: 'A certificate documents the assay.' }],
        stop_reason: 'end_turn',
      }))
    const response = await ask()
    expect(await response.json()).toMatchObject({ provider: 'anthropic' })
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      'https://ai-gateway.vercel.sh/v1/messages',
      'https://api.anthropic.com/v1/messages',
    ])
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body)).model).toBe(MODELS[0])
  })

  it('serves matching reference content and refunds the reserved search when providers fail', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 401 }))
    const response = await ask()
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      provider: 'reference',
      degraded: true,
      content: expect.stringContaining('[/synthesis](/synthesis)'),
      quota: { remaining: 4 },
    })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(mocks.refund).toHaveBeenCalledTimes(1)
  })

  it('returns a retryable error and refunds when no reference entry matches', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 401 }))
    const response = await ask('zyxwv unmatched fixture')
    expect(response.status).toBe(502)
    expect(await response.json()).toMatchObject({
      error: expect.stringContaining('temporarily unavailable'),
      quota: { remaining: 4 },
    })
    expect(mocks.refund).toHaveBeenCalledTimes(1)
  })
})

describe('cost and abuse safeguards', () => {
  const dayOf = (index: number) => new Date(Date.UTC(2098, 0, index + 1)).toISOString().slice(0, 10)
  it.each([...expectedStudies].flatMap(([slug, pmid], i) => [
    { slug, pmid, ceiling: '0', day: dayOf(2 * i), used: 0, attempts: 0 },
    { slug, pmid, ceiling: '100', day: dayOf(2 * i + 1), used: 98, attempts: 1 },
  ]))('cites the catalog study for $slug with ceiling $ceiling', async ({ slug, pmid, ceiling, day, used, attempts }) => {
    // Read the real ladder after setting its import-time ceiling. Keep counters off today's keys.
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date(`${day}T12:00:00Z`))
      vi.stubEnv('AGENT_DAILY_CEILING', ceiling)
      vi.resetModules()
      const { reserveRun } = await vi.importActual<typeof import('@/lib/agent-quota')>('@/lib/agent-quota')
      const { kv } = await import('@/lib/kv')
      if (used) await kv.incrBy(`quota:global:${day}`, used, 60)
      mocks.reserveRun.mockImplementationOnce(reserveRun)

      const response = await ask(`What research is available for ${slug}?`)
      expect(response.status).toBe(200)
      const body = await response.json()
      expect(body).toMatchObject({
        provider: 'reference',
        sources: [{
          pmid,
          url: slug === 'aod-9604' ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`
            : Object.hasOwn(featured, slug) ? `/research/citations?compound=${slug}#featured-paper`
              : `/catalog/${slug}#record-review`,
        }],
      })
      expect(body.content).toContain(`/catalog/${slug}`)
      expect(body).not.toHaveProperty('error')
      expect(JSON.stringify(body)).not.toMatch(/unavailable|provider[ _-]?(?:error|failure)|model hit a problem|upstream[ _-](?:error|failure|timeout|request failed)|bad gateway|venice|grok|anthropic/i)
      expect(await mocks.reserveRun.mock.results[0].value).toMatchObject(attempts
        ? { allowed: true, modelTier: 'venice_only' }
        : { allowed: false, reason: 'ceiling' })
      expect(mocks.venice).toHaveBeenCalledTimes(attempts)
      expect(mocks.grok).not.toHaveBeenCalled()
      expect(fetch).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
      vi.resetModules()
    }
  })

  it('routes molecular-weight questions to the calculator before reserving a model run', async () => {
    const response = await ask('What is the molecular weight of BPC-157?')
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ provider: 'calculator', role: 'assistant' })
    expect(mocks.reserveRun).not.toHaveBeenCalled()
    expect(mocks.venice).not.toHaveBeenCalled()
  })

  it('answers the suggested certificate question before reserving a model run', async () => {
    const response = await ask('How do I read a peptide certificate of analysis?')
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ provider: 'calculator', role: 'assistant' })
    expect(mocks.reserveRun).not.toHaveBeenCalled()
    expect(mocks.venice).not.toHaveBeenCalled()
  })

  it('serves an exact single-turn answer from cache without another model run', async () => {
    vi.stubEnv('AGENT_ANSWER_CACHE', 'on')
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'A cached answer.', usage })
    const first = await ask('Cache this exact question')
    expect(await first.json()).toMatchObject({ provider: 'venice', content: 'A cached answer.' })
    const second = await ask('Cache this exact question')
    expect(await second.json()).toMatchObject({ provider: 'venice', fromCache: true, content: 'A cached answer.' })
    expect(mocks.venice).toHaveBeenCalledTimes(1)
    expect(mocks.reserveRun).toHaveBeenCalledTimes(1)
  })

  it('preserves one scope notice when replaying a cached answer', async () => {
    vi.stubEnv('AGENT_ANSWER_CACHE', 'on')
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'Check additional sources.', usage })
    const first = await (await ask('Somatostatin receptor 5 structures')).json()
    const second = await (await ask('Somatostatin receptor 5 structures')).json()
    expect(first.content).toContain('no matching record')
    expect(second).toMatchObject({ fromCache: true, content: first.content })
    expect(mocks.venice).toHaveBeenCalledTimes(1)
  })

  it('keeps grounding-off eval traffic out of the shared answer cache', async () => {
    vi.stubEnv('AGENT_ANSWER_CACHE', 'on')
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'Grounded answer.', usage })
    await send({ messages: [{ role: 'user', content: 'Grounding cache isolation' }] })
    const evalResponse = await send({ messages: [{ role: 'user', content: 'Grounding cache isolation' }], grounding: false })
    expect(await evalResponse.json()).toMatchObject({ provider: 'venice', content: 'Grounded answer.' })
    expect(mocks.venice).toHaveBeenCalledTimes(2)
    expect(mocks.reserveRun).toHaveBeenCalledTimes(2)
  })

  it('drops Anthropic at the first soft ceiling and marks the reduced model', async () => {
    mocks.reserveRun.mockResolvedValue({ allowed: true, quota, modelTier: 'no_anthropic', refund: mocks.refund })
    mocks.grok.mockResolvedValue({ ok: true, status: 200, text: 'Grok answered.', usage })
    const response = await ask()
    expect(await response.json()).toMatchObject({ provider: 'grok', reducedModel: true })
    expect(mocks.grok).toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('forces Venice only at the second soft ceiling instead of trying Grok', async () => {
    mocks.reserveRun.mockResolvedValue({ allowed: true, quota, modelTier: 'venice_only', refund: mocks.refund })
    const response = await ask()
    expect(await response.json()).toMatchObject({ provider: 'reference', reducedModel: true })
    expect(mocks.grok).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('distinguishes a busy caller from a lease-store outage', async () => {
    mocks.burst.mockResolvedValue({ status: 'busy' })
    const busy = await ask()
    expect(busy.status).toBe(429)
    expect(mocks.reserveRun).not.toHaveBeenCalled()

    mocks.burst.mockResolvedValue({ status: 'unavailable' })
    mocks.reserveRun.mockResolvedValue({ allowed: false, reason: 'unavailable', quota: null, setCookie: null })
    const degraded = await ask()
    expect(degraded.status).toBe(200)
    expect(await degraded.json()).toMatchObject({ provider: 'reference', degradedReason: 'capacity' })
    expect(mocks.venice).not.toHaveBeenCalled()
  })
})

describe('request schema', () => {
  it.each([
    ['an unknown top-level field', { messages: [{ role: 'user', content: 'hi' }], model: 'gpt-x' }],
    ['an unknown message field', { messages: [{ role: 'user', content: 'hi', name: 'x' }] }],
    ['an unknown role', { messages: [{ role: 'system', content: 'hi' }] }],
    ['non-string content', { messages: [{ role: 'user', content: { text: 'hi' } }] }],
    ['an empty message list', { messages: [] }],
    ['an unknown context field', { messages: [{ role: 'user', content: 'hi' }], context: { tools: [] } }],
    ['a non-boolean stream flag', { messages: [{ role: 'user', content: 'hi' }], stream: 'yes' }],
  ])('rejects %s with 400 invalid before reserving a search', async (_, body) => {
    const response = await send(body)
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'invalid' })
    expect(mocks.reserveRun).not.toHaveBeenCalled()
  })

  it('rejects malformed JSON', async () => {
    const response = await send('{"messages":')
    expect(response.status).toBe(400)
  })

  it('rejects a body over the size cap with 413 too_large', async () => {
    const response = await send({ messages: [{ role: 'user', content: 'x'.repeat(300 * 1024) }] })
    expect(response.status).toBe(413)
    expect(await response.json()).toMatchObject({ code: 'too_large' })
    expect(mocks.reserveRun).not.toHaveBeenCalled()
  })

  it('accepts the UI shape: stream, page context and a free-form profile', async () => {
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'Answer.', usage })
    const response = await send({
      messages: [{ role: 'user', content: 'hi' }],
      context: { page: { kind: 'compound', slug: 'bpc-157' }, profile: { expertise: 'researcher', anything: [1] } },
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ provider: 'venice' })
  })

  it('grounds an unnamed profile question without rewriting the user message', async () => {
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'See [PMID 37062921](https://pubmed.ncbi.nlm.nih.gov/37062921/).', usage })
    const content = 'What did the study measure?'
    const response = await send({
      messages: [{ role: 'user', content }],
      context: { page: { kind: 'compound', slug: 'ghk-cu' } },
    })
    const [system, messages] = mocks.venice.mock.calls[0]
    expect(messages[0].content).toBe(content)
    expect(system).toContain('PMID 37062921')
    expect(system).toContain('## Open questions')
    expect(system).toContain('## Conflicting findings')
    expect(await response.json()).toMatchObject({ sources: [{ pmid: '37062921' }] })
  })

  it('clamps an over-long message instead of rejecting it', async () => {
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'Answer.', usage })
    const response = await ask('y'.repeat(20_000))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ truncated: true })
    const [, messages] = mocks.venice.mock.calls[0]
    expect(messages[0].content).toHaveLength(2000)
  })
})

describe('hard caps degrade to the reference floor', () => {
  it('shares one request budget across the provider ladder', async () => {
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'Answer.', usage })
    await ask()
    const [, , opts] = mocks.venice.mock.calls[0]
    expect(opts.budget).toBeDefined()
    expect(opts.budget.limits).toMatchObject({ maxToolCalls: 12 })
  })

  it('serves the floor, skips the remaining rungs and refunds when a cap is spent', async () => {
    mocks.venice.mockResolvedValue({ ok: false, status: 0, usage, budget: 'deadline' })
    const response = await ask()
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      provider: 'reference',
      degraded: true,
      degradedReason: 'deadline',
      content: expect.stringContaining('more research steps than one answer allows'),
      quota: { remaining: 4 },
    })
    expect(mocks.grok).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
    expect(mocks.refund).toHaveBeenCalledTimes(1)
  })

  it('serves the reference index, not an error, when a cap is spent and nothing matches', async () => {
    mocks.venice.mockResolvedValue({ ok: false, status: 504, usage, budget: 'tool_calls' })
    const response = await ask('zyxwv unmatched fixture')
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      degraded: true,
      degradedReason: 'tool_calls',
      content: expect.stringContaining('[Peptide catalog](/catalog)'),
    })
  })

  it('serves the floor directly when the ceiling breaker is open', async () => {
    mocks.reserveRun.mockResolvedValue({ allowed: false, reason: 'ceiling', quota: null, setCookie: null })
    const response = await ask('zyxwv unmatched fixture')
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      provider: 'reference',
      degraded: true,
      degradedReason: 'capacity',
      content: expect.stringContaining('[Clinical trials dashboard](/trials)'),
    })
    expect(mocks.venice).not.toHaveBeenCalled()
  })

  it('serves a cited reference answer when the visitor allowance is spent', async () => {
    mocks.reserveRun.mockResolvedValue({
      allowed: false,
      reason: 'quota',
      quota: { ...quota, remaining: 0 },
      setCookie: null,
    })
    const response = await ask('What is BPC-157?')
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({
      role: 'assistant',
      code: 'quota_exhausted',
      degraded: true,
      degradedReason: 'quota',
      provider: 'reference',
      quota: { remaining: 0 },
      content: expect.stringContaining('reset at 00:00 UTC'),
    })
    expect(body.sources.length).toBeGreaterThan(0)
    expect(mocks.venice).not.toHaveBeenCalled()
  })

  it('serves the floor and refunds once when composition throws', async () => {
    mocks.venice.mockRejectedValue(new Error('boom'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await ask()
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ provider: 'reference', degraded: true, degradedReason: 'error' })
    expect(mocks.refund).toHaveBeenCalledTimes(1)
  })
})

describe('SSE streaming', () => {
  async function events(response: Response) {
    const text = await response.text()
    return text
      .split('\n\n')
      .filter((frame) => frame.startsWith('data: '))
      .map((frame) => JSON.parse(frame.slice(6)) as Record<string, unknown>)
  }

  it('keeps exact subtypes and atlas coverage notices consistent across JSON and SSE', async () => {
    const url = 'https://pubmed.ncbi.nlm.nih.gov/35739238/'
    mocks.venice.mockResolvedValue({ ok: true, status: 200, usage, text: 'See [PMID 35739238](' + url + ').' })
    for (const subtype of [2, 5]) {
      const messages = [{ role: 'user', content: 'Somatostatin receptor ' + subtype + ' structures' }]
      const json = await (await send({ messages })).json()
      const done = (await events(await send({ messages, stream: true }))).at(-1)!
      expect(done.sources).toEqual(json.sources)
      expect(done.content).toBe(json.content)
      if (subtype === 2) {
        expect(json.sources).toMatchObject([{ preferredPdbs: ['7XMR'] }])
        expect(json.sources[0].passage).not.toContain('7XMS')
      } else {
        expect(json.content).toContain('no matching record')
        expect(json.sources).toEqual([])
      }
    }
  })

  it('exposes only cited atlas papers in JSON and SSE and honors retractions', async () => {
    const url = 'https://pubmed.ncbi.nlm.nih.gov/34260945/'
    const reply = { ok: true, status: 200, usage, text: 'See [PMID 34260945](' + url + ').' }
    mocks.venice.mockResolvedValue(reply)
    const messages = [{ role: 'user', content: 'Compare PDB 7KI0 and 7FIM' }]
    const json = await (await send({ messages })).json()
    expect(mocks.venice.mock.calls[0][0]).toContain('PDB 7FIM')
    expect(json.sources).toMatchObject([{ pmid: '34260945', preferredPdbs: ['7KI0'], url, passage: expect.stringContaining('PDB 7KI0') }])
    const done = (await events(await send({ messages, stream: true }))).at(-1)!
    expect(done.sources).toEqual(json.sources)
    expect((await (await send({ messages, grounding: false })).json()).sources).toEqual([])
    mocks.venice.mockResolvedValue({ ...reply, records: [
      { key: 'PMID:34260945', retracted: true, source: json.sources[0] },
    ] })
    expect((await (await send({ messages })).json()).sources).toEqual([])
  })

  it('attaches the same cited source to JSON and SSE, never the other paper or a made-up PMID', async () => {
    mocks.venice.mockResolvedValue({
      ok: true, status: 200, usage, text: 'Study in rats [PMID 14554208](https://pubmed.ncbi.nlm.nih.gov/14554208/) plus PMID 99999999.',
    })
    const messages = [{ role: 'user', content: 'Compare BPC-157 and semaglutide evidence' }]
    const json = await (await send({ messages })).json()
    const done = (await events(await send({ messages, stream: true }))).at(-1)!
    expect(json.sources).toHaveLength(1)
    expect(json.sources[0]).toMatchObject({ models: ['Animal'], pmid: '14554208', label: 'Study summary' })
    expect(json.sources[0].passage).toContain('rats')
    expect(json.content).not.toContain('99999999')
    expect(done.sources).toEqual(json.sources)
    expect(done.content).toBe(json.content)
  })

  it.each(['grok', 'reference'])('keeps a retraction across failover to %s', async provider => {
    const url = 'https://pubmed.ncbi.nlm.nih.gov/14554208/'
    const record = { key: 'PMID:14554208', retracted: true,
      source: { title: 'Retracted publication', url, label: 'PMID 14554208', models: [], passage: null } }
    mocks.venice.mockImplementationOnce(async (_system, _messages, opts) => {
      opts.onRetraction(record)
      return unavailable
    })
    if (provider === 'grok') {
      mocks.grok.mockResolvedValue({ ok: true, status: 200, usage,
        text: `[PMID 14554208](${url}) ${url} [BPC-157](/catalog/bpc-157)` })
    } else {
      mocks.reserveRun.mockResolvedValue({ allowed: true, quota, modelTier: 'venice_only', refund: mocks.refund })
    }
    const result = await (await ask('What research is available for BPC-157?')).json()
    expect(result.provider).toBe(provider)
    expect(result.content).not.toContain('14554208')
    if (provider === 'reference') expect(result.content).toContain('PMID 27847966')
    expect(result.sources).toMatchObject([{ label: 'American Peptide · Catalog' }])
    expect(JSON.stringify(result.sources)).not.toContain('14554208')
  })

  it('only authorizes the winning provider’s own record IDs, not cross-references in prose', async () => {
    const source = {
      title: 'Mouse study', label: 'PMID 101', url: 'https://pubmed.ncbi.nlm.nih.gov/101/',
      passage: 'Earlier findings appear in PMID 102.', models: ['Animal'],
    }
    mocks.venice.mockResolvedValue({
      ...unavailable, records: [{ key: 'PMID:103', source: { ...source, url: 'https://pubmed.ncbi.nlm.nih.gov/103/' } }],
    })
    mocks.grok.mockResolvedValue({
      ok: true, status: 200, text: 'PMID 101, PMID 102 and PMID 103.', usage,
      toolText: source.passage, records: [{ key: 'PMID:101', source }],
    })
    const result = await (await ask('What did these studies measure?')).json()
    expect(result.sources).toEqual([source])
    expect(result.content).toContain('PMID 101')
    expect(result.content).not.toMatch(/PMID 10[23]/)
  })

  it('returns the sanitized summary from the actual Anthropic tool turn', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json({
        content: [{ type: 'tool_use', name: 'search_clinical_trials', id: 'fixture', input: { query: 'registry source test' } }],
        stop_reason: 'tool_use',
      }))
      .mockResolvedValueOnce(Response.json({ studies: [{ protocolSection: {
        identificationModule: { nctId: 'NCT01234561', briefTitle: 'Registered trial' },
        descriptionModule: { briefSummary: 'The study will compare two groups.' },
      } }] }))
      .mockResolvedValueOnce(Response.json({ content: [{ type: 'text', text: 'See NCT01234561.' }], stop_reason: 'end_turn' }))
    const reply = await (await ask('Is there a registered trial?')).json()
    expect(reply.provider).toBe('anthropic')
    expect(reply.sources).toMatchObject([{
      label: 'NCT01234561 · Registration', passage: 'The study will compare two groups.', models: ['Human'],
    }])
  })

  it('does not attribute the generic fallback directory to a research source', async () => {
    mocks.reserveRun.mockResolvedValue({ allowed: false, quota, reason: 'ceiling' })
    const data = await (await ask('Hello there')).json()
    expect(data.provider).toBe('reference')
    expect(data.sources).toEqual([])
  })

  it('streams deltas then a done event, unbuffered and uncached', async () => {
    mocks.venice.mockResolvedValue({ ok: true, status: 200, text: 'First paragraph.\n\nSecond paragraph.', usage })
    const response = await send({ messages: [{ role: 'user', content: 'hi' }], stream: true })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('text/event-stream; charset=utf-8')
    expect(response.headers.get('cache-control')).toBe('no-store, no-transform')
    expect(response.headers.get('x-accel-buffering')).toBe('no')

    const evs = await events(response)
    const done = evs.at(-1)!
    expect(done).toMatchObject({ t: 'done', provider: 'venice', degraded: false, quota })
    // The client re-joins blocks with a blank line (src/lib/agent-stream.ts).
    const deltas = evs.filter((e) => e.t === 'delta').map((e) => e.text)
    expect(deltas.length).toBeGreaterThan(1)
    expect(deltas.join('\n\n')).toBe(done.content)
    expect(evs.slice(0, -1).every((e) => e.t !== 'done')).toBe(true)
  })

  it('ends a capped run with the refunded reference floor, not an error', async () => {
    mocks.venice.mockResolvedValue({ ok: false, status: 0, usage, budget: 'deadline' })
    const response = await send({ messages: [{ role: 'user', content: 'What is BPC-157?' }], stream: true })
    const done = (await events(response)).at(-1)!
    expect(done).toMatchObject({ t: 'done', provider: 'reference', degraded: true, degradedReason: 'deadline' })
    expect(done.sources).toMatchObject([{ models: ['Animal'], pmid: '14554208' }])
    expect(done.error).toBeUndefined()
    expect(mocks.grok).not.toHaveBeenCalled()
    expect(mocks.refund).toHaveBeenCalled()
  })
})
