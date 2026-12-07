// Auth contract for the owner-only admin API (/api/admin/usage,
// /api/admin/referrals, /api/admin/referrals/import) and the cron jobs.
// Documented in docs/admin-api.md; this module is the enforcement.
//
//   Credential  `Authorization: Bearer <secret>`. Admin routes read
//               ADMIN_SECRET only; cron routes read CRON_SECRET only. The two
//               never stand in for each other: CRON_SECRET is shared with
//               Vercel Cron and must not unlock admin data. No other place is
//               read: not the query string, not a cookie, not another header.
//   Comparison  constant-time, over SHA-256 digests so neither the content nor
//               the length of the secret leaks through timing.
//   No secret   production builds (NODE_ENV=production, which includes Vercel
//               previews) refuse with 503 `unavailable`; only local development
//               runs open.
//   Failure     401 `unauthorized` with `WWW-Authenticate: Bearer`, no detail
//               about which part was wrong.
//   Caching     every response, success or failure, is `Cache-Control: no-store`.

import crypto from 'node:crypto'

export const ADMIN_NO_STORE = { 'Cache-Control': 'no-store' } as const

function digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value).digest()
}

export function adminSecret(): string | null {
  return process.env.ADMIN_SECRET?.trim() || null
}

export function cronSecret(): string | null {
  return process.env.CRON_SECRET?.trim() || null
}

/** Constant-time check of an Authorization header against the admin secret. */
export function bearerMatches(header: string | null, secret: string): boolean {
  const match = /^Bearer (.+)$/.exec(header ?? '')
  if (!match) return false
  return crypto.timingSafeEqual(digest(match[1]), digest(secret))
}

function requireBearer(req: Request, secret: string | null, envName: string, realm: string): Response | null {
  if (!secret) {
    if (process.env.NODE_ENV !== 'production') return null
    return Response.json(
      {
        error: `${envName} is not set; refusing to serve this route unauthenticated in production.`,
        code: 'unavailable',
      },
      { status: 503, headers: ADMIN_NO_STORE },
    )
  }
  if (bearerMatches(req.headers.get('authorization'), secret)) return null
  return Response.json(
    { error: 'Unauthorized', code: 'unauthorized' },
    { status: 401, headers: { ...ADMIN_NO_STORE, 'WWW-Authenticate': `Bearer realm="${realm}"` } },
  )
}

/**
 * null when the request may proceed; otherwise the response to send. Use as:
 *   const denied = requireAdmin(req); if (denied) return denied
 */
export function requireAdmin(req: Request): Response | null {
  return requireBearer(req, adminSecret(), 'ADMIN_SECRET', 'admin')
}

/** The same contract for scheduled jobs, against CRON_SECRET (sent by Vercel Cron). */
export function requireCron(req: Request): Response | null {
  return requireBearer(req, cronSecret(), 'CRON_SECRET', 'cron')
}
