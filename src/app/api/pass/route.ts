import { NextRequest } from 'next/server'
import { peekQuota } from '@/lib/agent-quota'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// GET /api/pass — the caller's remaining daily allowance for the research UI.
// The route name is retained to avoid changing the client endpoint; it consumes nothing.
export async function GET(request: NextRequest) {
  const quota = await peekQuota(request, 'chat')
  return Response.json(
    { enabled: quota !== null, ...(quota ?? {}) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
