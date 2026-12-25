import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  reserveRun,
  acquireBurst,
  peekQuota,
  readMetering,
  ipBucket,
  hashIp,
  isLikelyBot,
  isSameOriginBrowser,
  FREE_DAILY,
  IP_DAILY_MAX,
  FP_DAILY_MAX,
  sessionFingerprint,
} from './agent-quota'

// Runs against the in-memory KV backend (no Upstash env in tests).

let ipSeq = 0
const freshIp = () => `203.0.${Math.floor(++ipSeq / 250)}.${(ipSeq % 250) + 1}`

function req(ip: string, cookie?: string, userAgent = 'Mozilla/5.0 Test'): Request {
  return new Request('https://americanpeptide.com/api/chat', {
    method: 'POST',
    headers: {
      'x-forwarded-for': ip,
      origin: 'https://americanpeptide.com',
      host: 'americanpeptide.com',
      'user-agent': userAgent,
      'accept-language': 'en-US',
      ...(cookie ? { cookie } : {}),
    },
  })
}

const cookieOf = (setCookie: string | null) => (setCookie ?? '').split(';')[0]

describe('reserveRun', () => {
  let ip: string
  beforeEach(() => {
    ip = freshIp()
  })

  it('gives a visitor exactly FREE_DAILY uses, then denies with reason quota', async () => {
    const first = await reserveRun(req(ip), 'chat')
    expect(first.allowed).toBe(true)
    expect(first.quota?.remaining).toBe(FREE_DAILY - 1)
    const cookie = cookieOf(first.setCookie)
    expect(cookie).toMatch(/^ap_vid=[a-f0-9]{32}$/)

    for (let i = 1; i < FREE_DAILY; i++) {
      const r = await reserveRun(req(ip, cookie), 'chat')
      expect(r.allowed).toBe(true)
      expect(r.setCookie).toBeNull()
    }
    const denied = await reserveRun(req(ip, cookie), 'chat')
    expect(denied.allowed).toBe(false)
    if (!denied.allowed) expect(denied.reason).toBe('quota')
    expect(denied.quota?.remaining).toBe(0)

    // A denied attempt must not consume anything further.
    expect((await peekQuota(req(ip, cookie), 'chat'))?.remaining).toBe(0)
  })

  it('caps a browser that discards its cookie at FP_DAILY_MAX', async () => {
    let allowed = 0
    for (let i = 0; i < FP_DAILY_MAX + 5; i++) {
      if ((await reserveRun(req(ip), 'chat')).allowed) allowed++
    }
    expect(FP_DAILY_MAX).toBeLessThan(IP_DAILY_MAX)
    expect(allowed).toBe(FP_DAILY_MAX)
  })

  it('caps a client that also rotates its User-Agent at IP_DAILY_MAX', async () => {
    let allowed = 0
    for (let i = 0; i < IP_DAILY_MAX + 5; i++) {
      if ((await reserveRun(req(ip, undefined, `Mozilla/5.0 rotating/${i}`), 'chat')).allowed) allowed++
    }
    expect(allowed).toBe(IP_DAILY_MAX)
  })

  it('counts different browsers behind one address separately', async () => {
    for (let i = 0; i < FP_DAILY_MAX; i++) await reserveRun(req(ip, undefined, 'Browser A'), 'chat')
    expect((await reserveRun(req(ip, undefined, 'Browser A'), 'chat')).allowed).toBe(false)
    expect((await reserveRun(req(ip, undefined, 'Browser B'), 'chat')).allowed).toBe(true)
  })

  it('lets a second visitor on the same IP have their own allowance', async () => {
    const a = await reserveRun(req(ip), 'chat')
    const cookieA = cookieOf(a.setCookie)
    for (let i = 1; i < FREE_DAILY; i++) await reserveRun(req(ip, cookieA), 'chat')
    expect((await reserveRun(req(ip, cookieA), 'chat')).allowed).toBe(false)

    const b = await reserveRun(req(ip), 'chat')
    expect(b.allowed).toBe(true)
    expect(b.quota?.remaining).toBe(FREE_DAILY - 1)
  })

  it('refund returns the visitor use; releaseGlobal releases only the global reservation', async () => {
    const r = await reserveRun(req(ip), 'chat')
    const cookie = cookieOf(r.setCookie)
    if (!r.allowed) throw new Error('expected allowed')
    const [before] = await readMetering(1)
    await r.refund()
    const [afterRefund] = await readMetering(1)
    expect((await peekQuota(req(ip, cookie), 'chat'))?.remaining).toBe(FREE_DAILY)
    expect(afterRefund.ceilingUsed).toBe(before.ceilingUsed)
    await r.releaseGlobal()
    const [afterRelease] = await readMetering(1)
    expect(afterRelease.ceilingUsed).toBe(before.ceilingUsed - 1)
  })

  it('keeps chat and analyze allowances separate', async () => {
    const r = await reserveRun(req(ip), 'chat')
    const cookie = cookieOf(r.setCookie)
    expect((await peekQuota(req(ip, cookie), 'analyze'))?.remaining).toBe(FREE_DAILY)
  })

  it('meters requests and denials', async () => {
    const [today] = await readMetering(1)
    expect(today.routes.chat.counters.requests).toBeGreaterThan(0)
    expect(today.routes.chat.counters['denied:quota']).toBeGreaterThan(0)
    expect(today.routes.chat.topCallers.length).toBeGreaterThan(0)
    expect(today.ceilingUsed).toBeGreaterThan(0)
  })
})

describe('sessionFingerprint', () => {
  it('is stable for one browser and differs by address, UA or language', () => {
    const base = sessionFingerprint(req('198.51.100.7'))
    expect(sessionFingerprint(req('198.51.100.7'))).toBe(base)
    expect(sessionFingerprint(req('198.51.100.8'))).not.toBe(base)
    expect(sessionFingerprint(req('198.51.100.7', undefined, 'Other UA'))).not.toBe(base)
    expect(base).toMatch(/^[a-f0-9]{16}$/)
  })

  it('ignores the cookie, so clearing it does not reset the bucket', () => {
    expect(sessionFingerprint(req('198.51.100.7', 'ap_vid=' + 'a'.repeat(32)))).toBe(sessionFingerprint(req('198.51.100.7')))
  })
})

describe('concurrent burst leases', () => {
  it('allows three concurrent requests per IP and admits another after release', async () => {
    const ip = freshIp()
    const first = await acquireBurst(req(ip), 'chat')
    const second = await acquireBurst(req(ip), 'chat')
    const third = await acquireBurst(req(ip), 'chat')
    expect(first?.status).toBe('acquired')
    expect(second?.status).toBe('acquired')
    expect(third?.status).toBe('acquired')
    expect((await acquireBurst(req(ip), 'chat'))?.status).toBe('busy')

    if (first?.status === 'acquired') await first.release()
    const fourth = await acquireBurst(req(ip), 'chat')
    expect(fourth?.status).toBe('acquired')
    await Promise.all([second, third, fourth].map((lease) => lease?.status === 'acquired' ? lease.release() : Promise.resolve()))
  })

  it('expires an abandoned lease without affecting newer requests', async () => {
    vi.useFakeTimers()
    try {
      const ip = freshIp()
      const abandoned = await acquireBurst(req(ip), 'chat')
      expect(abandoned?.status).toBe('acquired')
      vi.advanceTimersByTime(121_000)

      const current = await acquireBurst(req(ip), 'chat')
      expect(current?.status).toBe('acquired')
      if (abandoned?.status === 'acquired') await abandoned.release()
      expect((await acquireBurst(req(ip), 'chat'))?.status).toBe('acquired')
      expect((await acquireBurst(req(ip), 'chat'))?.status).toBe('acquired')
      expect((await acquireBurst(req(ip), 'chat'))?.status).toBe('busy')
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('caller screening', () => {
  it('buckets IPv6 by /64 and leaves IPv4 alone', () => {
    expect(ipBucket('198.51.100.7')).toBe('198.51.100.7')
    expect(ipBucket('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(ipBucket('2001:db8:1:2::1'))
    expect(ipBucket('2001:db8:1:2::1')).not.toBe(ipBucket('2001:db8:1:3::1'))
    expect(hashIp('2001:db8:1:2::1')).toBe(hashIp('2001:db8:1:2:ffff::9'))
  })

  it('flags crawlers and HTTP libraries but not real browsers', () => {
    expect(isLikelyBot(null)).toBe(true)
    expect(isLikelyBot('curl/8.5.0')).toBe(true)
    expect(isLikelyBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true)
    expect(isLikelyBot('Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/126.0.0.0 Safari/537.36')).toBe(true)
    expect(
      isLikelyBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'),
    ).toBe(false)
    expect(
      isLikelyBot('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'),
    ).toBe(false)
  })

  it('requires a same-host Origin header', () => {
    const mk = (origin?: string) =>
      new Request('https://americanpeptide.com/api/chat', {
        method: 'POST',
        headers: { host: 'americanpeptide.com', ...(origin ? { origin } : {}) },
      })
    expect(isSameOriginBrowser(mk('https://americanpeptide.com'))).toBe(true)
    expect(isSameOriginBrowser(mk('https://evil.example'))).toBe(false)
    expect(isSameOriginBrowser(mk())).toBe(false)
  })
})
