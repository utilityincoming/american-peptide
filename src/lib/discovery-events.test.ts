import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))

// Tests share a module cache (isolate: false). Another file can load
// discovery-events with the real SDK first, so load both fresh here.
let track: typeof import('@vercel/analytics').track
let trackWhenReady: typeof import('./discovery-events').trackWhenReady
beforeEach(async () => {
  vi.resetModules()
  ;({ track } = await import('@vercel/analytics'))
  ;({ trackWhenReady } = await import('./discovery-events'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('sends a direct arrival once when analytics hydrates late', () => {
  vi.useFakeTimers()
  const browser = { location: { pathname: '/catalog' }, setTimeout }
  vi.stubGlobal('window', browser)
  trackWhenReady('legacy_arrival', { landing: 'catalog' })
  expect(track).not.toHaveBeenCalled()
  Object.assign(browser, { va: vi.fn() })
  vi.runAllTimers()
  expect(track).toHaveBeenCalledExactlyOnceWith('legacy_arrival', { landing: 'catalog' })
})

it('does not attribute an event to a different page', () => {
  vi.useFakeTimers()
  const browser = { location: { pathname: '/catalog' }, setTimeout }
  vi.stubGlobal('window', browser)
  trackWhenReady('profile_view')
  browser.location.pathname = '/'
  Object.assign(browser, { va: vi.fn() })
  vi.runAllTimers()
  expect(track).not.toHaveBeenCalled()
})
