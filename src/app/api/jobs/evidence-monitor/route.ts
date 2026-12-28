import { ADMIN_NO_STORE, requireCron } from '@/lib/admin-auth'
import { citationInventory } from '@/lib/citation-inventory'
import { scan } from '@/lib/evidence-monitor'
import { REPORT_KEY, readReport } from '@/lib/evidence-state'
import { kv } from '@/lib/kv'
import { IS_APP_BUILD } from '@/lib/platform'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function GET(request: Request) {
  const headers = ADMIN_NO_STORE
  if (IS_APP_BUILD) return new Response(null, { status: 204, headers })
  const denied = requireCron(request)
  if (denied) return denied
  if (!kv.persistent) return Response.json({ error: 'Persistent storage required' }, { status: 503, headers })
  try {
    const report = await scan(citationInventory(), await readReport())
    await kv.set(REPORT_KEY, JSON.stringify(report))
    return Response.json({ checked: report.checked, total: report.total, failed: report.failed.length,
      urgent: report.findings.filter(row => row.priority === 1).length },
    { status: report.failed.length ? 502 : 200, headers })
  } catch {
    return Response.json({ error: 'Citation monitor failed' }, { status: 503, headers })
  }
}
