import { afterEach, describe, expect, it, vi } from 'vitest'
import { verifyTurnstile } from './turnstile'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Turnstile verification', () => {
  it('is a no-op without a secret', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    expect(await verifyTurnstile(undefined, '203.0.113.1')).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('requires a token when configured', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret')
    expect(await verifyTurnstile(undefined, '203.0.113.1')).toBe(false)
  })

  it('accepts a valid token', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true })))
    expect(await verifyTurnstile('token', '203.0.113.1')).toBe(true)
  })

  it('retries a 5xx but not a 4xx', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret')
    const retry = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ success: true }))
    vi.stubGlobal('fetch', retry)
    expect(await verifyTurnstile('token', '203.0.113.1')).toBe(true)
    expect(retry).toHaveBeenCalledTimes(2)

    const refused = vi.fn().mockResolvedValue(new Response(null, { status: 401 }))
    vi.stubGlobal('fetch', refused)
    expect(await verifyTurnstile('token', '203.0.113.1')).toBe(false)
    expect(refused).toHaveBeenCalledTimes(1)
  })
})
