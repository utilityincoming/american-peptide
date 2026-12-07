import { NextRequest, NextResponse } from 'next/server'
import { getReferralStats } from '@/lib/referrals'
import { ADMIN_NO_STORE, requireAdmin } from '@/lib/admin-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// GET /api/admin/referrals — aggregate referral-click counts from the /go/<id>
// affiliate redirect: per vendor (all-time + the last N monthly buckets) and per
// vendor×product deep link. Aggregate only — no IP, user agent, or per-click
// identifier is stored, so there is no personal data here.
//
// Query: ?months=<1..13> to widen the monthly window (default 6).
//
// Auth: ADMIN_SECRET as a Bearer token (src/lib/admin-auth.ts) — the same
// gate as /api/admin/usage. If it is unset, it refuses to run in production
// and is open only in local dev.
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req)
  if (denied) return denied

  const requested = Number(req.nextUrl.searchParams.get('months'))
  const monthsBack =
    Number.isFinite(requested) && requested > 0 ? Math.min(Math.floor(requested), 13) : 6

  const stats = await getReferralStats(monthsBack)
  return NextResponse.json(stats, { headers: ADMIN_NO_STORE })
}
