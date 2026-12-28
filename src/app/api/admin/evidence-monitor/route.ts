import { ADMIN_NO_STORE, requireAdmin } from '@/lib/admin-auth'
import { readReport } from '@/lib/evidence-state'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const denied = requireAdmin(request)
  if (denied) return denied
  const headers = ADMIN_NO_STORE
  try {
    const report = await readReport()
    if (!report) return Response.json({ status: 'not_run' }, { status: 404, headers })
    const stale = !report.lastComplete || Date.now() - Date.parse(report.lastComplete) > 36 * 3600000
    return Response.json({ ...report, stale, complete: !report.failed.length }, { headers })
  } catch {
    return Response.json({ error: 'Report unavailable' }, { status: 503, headers })
  }
}
