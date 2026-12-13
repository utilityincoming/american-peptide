import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { anthropicRoutes, grokRoutes, routedFetch, resetGatewayBreaker, GATEWAY_COOLDOWN_MS } from './gateway'

// Stubs global fetch — no network, no real keys.

const fetchMock = vi.fn()
const urlOf = (i: number) => String(fetchMock.mock.calls[i][0])
const bodyOf = (i: number) => JSON.parse(String((fetchMock.mock.calls[i][1] as RequestInit).body))
const headersOf = (i: number) => (fetchMock.mock.calls[i][1] as RequestInit).headers as Record<string, string>

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubEnv('AI_GATEWAY_API_KEY', 'gw')
  vi.stubEnv('VERCEL_OIDC_TOKEN', '')
  vi.stubEnv('AI_GATEWAY', '')
  vi.stubEnv('ANTHROPIC_API_KEY', 'ant')
  vi.stubEnv('XAI_API_KEY', 'xai')
  resetGatewayBreaker()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('routes', () => {
  it('puts the gateway first, then the direct provider', () => {
    expect(anthropicRoutes().map((r) => r.via)).toEqual(['gateway', 'direct'])
    expect(grokRoutes().map((r) => r.url)).toEqual([
      'https://ai-gateway.vercel.sh/v1/chat/completions',
      'https://api.x.ai/v1/chat/completions',
    ])
  })

  it('drops what is not configured, and AI_GATEWAY=off drops the gateway', () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '')
    expect(anthropicRoutes().map((r) => r.via)).toEqual(['gateway'])
    vi.stubEnv('AI_GATEWAY', 'off')
    expect(anthropicRoutes()).toEqual([])
    expect(grokRoutes().map((r) => r.via)).toEqual(['direct'])
  })
})

describe('routedFetch', () => {
  it('uses the gateway with a prefixed model id when it answers', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 200 }))
    const res = await routedFetch(anthropicRoutes(), 'claude-opus-4-8', { max_tokens: 1 })
    expect(res.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(bodyOf(0)).toEqual({ max_tokens: 1, model: 'anthropic/claude-opus-4-8' })
    expect(headersOf(0).Authorization).toBe('Bearer gw')
  })

  it.each([401, 402, 403])('falls back to the direct provider on a gateway %i, then skips the gateway', async (status) => {
    fetchMock
      .mockResolvedValueOnce(new Response('{"error":"refused"}', { status }))
      .mockImplementation(async () => new Response('{}', { status: 200 }))
    const res = await routedFetch(anthropicRoutes(), 'claude-opus-4-8', { max_tokens: 1 })
    expect(res.status).toBe(200)
    expect(urlOf(1)).toBe('https://api.anthropic.com/v1/messages')
    expect(bodyOf(1).model).toBe('claude-opus-4-8')
    expect(headersOf(1)['x-api-key']).toBe('ant')

    // Breaker tripped: the next call goes straight to the direct provider.
    await routedFetch(anthropicRoutes(), 'claude-opus-4-8', { max_tokens: 1 })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(urlOf(2)).toBe('https://api.anthropic.com/v1/messages')
  })

  it('tries the gateway again once the cooldown has passed', async () => {
    vi.useFakeTimers()
    fetchMock
      .mockResolvedValueOnce(new Response('', { status: 402 }))
      .mockImplementation(async () => new Response('{}', { status: 200 }))
    await routedFetch(grokRoutes(), 'grok-4.3', {})
    vi.advanceTimersByTime(GATEWAY_COOLDOWN_MS + 1)
    await routedFetch(grokRoutes(), 'grok-4.3', {})
    expect(urlOf(2)).toBe('https://ai-gateway.vercel.sh/v1/chat/completions')
    expect(bodyOf(2).model).toBe('xai/grok-4.3')
  })

  it('returns model-level failures to the caller instead of switching routes', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 529 }))
    const res = await routedFetch(anthropicRoutes(), 'claude-opus-4-8', {})
    expect(res.status).toBe(529)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('returns the refusal when there is no direct key, and never skips the only route', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '')
    fetchMock.mockImplementation(async () => new Response('', { status: 402 }))
    expect((await routedFetch(anthropicRoutes(), 'claude-opus-4-8', {})).status).toBe(402)
    expect((await routedFetch(anthropicRoutes(), 'claude-opus-4-8', {})).status).toBe(402)
    expect(urlOf(1)).toBe('https://ai-gateway.vercel.sh/v1/messages')
  })
})
