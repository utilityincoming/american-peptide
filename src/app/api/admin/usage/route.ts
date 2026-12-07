import { NextRequest, NextResponse } from 'next/server'
import { getUsage, TIERS } from '@/lib/api-keys'
import { kv } from '@/lib/kv'
import { readMetering, FREE_DAILY, IP_DAILY_MAX, FP_DAILY_MAX, GLOBAL_DAILY_CEILING } from '@/lib/agent-quota'
import { budgetLimits } from '@/lib/agent-budget'
import { passSalesEnabled, PASS_PRICE_CENTS, PASS_DAYS, PASS_DAILY_MAX } from '@/lib/agent-pass'
import { getAgentBacklog } from '@/lib/agent-backlog'
import { requireAdmin, ADMIN_NO_STORE } from '@/lib/admin-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// GET /api/admin/usage — the "who uses what" view. Lists every issued key with
// its tier, label, and usage (today + lifetime total), plus the anonymous
// aggregate. This is the data that informs pricing/tier decisions.
//
// Auth: the admin contract in src/lib/admin-auth.ts (docs/admin-api.md) —
// `Authorization: Bearer <ADMIN_SECRET>`, constant-time compared; refused in
// production when no secret is configured; never cached.
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req)
  if (denied) return denied

  const hashes = await kv.smembers('apikey:all')
  const keys = await Promise.all(
    hashes.map(async (hash) => {
      const rec = await kv.hgetall(`apikey:${hash}`)
      const usage = await getUsage(`key:${hash}`)
      return {
        prefix: rec?.prefix ?? null,
        tier: rec?.tier ?? null,
        label: rec?.label ?? '',
        email: rec?.email ?? '',
        created: rec?.createdAt ?? null,
        usage,
      }
    }),
  )
  keys.sort((a, b) => b.usage.total - a.usage.total)

  const anonymous = await getUsage('anonymous')

  // Model-backed routes (/api/chat, /api/analyze-peptide): per-day outcomes,
  // provider mix, tokens, and heaviest callers. ?days=N (default 7, max 30).
  const days = Math.min(Math.max(Number(req.nextUrl.searchParams.get('days')) || 7, 1), 30)
  const agent = {
    limits: {
      freePerVisitorPerDay: FREE_DAILY,
      maxPerSessionFingerprintPerDay: FP_DAILY_MAX,
      maxPerIpPerDay: IP_DAILY_MAX,
      siteWideFreeRunsPerDay: GLOBAL_DAILY_CEILING,
      perRequest: budgetLimits(),
    },
    pass: {
      salesEnabled: passSalesEnabled,
      priceCents: PASS_PRICE_CENTS,
      days: PASS_DAYS,
      fairUsePerDay: PASS_DAILY_MAX,
    },
    days: await readMetering(days),
  }

  return NextResponse.json({
    generated: new Date().toISOString(),
    persistent: kv.persistent,
    tiers: TIERS,
    keyCount: keys.length,
    anonymous,
    keys,
    agent,
    // Questions asked often enough to be a catalog or grounding gap.
    backlog: await getAgentBacklog(),
  }, { headers: ADMIN_NO_STORE })
}
