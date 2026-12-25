import { afterEach, describe, expect, it, vi } from 'vitest'

// The ceiling is read at import, so each test loads a fresh module with a tiny
// one. Tests share workers and the in-memory KV (isolate: false), so each also
// runs on its own far-future UTC day: its counters and breaker flag can't meet
// any other test's.
async function loadWithCeiling(ceiling: string, day: string) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${day}T12:00:00Z`))
  vi.stubEnv('AGENT_DAILY_CEILING', ceiling)
  vi.resetModules()
  return {
    ...(await import('./agent-quota')),
    kv: (await import('./kv')).kv,
  }
}

afterEach(() => {
  vi.useRealTimers()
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
    const { reserveRun, kv } = await loadWithCeiling('2', '2099-01-01')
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

  it('does not stop the owner', async () => {
    vi.stubEnv('AGENT_BYPASS_KEY', 'owner-key')
    const { reserveRun } = await loadWithCeiling('0', '2099-01-02')
    await reserveRun(req(5), 'chat') // trips
    const owner = new Request('https://americanpeptide.com/api/chat', { method: 'POST', headers: { 'x-agent-key': 'owner-key' } })
    expect((await reserveRun(owner, 'chat')).allowed).toBe(true)
  })

  it('drops Anthropic at SOFT_1 and restricts to Venice at SOFT_2', async () => {
    const { reserveRun } = await loadWithCeiling('20', '2099-01-03')
    const tiers: string[] = []
    for (let n = 20; n < 37; n++) {
      const run = await reserveRun(req(n), 'chat')
      if (run.allowed) tiers.push(run.modelTier)
    }
    expect(tiers[0]).toBe('full')
    expect(tiers[11]).toBe('no_anthropic')
    expect(tiers[16]).toBe('venice_only')
  })
})
