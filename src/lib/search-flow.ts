// Query → results search — the client-side state machine shared by the
// trials page (/trials) and compound search (/compounds).
//
// Pure: no React, no DOM, no fetch. Pages hold it in useReducer and dispatch
// events; fetches live in search-client.ts. Tests: search-flow.test.ts.
//
//      idle ──started──▶ loading ──succeeded──▶ success
//        ▲                 │  ▲ ├──empty─────▶ empty
//        │                 │  │ └──failed────▶ error
//        └────cleared──────┘  └──started── (from any state: a new query)
//
// Every result carries the query it answers; one that doesn't match the
// query being loaded is stale and ignored. `loading` keeps the last results
// so a page can leave them on screen while the next query runs.

export type SearchState<T> =
  | { status: 'idle' }
  | { status: 'loading'; query: string; previous: T | null }
  | { status: 'success'; query: string; data: T }
  | { status: 'empty'; query: string }
  | { status: 'error'; query: string; error: string }

export type SearchEvent<T> =
  | { type: 'started'; query: string }
  | { type: 'cleared' }
  | { type: 'succeeded'; query: string; data: T }
  | { type: 'empty'; query: string }
  | { type: 'failed'; query: string; error: string }

export const idleSearch = { status: 'idle' } as const

export function searchReducer<T>(state: SearchState<T>, event: SearchEvent<T>): SearchState<T> {
  switch (event.type) {
    case 'started':
      return { status: 'loading', query: event.query, previous: lastData(state) }
    case 'cleared':
      return state.status === 'idle' ? state : { status: 'idle' }
    case 'succeeded':
    case 'empty':
    case 'failed':
      if (state.status !== 'loading' || state.query !== event.query) return state
      if (event.type === 'succeeded') return { status: 'success', query: event.query, data: event.data }
      if (event.type === 'empty') return { status: 'empty', query: event.query }
      return { status: 'error', query: event.query, error: event.error }
  }
}

// ── Selectors ────────────────────────────────────────────────────────────────

/** The query a fetch should run for now, or null when nothing is loading. */
export function pendingQuery<T>(state: SearchState<T>): string | null {
  return state.status === 'loading' ? state.query : null
}

/** The newest results: the current ones, or the ones kept while loading. */
export function lastData<T>(state: SearchState<T>): T | null {
  if (state.status === 'success') return state.data
  if (state.status === 'loading') return state.previous
  return null
}
