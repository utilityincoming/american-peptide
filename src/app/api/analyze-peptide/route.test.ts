import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
    expect(body.content).toContain('Deterministic reference analysis')
    expect(body.content).toContain('Net charge at pH 7.4')
    expect(body.content).toContain('GRAVY')
    expect(mocks.refund).toHaveBeenCalledTimes(1)
    expect(mocks.releaseGlobal).toHaveBeenCalledTimes(1)
    expect(fetch).not.toHaveBeenCalled()
  })
})
