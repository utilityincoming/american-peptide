// Browser-side fetch for ClinicalPulse. Returns a plain result, or null when
// the request was aborted; no call here throws.

import type { TrialRecord } from './research-workspace/types'

export type TrialsPage =
  | { ok: true; trials: TrialRecord[]; totalCount: number | null; nextToken: string | null }
  | { ok: false; error: string }

/** GET /api/trials — one page of a ClinicalTrials.gov query. */
export async function fetchTrialsPage(
  query: string,
  pageSize: number,
  pageToken: string | null,
  signal?: AbortSignal,
): Promise<TrialsPage | null> {
  const params = new URLSearchParams({ query, pageSize: String(pageSize) })
  if (pageToken) params.set('pageToken', pageToken)
  try {
    const res = await fetch(`/api/trials?${params}`, { signal })
    let json: Record<string, unknown> = {}
    try {
      json = (await res.json()) as Record<string, unknown>
    } catch {
      // non-JSON body (e.g. a gateway error page)
    }
    if (!res.ok) {
      return { ok: false, error: typeof json.error === 'string' && json.error ? json.error : 'ClinicalTrials.gov request failed' }
    }
    return {
      ok: true,
      trials: Array.isArray(json.trials) ? (json.trials as TrialRecord[]) : [],
      totalCount: typeof json.totalCount === 'number' ? json.totalCount : null,
      nextToken: typeof json.nextPageToken === 'string' ? json.nextPageToken : null,
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return null
    return { ok: false, error: err instanceof Error ? err.message : 'Could not load trials' }
  }
}
