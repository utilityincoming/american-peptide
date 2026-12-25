// Free daily allowance, spend ceiling, and metering for the model-backed routes
// (/api/chat, /api/analyze-peptide).
//
// Layers:
//   1. Visitor allowance — AGENT_FREE_DAILY (default 5) uses per visitor per
//      UTC day (resets 00:00 UTC). A visitor is an anonymous first-party
//      cookie (ap_vid); no account needed.
//   2. Session fingerprint — AGENT_FP_DAILY_MAX (default 2x the allowance) per
//      salted hash of IP bucket + User-Agent + Accept-Language. Holds against a
//      browser that clears its cookie and comes back, while two people behind
//      one address with different browsers still count separately.
//   3. Per-IP cap — AGENT_IP_DAILY_MAX (default 3x the allowance). The bound
//      that holds against a client that also rotates its User-Agent; looser
//      than the allowance so several people behind one shared address (office,
//      mobile carrier NAT) each still get their own allowance.
//   4. Global ceiling — AGENT_DAILY_CEILING (default 400) free model runs per UTC DAY across
//      all visitors and both routes. The owner's hard stop on unpaid spend.
//      The first run over it trips a circuit breaker (a KV flag until the end
//      of the UTC day): from then on every free request is refused before any
//      counter is touched, and the routes serve the reference floor directly.

// Counters are reserved up front (INCR, then compare) so concurrent requests
// can't overshoot, and the visitor/IP reservation is refunded when no model
// answer was produced. If the store errors, reservation FAILS CLOSED — callers
// degrade to model-free content rather than spend unmetered.
//
// Metering rides alongside: per-day counters by outcome/provider/tokens plus a
// per-caller tally keyed by a salted IP hash (never the raw address), surfaced
// at GET /api/admin/usage.

import crypto from 'node:crypto'
import { kv } from './kv'
import { utcDate } from './api-keys'


function envInt(name: string, fallback: number): number {
  const n = Number(process.env[name])
  return Number.isFinite(n) && n >= 0 && process.env[name]?.trim() ? Math.floor(n) : fallback
}

export const FREE_DAILY = envInt('AGENT_FREE_DAILY', 5)
export const IP_DAILY_MAX = Math.max(FREE_DAILY, envInt('AGENT_IP_DAILY_MAX', FREE_DAILY * 3))
export const FP_DAILY_MAX = Math.max(FREE_DAILY, envInt('AGENT_FP_DAILY_MAX', FREE_DAILY * 2))
export const GLOBAL_DAILY_CEILING = envInt('AGENT_DAILY_CEILING', 400)
function envRatio(name: string, fallback: number): number {
  const raw = process.env[name]?.trim()
  const n = Number(raw)
  return raw && Number.isFinite(n) && n >= 0 && n <= 1 ? n : fallback
}
const SOFT_1 = envRatio('AGENT_SOFT_1', 0.60)
const SOFT_2 = envRatio('AGENT_SOFT_2', 0.85)
export type ModelTier = 'full' | 'no_anthropic' | 'venice_only'

function modelTier(globalCount: number): ModelTier {
  if (globalCount >= GLOBAL_DAILY_CEILING * SOFT_2) return 'venice_only'
  if (globalCount >= GLOBAL_DAILY_CEILING * SOFT_1) return 'no_anthropic'
  return 'full'
}
/** AGENT_QUOTA=off disables the daily visitor/IP allowance (the ceiling still applies). */
const ALLOWANCE_ENABLED = process.env.AGENT_QUOTA !== 'off'

export type QuotaScope = 'chat' | 'analyze'

const COUNTER_TTL_SEC = 60 * 60 * 48 // daily counters live ~2 days
const METER_TTL_SEC = 60 * 60 * 24 * 60 // 60 days of metering history
const COOKIE = 'ap_vid'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

// ── Caller identity ───────────────────────────────────────────────────────────

export function clientIp(req: Request): string {
  // Behind Cloudflare, CF-Connecting-IP is the single trustworthy client address;
  // x-forwarded-for then carries Cloudflare's edge IPs too, so prefer CF's header
  // first. Falls back to the first XFF hop, then x-real-ip, for non-CF paths
  // (direct Vercel, previews, local).
  const cf = req.headers.get('cf-connecting-ip')
  if (cf?.trim()) return cf.trim()
  const fwd = req.headers.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0] : req.headers.get('x-real-ip'))?.trim() || 'unknown'
}

/**
 * Collapse an address to the unit one subscriber controls: IPv4 as-is, IPv6 to
 * its /64 (a single customer can rotate freely through the low 64 bits).
 */
export function ipBucket(ip: string): string {
  if (!ip.includes(':')) return ip
  const [head, tail = ''] = ip.toLowerCase().split('::')
  const groups = head.split(':').filter(Boolean)
  if (ip.includes('::')) {
    const tailGroups = tail.split(':').filter(Boolean)
    while (groups.length + tailGroups.length < 8) groups.push('0')
    groups.push(...tailGroups)
  }
  return groups.slice(0, 4).join(':') + '::/64'
}

/** Salted, truncated hash — stable enough to spot a heavy caller, not reversible. */
export function hashIp(ip: string): string {
  const salt = process.env.ADMIN_SECRET || process.env.CRON_SECRET || 'ap-ip-salt'
  return crypto.createHash('sha256').update(`${salt}:${ipBucket(ip)}`).digest('hex').slice(0, 12)
}

/**
 * Cookie-independent session key: the caller's address bucket plus the headers
 * a browser sends unchanged on every request. Salted and truncated like hashIp.
 */
export function sessionFingerprint(req: Request): string {
  const salt = process.env.ADMIN_SECRET || process.env.CRON_SECRET || 'ap-ip-salt'
  const parts = [
    ipBucket(clientIp(req)),
    req.headers.get('user-agent') ?? '',
    req.headers.get('accept-language') ?? '',
  ]
  return crypto.createHash('sha256').update(`${salt}:fp:${parts.join('\n')}`).digest('hex').slice(0, 16)
}

function readVisitorId(req: Request): string | null {
  const m = /(?:^|;\s*)ap_vid=([a-f0-9]{32})(?:;|$)/.exec(req.headers.get('cookie') ?? '')
  return m ? m[1] : null
}

function visitorCookie(id: string): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${COOKIE}=${id}; Path=/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; SameSite=Lax${secure}`
}

// ── Request screening ─────────────────────────────────────────────────────────

/**
 * Owner/automation bypass: `x-agent-key` matching AGENT_BYPASS_KEY (falls back
 * to ADMIN_SECRET). Lets the eval script and the owner call the agent without
 * the browser-origin requirement or the visitor allowance. Never set client-side.
 */
export function isOwnerBypass(req: Request): boolean {
  const secret = process.env.AGENT_BYPASS_KEY || process.env.ADMIN_SECRET
  const given = req.headers.get('x-agent-key')
  if (!secret || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(secret)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

/**
 * True only for a browser request from this site's own pages. Browsers always
 * attach Origin to a POST fetch, so a missing Origin means a non-browser client
 * (script, crawler) — those are refused rather than left to spend the budget.
 * A script can forge the header; this is friction, the counters are the bound.
 */
export function isSameOriginBrowser(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host === req.headers.get('host')
  } catch {
    return false
  }
}

const BOT_UA =
  /bot\b|bot[/;) ]|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|scrap|python-requests|python-urllib|aiohttp|httpx|curl\/|wget\/|go-http-client|node-fetch|axios\/|okhttp|libwww|facebookexternalhit|gptbot|claudebot|ccbot|bytespider|perplexity|ahrefs|semrush|mj12|dotbot|petalbot|yandex|baiduspider|duckduck|bingpreview/i

/** Self-identified crawlers and HTTP libraries. An empty UA counts as a bot. */
export function isLikelyBot(userAgent: string | null): boolean {
  return !userAgent || BOT_UA.test(userAgent)
}

// ── Quota ─────────────────────────────────────────────────────────────────────

export interface QuotaStatus {
  /** Free uses per visitor per UTC day. */
  limit: number
  remaining: number
  period: 'day'
  /** ISO time the allowance resets (next 00:00 UTC). */
  resetsAt: string
}

/** The UTC day containing `now`, at 00:00 UTC. */
function dayStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
}

/** Stable id for the current allowance window, e.g. "2026-11-15". */
export function dayId(now = new Date()): string {
  return dayStart(now).toISOString().slice(0, 10)
}

export function dayResetsAt(now = new Date()): string {
  return new Date(dayStart(now).getTime() + 86_400_000).toISOString()
}

function status(visitorCount: number, ipCount: number, fpCount: number): QuotaStatus {
  const remaining = Math.max(
    0,
    Math.min(FREE_DAILY - visitorCount, IP_DAILY_MAX - ipCount, FP_DAILY_MAX - fpCount),
  )
  return { limit: FREE_DAILY, remaining, period: 'day', resetsAt: dayResetsAt() }
}

const visitorKey = (scope: QuotaScope, id: string, day: string) => `quota:${scope}:v:${id}:d${day}`
const ipKey = (scope: QuotaScope, ipHash: string, day: string) => `quota:${scope}:ip:${ipHash}:d${day}`
const fpKey = (scope: QuotaScope, fp: string, day: string) => `quota:${scope}:fp:${fp}:d${day}`
const breakerKey = (date: string) => `quota:breaker:${date}`

const globalKey = (date: string) => `quota:global:${date}`

export type Reservation =
  | {
      allowed: true
      quota: QuotaStatus | null // null when no allowance applies (owner bypass)
      /** Provider-chain restriction as the global spend ceiling approaches. */
      modelTier: ModelTier
      /** Give the visitor their use back (no model answer was produced). */
      refund: () => Promise<void>
      /** Release the global reservation only when no provider was invoked. */
      releaseGlobal: () => Promise<void>
      /** Set-Cookie value when a new visitor id was issued, else null. */
      setCookie: string | null
    }
  | {
      allowed: false
      /** quota = visitor/IP allowance spent; ceiling = site-wide daily stop;
       *  unavailable = the counter store errored (fail closed). */
      reason: 'quota' | 'ceiling' | 'unavailable'
      quota: QuotaStatus | null
      setCookie: string | null
    }

/**
 * Reserve one model run for this caller. Must be called before any model work;
 * call `refund()` if the request ends without a model answer.
 */
export async function reserveRun(req: Request, scope: QuotaScope): Promise<Reservation> {
  const date = utcDate()
  const ipHash = hashIp(clientIp(req))
  const bypass = isOwnerBypass(req)

  const existing = readVisitorId(req)
  const visitor = existing ?? crypto.randomBytes(16).toString('hex')
  const setCookie = existing || bypass ? null : visitorCookie(visitor)

  try {
    void meter(scope, { requests: 1, ...(bypass ? { bypass: 1 } : {}) }, ipHash)

    if (bypass) {
      await kv.incrBy(globalKey(date), 1, COUNTER_TTL_SEC)
      return { allowed: true, quota: null, modelTier: 'full', refund: async () => {}, releaseGlobal: async () => {}, setCookie: null }
    }

    // Circuit breaker: once today's ceiling has tripped, refuse free runs
    // without touching any counter. The route serves the reference floor.
    if (await kv.get(breakerKey(date))) {
      void meter(scope, { 'denied:breaker': 1 })
      return { allowed: false, reason: 'ceiling', quota: null, setCookie }
    }

    const day = dayId()
    const vKey = visitorKey(scope, visitor, day)
    const iKey = ipKey(scope, ipHash, day)
    const fKey = fpKey(scope, sessionFingerprint(req), day)
    const counted = ALLOWANCE_ENABLED
    const [vCount, iCount, fCount, gCount] = await Promise.all([
      counted ? kv.incrBy(vKey, 1, COUNTER_TTL_SEC) : 0,
      counted ? kv.incrBy(iKey, 1, COUNTER_TTL_SEC) : 0,
      counted ? kv.incrBy(fKey, 1, COUNTER_TTL_SEC) : 0,
      kv.incrBy(globalKey(date), 1, COUNTER_TTL_SEC),
    ])

    const refundVisitor = async () => {
      if (!counted) return
      try {
        await Promise.all([
          kv.incrBy(vKey, -1, COUNTER_TTL_SEC),
          kv.incrBy(iKey, -1, COUNTER_TTL_SEC),
          kv.incrBy(fKey, -1, COUNTER_TTL_SEC),
        ])
      } catch {
        /* a lost refund costs the visitor one use; never fail the request on it */
      }
    }

    const overAllowance = counted && (vCount > FREE_DAILY || iCount > IP_DAILY_MAX || fCount > FP_DAILY_MAX)
    const overCeiling = gCount > GLOBAL_DAILY_CEILING
    if (overCeiling) {
      // Trip the breaker until the UTC day rolls over (plus a minute of slack).
      const ttl = Math.ceil((Date.parse(dayResetsAt()) - Date.now()) / 1000) + 60
      try {
        await kv.set(breakerKey(date), '1', Math.max(60, ttl))
        void meter(scope, { 'breaker:tripped': 1 })
      } catch {
        /* the ceiling check itself still holds without the flag */
      }
    }
    if (overAllowance || overCeiling) {
      // Nothing was spent: release every counter this attempt took.
      await refundVisitor()
      try {
        await kv.incrBy(globalKey(date), -1, COUNTER_TTL_SEC)
      } catch {
        /* over-counting the ceiling only makes it stricter */
      }
      const reason = overAllowance ? 'quota' : 'ceiling'
      void meter(scope, { [`denied:${reason}`]: 1 })
      return {
        allowed: false,
        reason,
        quota: counted ? status(vCount - 1, iCount - 1, fCount - 1) : null,
        setCookie,
      }
    }

    return {
      allowed: true,
      quota: counted ? status(vCount, iCount, fCount) : null,
      modelTier: modelTier(gCount),
      refund: async () => {
        await refundVisitor()
        void meter(scope, { refunded: 1 })
      },
      releaseGlobal: async () => {
        try {
          await kv.incrBy(globalKey(date), -1, COUNTER_TTL_SEC)
        } catch {
          /* over-counting only makes the ceiling stricter */
        }
      },
      setCookie,
    }
  } catch (err) {
    console.error(`[quota] counter store unavailable; failing closed: ${err instanceof Error ? err.message : err}`)
    return { allowed: false, reason: 'unavailable', quota: null, setCookie: null }
  }
}

export type BurstLease =
  | { status: 'acquired'; release: () => Promise<void> }
  | { status: 'busy' }
  | { status: 'unavailable' }

/**
 * Three concurrent model requests per IP, independent of the daily allowance.
 * Each lease owns a token key (120s > the 90s request budget), so an expired
 * request can never decrement a newer generation's counter. Adding the token
 * before counting also makes simultaneous acquisitions fail closed, never over 3.
 */
export async function acquireBurst(req: Request, scope: QuotaScope): Promise<BurstLease> {
  if (isOwnerBypass(req)) return { status: 'acquired', release: async () => {} }
  const base = `quota:burst:${scope}:${hashIp(clientIp(req))}`
  const activeKey = `${base}:active`
  const token = crypto.randomBytes(12).toString('hex')
  const tokenKey = `${base}:${token}`
  const remove = async () => {
    await kv.del(tokenKey)
    await kv.srem(activeKey, token)
  }
  try {
    await kv.set(tokenKey, '1', 120)
    await kv.sadd(activeKey, token)
    const members = await kv.smembers(activeKey)
    let active = 0
    for (const member of members) {
      if (await kv.get(`${base}:${member}`)) active++
      else await kv.srem(activeKey, member)
    }
    if (active > 3) {
      await remove()
      return { status: 'busy' }
    }
    let released = false
    return {
      status: 'acquired',
      release: async () => {
        if (released) return
        released = true
        try {
          await remove()
        } catch {
          // The token's 120s expiry clears an abandoned lease.
        }
      },
    }
  } catch {
    return { status: 'unavailable' }
  }
}

/** Read the caller's remaining free allowance without consuming any. */
export async function peekQuota(req: Request, scope: QuotaScope): Promise<QuotaStatus | null> {
  if (!ALLOWANCE_ENABLED) return null
  const day = dayId()
  const visitor = readVisitorId(req)
  try {
    const [v, i, f] = await Promise.all([
      visitor ? kv.get(visitorKey(scope, visitor, day)) : null,
      kv.get(ipKey(scope, hashIp(clientIp(req)), day)),
      kv.get(fpKey(scope, sessionFingerprint(req), day)),
    ])
    return status(Number(v) || 0, Number(i) || 0, Number(f) || 0)
  } catch {
    return null
  }
}

// ── Metering ──────────────────────────────────────────────────────────────────

const meterKey = (scope: QuotaScope, date: string) => `meter:${scope}:${date}`
const callersKey = (scope: QuotaScope, date: string) => `meter:${scope}:${date}:callers`

/**
 * Add to today's counters for a route. Best-effort and never throws — metering
 * must not affect the request. `ipHash` additionally tallies the caller.
 */
export async function meter(
  scope: QuotaScope,
  fields: Record<string, number>,
  ipHash?: string,
): Promise<void> {
  const date = utcDate()
  try {
    await Promise.all([
      ...Object.entries(fields)
        .filter(([, n]) => n)
        .map(([f, n]) => kv.hincrby(meterKey(scope, date), f, Math.round(n), METER_TTL_SEC)),
      ...(ipHash ? [kv.hincrby(callersKey(scope, date), ipHash, 1, METER_TTL_SEC)] : []),
    ])
  } catch {
    /* best-effort */
  }
}

export interface MeterDay {
  date: string
  /** Free model runs counted against the site-wide daily ceiling (both routes). */
  ceilingUsed: number
  routes: Record<QuotaScope, { counters: Record<string, number>; distinctCallers: number; topCallers: { ipHash: string; requests: number }[] }>
}

function toNumbers(h: Record<string, string> | null): Record<string, number> {
  return Object.fromEntries(Object.entries(h ?? {}).map(([k, v]) => [k, Number(v) || 0]))
}

/** Metering for the last `days` UTC days, newest first (for the admin view). */
export async function readMetering(days: number): Promise<MeterDay[]> {
  const out: MeterDay[] = []
  const now = Date.now()
  for (let i = 0; i < days; i++) {
    const date = new Date(now - i * 86_400_000).toISOString().slice(0, 10)
    const scopes: QuotaScope[] = ['chat', 'analyze']
    const [ceiling, ...hashes] = await Promise.all([
      kv.get(globalKey(date)),
      ...scopes.flatMap((s) => [kv.hgetall(meterKey(s, date)), kv.hgetall(callersKey(s, date))]),
    ])
    const routes = {} as MeterDay['routes']
    scopes.forEach((s, idx) => {
      const callers = Object.entries(toNumbers(hashes[idx * 2 + 1] as Record<string, string> | null))
        .map(([ipHash, requests]) => ({ ipHash, requests }))
        .sort((a, b) => b.requests - a.requests)
      routes[s] = {
        counters: toNumbers(hashes[idx * 2] as Record<string, string> | null),
        distinctCallers: callers.length,
        topCallers: callers.slice(0, 10),
      }
    })
    out.push({ date, ceilingUsed: Math.max(0, Number(ceiling) || 0), routes })
  }
  return out
}
