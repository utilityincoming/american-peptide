import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MODELS } from '@/lib/models'
import { POST } from './route'

const mocks = vi.hoisted(() => ({
  reserveRun: vi.fn(),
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
  return POST(new NextRequest('https://americanpeptide.com/api/chat', {
    method: 'POST',
    body: JSON.stringify({ messages: [{ role: 'user', content }] }),
  }))
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('VENICE_API_KEY', 'test-venice')
  vi.stubEnv('XAI_API_KEY', 'test-grok')
  vi.stubEnv('ANTHROPIC_API_KEY', 'test-anthropic')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unexpected upstream call')))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  mocks.reserveRun.mockResolvedValue({ allowed: true, quota, refund: mocks.refund })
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
