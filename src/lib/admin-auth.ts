// Auth contract for the owner-only admin API (GET /api/admin/usage).
// Documented in docs/admin-api.md; this module is the enforcement.
//
//   Credential  `Authorization: Bearer <secret>`, where the secret is
//               ADMIN_SECRET, falling back to CRON_SECRET when ADMIN_SECRET
//               is unset. No other place is read: not the query string, not a
//               cookie, not another header.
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
  return process.env.ADMIN_SECRET?.trim() || process.env.CRON_SECRET?.trim() || null
}

/** Constant-time check of an Authorization header against the admin secret. */
export function bearerMatches(header: string | null, secret: string): boolean {
  const match = /^Bearer (.+)$/.exec(header ?? '')
  if (!match) return false
  return crypto.timingSafeEqual(digest(match[1]), digest(secret))
}

/**
 * null when the request may proceed; otherwise the response to send. Use as:
 *   const denied = requireAdmin(req); if (denied) return denied
 */
export function requireAdmin(req: Request): Response | null {
  const secret = adminSecret()
  if (!secret) {
    if (process.env.NODE_ENV !== 'production') return null
    return Response.json(
      {
        error: 'ADMIN_SECRET (or CRON_SECRET) is not set; refusing to serve admin data unauthenticated in production.',
        code: 'unavailable',
      },
      { status: 503, headers: ADMIN_NO_STORE },
    )
  }
  if (bearerMatches(req.headers.get('authorization'), secret)) return null
  return Response.json(
    { error: 'Unauthorized', code: 'unauthorized' },
    { status: 401, headers: { ...ADMIN_NO_STORE, 'WWW-Authenticate': 'Bearer realm="admin"' } },
  )
}
