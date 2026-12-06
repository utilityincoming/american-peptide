// ClinicalPulse (research workspace → trials) — the client-side state machine.
//
// Pure: no React, no DOM, no fetch. ClinicalPulse holds it in useReducer and
// dispatches events; fetches live in pulse-client.ts, and the component does
// the side effects (snapshot + in-memory cache) around them.
// Tests: pulse-flow.test.ts.
//
//                   query_changed (cached)
//        ┌──────────────────────────────────────────┐
//        │                                          ▼
//    loading ──loaded──▶ ready{page: idle} ◀──page_loaded── ready{page: loading}
//        │                 │      ▲                            ▲
//        └──failed──▶ error│      └─page_failed─▶ ready{page: failed}
//                          └────page_started───────────────────┘
//
//    query_changed (not cached) moves any state to loading. Every result
//    carries the query it answers; one for another query is ignored.

import { mergeTrials } from './research-workspace/pulse'
import type { TrialDelta } from './research-workspace/pulse'
import type { TrialRecord } from './research-workspace/types'

export const PULSE_PAGE = 40
/** Stop after five pages so a broad query cannot walk the whole registry. */
export const PULSE_MAX_LOADED = PULSE_PAGE * 5

export interface PulseData {
  trials: TrialRecord[]
  /** Registry total reported for the query (or the loaded count). */
  total: number
  nextToken: string | null
  /** When the shown data was fetched or snapshotted. */
  asOf: string | null
  /** Set when showing a saved snapshot because the registry was unreachable. */
  staleNote: string | null
  deltas: TrialDelta[]
}

export type PageState = { status: 'idle' } | { status: 'loading' } | { status: 'failed'; error: string }

export type PulseState =
  | { status: 'loading'; query: string }
  | { status: 'ready'; query: string; data: PulseData; page: PageState }
  | { status: 'error'; query: string; error: string }

export type PulseEvent =
  | { type: 'query_changed'; query: string; cached: PulseData | null }
  | { type: 'loaded'; query: string; data: PulseData }
  | { type: 'failed'; query: string; error: string }
  | { type: 'page_started' }
  | { type: 'page_loaded'; query: string; incoming: TrialRecord[]; nextToken: string | null; reportedTotal: number | null }
  | { type: 'page_failed'; query: string; error: string }

const IDLE_PAGE: PageState = { status: 'idle' }

export function initialPulse(query: string, cached: PulseData | null): PulseState {
  return cached ? { status: 'ready', query, data: cached, page: IDLE_PAGE } : { status: 'loading', query }
}

/** Fold a further page into loaded data: dedupe, cap, keep the larger total. */
export function mergePage(
  data: PulseData,
  incoming: TrialRecord[],
  nextToken: string | null,
  reportedTotal: number | null,
): PulseData {
  const trials = mergeTrials(data.trials, incoming).slice(0, PULSE_MAX_LOADED)
  return {
    ...data,
    trials,
    nextToken: trials.length >= PULSE_MAX_LOADED ? null : nextToken,
    total: reportedTotal != null && reportedTotal >= data.total ? reportedTotal : data.total,
  }
}

export function pulseReducer(state: PulseState, event: PulseEvent): PulseState {
  switch (event.type) {
    case 'query_changed':
      return initialPulse(event.query, event.cached)
    case 'loaded':
      if (state.status !== 'loading' || state.query !== event.query) return state
      return { status: 'ready', query: event.query, data: event.data, page: IDLE_PAGE }
    case 'failed':
      if (state.status !== 'loading' || state.query !== event.query) return state
      return { status: 'error', query: event.query, error: event.error }
    case 'page_started':
      if (!canLoadMore(state) || state.status !== 'ready') return state
      return { ...state, page: { status: 'loading' } }
    case 'page_loaded':
      if (state.status !== 'ready' || state.query !== event.query || state.page.status !== 'loading') return state
      return {
        ...state,
        data: mergePage(state.data, event.incoming, event.nextToken, event.reportedTotal),
        page: IDLE_PAGE,
      }
    case 'page_failed':
      if (state.status !== 'ready' || state.query !== event.query || state.page.status !== 'loading') return state
      return { ...state, page: { status: 'failed', error: event.error } }
  }
}

// ── Selectors ────────────────────────────────────────────────────────────────

/** The query to fetch the first page for, or null when none is needed. */
export function pendingPulseQuery(state: PulseState): string | null {
  return state.status === 'loading' ? state.query : null
}

export function pulseData(state: PulseState): PulseData | null {
  return state.status === 'ready' ? state.data : null
}

/** Whether another page can be requested now. */
export function canLoadMore(state: PulseState): boolean {
  if (state.status !== 'ready' || state.page.status === 'loading') return false
  const { trials, total, nextToken } = state.data
  return Boolean(nextToken) && trials.length < PULSE_MAX_LOADED && trials.length < total
}

export function isLoadingPage(state: PulseState): boolean {
  return state.status === 'ready' && state.page.status === 'loading'
}

/** The message to show beside the results: a failed next page. */
export function pageError(state: PulseState): string | null {
  return state.status === 'ready' && state.page.status === 'failed' ? state.page.error : null
}
