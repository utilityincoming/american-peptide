import { afterEach, describe, expect, it, vi } from 'vitest'

// The ceiling is read at import, so this file loads the module with a tiny one.
afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

function req(n: number): Request {
  return new Request('https://americanpeptide.com/api/chat', {
    method: 'POST',
    headers: { 'x-forwarded-for': `192.0.2.${n}`, 'user-agent': `Browser ${n}` },
  })
}

describe('global ceiling circuit breaker', () => {
  it('trips on the first run over the ceiling and then refuses without counting', async () => {
    vi.stubEnv('AGENT_DAILY_CEILING', '2')
    const { reserveRun } = await import('./agent-quota')
    const { kv } = await import('./kv')
    const incr = vi.spyOn(kv, 'incrBy')

    expect((await reserveRun(req(1), 'chat')).allowed).toBe(true)
    expect((await reserveRun(req(2), 'analyze')).allowed).toBe(true)
    const over = await reserveRun(req(3), 'chat')
    expect(over).toMatchObject({ allowed: false, reason: 'ceiling' })

    incr.mockClear()
    const after = await reserveRun(req(4), 'chat')
    expect(after).toMatchObject({ allowed: false, reason: 'ceiling' })
    // Tripped: no visitor, fingerprint, IP or global counter was touched.
    expect(incr).not.toHaveBeenCalled()
  })

  it('does not stop a Research Pass or the owner', async () => {
    vi.stubEnv('AGENT_DAILY_CEILING', '0')
    vi.stubEnv('AGENT_BYPASS_KEY', 'owner-key')
    const { reserveRun } = await import('./agent-quota')
    await reserveRun(req(5), 'chat') // trips
    const owner = new Request('https://americanpeptide.com/api/chat', { method: 'POST', headers: { 'x-agent-key': 'owner-key' } })
    expect((await reserveRun(owner, 'chat')).allowed).toBe(true)
  })
})
