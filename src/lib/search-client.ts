// Browser-side fetches for the search pages. Each returns the search-flow.ts
// event to dispatch, or null when the request was aborted; no call here throws.

import type { SearchEvent } from './search-flow'

const NETWORK_ERROR = 'Network error'

export interface Trial {
  nctId: string
  title: string
  status: string
  phases: string[]
  sponsor: string | null
  enrollment: number | null
}

export interface TrialResults {
  trials: Trial[]
  totalCount: number
}

export interface Compound {
  cid: number
  name: string
  molecularFormula: string | null
  molecularWeight: string | null
}

const isAbort = (err: unknown) => err instanceof Error && err.name === 'AbortError'

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>
  } catch {
    return {}
  }
}

const errorText = (data: Record<string, unknown>, fallback: string) =>
  typeof data.error === 'string' && data.error ? data.error : fallback

/** GET /api/trials — ClinicalTrials.gov search. */
export async function searchTrials(query: string, signal: AbortSignal): Promise<SearchEvent<TrialResults> | null> {
  try {
    const res = await fetch(`/api/trials?query=${encodeURIComponent(query)}`, { signal })
    const data = await readJson(res)
    if (!res.ok) return { type: 'failed', query, error: errorText(data, 'Search failed') }
    const trials = Array.isArray(data.trials) ? (data.trials as Trial[]) : []
    const totalCount = typeof data.totalCount === 'number' ? data.totalCount : 0
    return { type: 'succeeded', query, data: { trials, totalCount } }
  } catch (err) {
    if (isAbort(err)) return null
    return { type: 'failed', query, error: err instanceof Error ? err.message : NETWORK_ERROR }
  }
}

/** GET /api/pubchem — compound lookup by name; 404 or no hits is `empty`. */
export async function searchCompounds(query: string, signal: AbortSignal): Promise<SearchEvent<Compound[]> | null> {
  try {
    const res = await fetch(`/api/pubchem?name=${encodeURIComponent(query)}`, { signal })
    if (res.status === 404) return { type: 'empty', query }
    const data = await readJson(res)
    if (!res.ok) return { type: 'failed', query, error: errorText(data, 'Search failed') }
    const compounds = Array.isArray(data.compounds) ? (data.compounds as Compound[]) : []
    return compounds.length ? { type: 'succeeded', query, data: compounds } : { type: 'empty', query }
  } catch (err) {
    if (isAbort(err)) return null
    return { type: 'failed', query, error: err instanceof Error ? err.message : NETWORK_ERROR }
  }
}
