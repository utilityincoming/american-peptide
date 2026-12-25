// Browser-side allowance reads for the research page. No call here throws.
import { parseAgentSummary, type AgentSummary } from './pass-flow'

/** GET /api/pass — the remaining daily allowance, or null when unreadable. */
export async function fetchAgentSummary(): Promise<AgentSummary | null> {
  try {
    const res = await fetch('/api/pass')
    return res.ok ? parseAgentSummary(await res.json()) : null
  } catch {
    return null
  }
}
