import { afterEach, expect, it, vi } from 'vitest'
import { track } from '@vercel/analytics'
import { trackWhenReady } from './discovery-events'

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))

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
