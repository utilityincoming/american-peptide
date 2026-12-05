import { describe, it, expect } from 'vitest'
import { idleSearch, lastData, pendingQuery, searchReducer, type SearchEvent, type SearchState } from './search-flow'

const run = (...events: SearchEvent<string[]>[]): SearchState<string[]> =>
  events.reduce<SearchState<string[]>>(searchReducer, idleSearch)

describe('searchReducer', () => {
  it('starts idle with nothing pending', () => {
    expect(run()).toEqual({ status: 'idle' })
    expect(pendingQuery(run())).toBeNull()
  })

  it('loads, then settles on success, empty or error', () => {
    const loading = run({ type: 'started', query: 'bpc' })
    expect(loading).toEqual({ status: 'loading', query: 'bpc', previous: null })
    expect(pendingQuery(loading)).toBe('bpc')
    expect(run({ type: 'started', query: 'bpc' }, { type: 'succeeded', query: 'bpc', data: ['a'] })).toEqual({
      status: 'success',
      query: 'bpc',
      data: ['a'],
    })
    expect(run({ type: 'started', query: 'bpc' }, { type: 'empty', query: 'bpc' })).toEqual({ status: 'empty', query: 'bpc' })
    expect(run({ type: 'started', query: 'bpc' }, { type: 'failed', query: 'bpc', error: 'down' })).toEqual({
      status: 'error',
      query: 'bpc',
      error: 'down',
    })
  })

  it('keeps the last results visible while a new query loads', () => {
    const s = run(
      { type: 'started', query: 'a' },
      { type: 'succeeded', query: 'a', data: ['x'] },
      { type: 'started', query: 'b' },
    )
    expect(s).toEqual({ status: 'loading', query: 'b', previous: ['x'] })
    expect(lastData(s)).toEqual(['x'])
  })

  it('ignores a result for a query that is no longer loading', () => {
    const s = run(
      { type: 'started', query: 'a' },
      { type: 'started', query: 'b' },
      { type: 'succeeded', query: 'a', data: ['stale'] },
    )
    expect(s).toEqual({ status: 'loading', query: 'b', previous: null })
    expect(run({ type: 'failed', query: 'a', error: 'x' })).toEqual({ status: 'idle' })
  })

  it('re-running the same query reloads it', () => {
    const s = run({ type: 'started', query: 'a' }, { type: 'succeeded', query: 'a', data: ['x'] }, { type: 'started', query: 'a' })
    expect(pendingQuery(s)).toBe('a')
  })

  it('clearing returns to idle and drops a pending result', () => {
    const s = run({ type: 'started', query: 'a' }, { type: 'cleared' }, { type: 'succeeded', query: 'a', data: ['x'] })
    expect(s).toEqual({ status: 'idle' })
  })
})
