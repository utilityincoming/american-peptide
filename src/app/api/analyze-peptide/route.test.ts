import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { meter, reserveRun } from '@/lib/agent-quota'
import { POST } from './route'

const mocks = vi.hoisted(() => ({ refund: vi.fn(), releaseGlobal: vi.fn() }))

vi.mock('@/lib/rate-limit', () => ({
  rateLimit: vi.fn(async () => ({ ok: true })),
  clientKey: vi.fn(() => 'analyze:test'),
  tooManyRequests: vi.fn(),
}))
vi.mock('@/lib/agent-quota', () => ({
  reserveRun: vi.fn(async () => ({
    allowed: true,
    modelTier: 'no_anthropic',
    quota: { limit: 5, remaining: 4, period: 'day', resetsAt: '2026-12-26T00:00:00Z' },
    setCookie: null,
    refund: mocks.refund,
    releaseGlobal: mocks.releaseGlobal,
  })),
  meter: vi.fn(async () => {}),
  isOwnerBypass: vi.fn(() => false),
  isSameOriginBrowser: vi.fn(() => true),
  isLikelyBot: vi.fn(() => false),
}))

beforeEach(() => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'test-key')
  vi.stubEnv('AI_GATEWAY_API_KEY', '')
  vi.stubEnv('VERCEL_OIDC_TOKEN', '')
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('analysis cost ladder', () => {
  it('uses deterministic sequence analysis instead of Claude after SOFT_1', async () => {
    const response = await POST(new NextRequest('https://americanpeptide.com/api/analyze-peptide', {
      method: 'POST',
      body: JSON.stringify({ sequence: 'ACDEFGHIKLMNPQRSTVWY', pH: 7.4 }),
    }))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ provider: 'reference', reducedModel: true })
    expect(body.quota.remaining).toBe(5)
    expect(body.content).toContain('paused because the site is near its daily limit')
    expect(body.content).toContain('Net charge at pH 7.4')
    expect(body.content).toContain('GRAVY')
    expect(mocks.refund).toHaveBeenCalledTimes(1)
    expect(mocks.releaseGlobal).toHaveBeenCalledTimes(1)
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('analysis without a usable model answer', () => {
  const analyze = async (reply: unknown) => {
    vi.mocked(reserveRun).mockResolvedValueOnce({
      allowed: true, modelTier: 'full', quota: { limit: 5, remaining: 3, period: 'day', resetsAt: '2026-12-26T00:00:00Z' }, setCookie: null, refund: mocks.refund, releaseGlobal: mocks.releaseGlobal,
    } as unknown as Awaited<ReturnType<typeof reserveRun>>)
    vi.mocked(meter).mockClear()
    mocks.refund.mockClear()
    mocks.releaseGlobal.mockClear()
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(reply))
    const response = await POST(new NextRequest('https://americanpeptide.com/api/analyze-peptide', {
      method: 'POST',
      body: JSON.stringify({ sequence: 'GEPPPGKPADDAGLV' }),
    }))
    expect(response.status).toBe(200)
    return response.json()
  }

  it.each([
    ['a refusal', { content: [], stop_reason: 'refusal' }],
    ['a refusal with partial text', { content: [{ type: 'text', text: 'Partial' }], stop_reason: 'refusal' }],
    ['a cut-off answer', { content: [{ type: 'text', text: 'Half an' }], stop_reason: 'max_tokens' }],
  ])('labels the reference honestly and returns the daily use after %s', async (_name, reply) => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    const body = await analyze(reply)
    expect(body.provider).toBe('reference')
    expect(body.content).toContain("AI analysis wasn't available for this sequence.")
    expect(body.content).not.toMatch(/paused|limit|cost/i)
    expect(body.content).toContain('Net charge at pH 7.4')
    expect(meter).toHaveBeenCalledWith('analyze', expect.objectContaining({ 'provider:reference': 1, 'no_answer:anthropic': 1 }))
    expect(meter).not.toHaveBeenCalledWith('analyze', expect.objectContaining({ answered: 1 }))
    expect(mocks.refund).toHaveBeenCalledTimes(1)
    expect(body.quota.remaining).toBe(4)
    // The model was called, so the site-wide ceiling still counts the run.
    expect(mocks.releaseGlobal).not.toHaveBeenCalled()
  })

  it('serves, counts and charges for a real model answer', async () => {
    const body = await analyze({ content: [{ type: 'text', text: 'Model analysis.' }], stop_reason: 'end_turn' })
    expect(body).toMatchObject({ content: 'Model analysis.', quota: { remaining: 3 } })
    expect(body.provider).toBeUndefined()
    expect(mocks.refund).not.toHaveBeenCalled()
    expect(meter).toHaveBeenCalledWith('analyze', expect.objectContaining({ answered: 1 }))
  })
})
