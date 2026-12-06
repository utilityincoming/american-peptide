import { describe, it, expect } from 'vitest'
import {
  PULSE_MAX_LOADED,
  canLoadMore,
  initialPulse,
  isLoadingPage,
  mergePage,
  pageError,
  pendingPulseQuery,
  pulseData,
  pulseReducer,
  type PulseData,
  type PulseEvent,
  type PulseState,
} from './pulse-flow'
import type { TrialRecord } from './research-workspace/types'

const trial = (id: string): TrialRecord => ({
  nctId: id,
  title: id,
  status: 'RECRUITING',
  phases: ['Phase 2'],
  sponsor: null,
  enrollment: null,
  conditions: [],
  lastUpdate: null,
  startDate: null,
})

const data = (over: Partial<PulseData> = {}): PulseData => ({
  trials: [trial('A'), trial('B')],
  total: 100,
  nextToken: 't1',
  asOf: '2026-12-06T00:00:00.000Z',
  staleNote: null,
  deltas: [],
  ...over,
})

const run = (start: PulseState, ...events: PulseEvent[]) => events.reduce(pulseReducer, start)
const ready = (q = 'peptide', d = data()) => run(initialPulse(q, null), { type: 'loaded', query: q, data: d })

describe('pulseReducer: first page', () => {
  it('starts loading when nothing is cached, and ready when it is', () => {
    expect(pendingPulseQuery(initialPulse('peptide', null))).toBe('peptide')
    const cached = initialPulse('peptide', data())
    expect(cached.status).toBe('ready')
    expect(pendingPulseQuery(cached)).toBeNull()
  })

  it('settles on loaded or failed for the current query only', () => {
    expect(pulseData(ready())).toEqual(data())
    expect(run(initialPulse('a', null), { type: 'failed', query: 'a', error: 'down' })).toEqual({
      status: 'error',
      query: 'a',
      error: 'down',
    })
    const s = run(initialPulse('a', null), { type: 'query_changed', query: 'b', cached: null }, { type: 'loaded', query: 'a', data: data() })
    expect(s).toEqual({ status: 'loading', query: 'b' })
  })

  it('a new query uses the cache when it has one', () => {
    const s = run(ready('a'), { type: 'query_changed', query: 'b', cached: data({ total: 7 }) })
    expect(pulseData(s)?.total).toBe(7)
  })
})

describe('pulseReducer: further pages', () => {
  it('loads and merges a page, deduping and keeping the larger total', () => {
    const s = run(
      ready(),
      { type: 'page_started' },
      { type: 'page_loaded', query: 'peptide', incoming: [trial('B'), trial('C')], nextToken: 't2', reportedTotal: 120 },
    )
    expect(pulseData(s)?.trials.map((t) => t.nctId)).toEqual(['A', 'B', 'C'])
    expect(pulseData(s)?.total).toBe(120)
    expect(pulseData(s)?.nextToken).toBe('t2')
    expect(isLoadingPage(s)).toBe(false)
  })

  it('shows a page failure without dropping loaded data, and can retry', () => {
    const failed = run(ready(), { type: 'page_started' }, { type: 'page_failed', query: 'peptide', error: 'timeout' })
    expect(pageError(failed)).toBe('timeout')
    expect(pulseData(failed)?.trials).toHaveLength(2)
    expect(canLoadMore(failed)).toBe(true)
    expect(isLoadingPage(run(failed, { type: 'page_started' }))).toBe(true)
  })

  it('ignores page_started when there is nothing more to load or a page is in flight', () => {
    const none = ready('peptide', data({ nextToken: null }))
    expect(run(none, { type: 'page_started' })).toBe(none)
    const busy = run(ready(), { type: 'page_started' })
    expect(canLoadMore(busy)).toBe(false)
    expect(run(busy, { type: 'page_started' })).toBe(busy)
  })

  it('ignores a page result for a query that has since changed', () => {
    const s = run(
      ready('a'),
      { type: 'page_started' },
      { type: 'query_changed', query: 'b', cached: data() },
      { type: 'page_loaded', query: 'a', incoming: [trial('Z')], nextToken: null, reportedTotal: null },
    )
    expect(pulseData(s)?.trials.map((t) => t.nctId)).toEqual(['A', 'B'])
  })
})

describe('mergePage', () => {
  it('caps at the maximum and stops offering more', () => {
    const many = Array.from({ length: PULSE_MAX_LOADED + 10 }, (_, i) => trial(`N${i}`))
    const merged = mergePage(data({ trials: [] }), many, 'more', 500)
    expect(merged.trials).toHaveLength(PULSE_MAX_LOADED)
    expect(merged.nextToken).toBeNull()
  })

  it('keeps the earlier total when the registry reports a smaller one', () => {
    expect(mergePage(data(), [], 'x', 50).total).toBe(100)
  })
})
