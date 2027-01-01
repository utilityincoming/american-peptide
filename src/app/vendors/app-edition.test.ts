import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

// Test files share loaded modules (isolate: false), so load the page afresh as
// the Android build, then drop that copy before another file can pick it up.
beforeEach(() => {
  vi.resetModules()
  vi.doMock('@/lib/platform', async (load) => ({ ...(await load<typeof import('@/lib/platform')>()), IS_APP_BUILD: true }))
})
afterEach(() => {
  vi.doUnmock('@/lib/platform')
  vi.resetModules()
})

it('shows the Android edition the sentence the production check looks for', async () => {
  const { default: VendorsPage } = await import('./page')
  const html = renderToStaticMarkup(VendorsPage())
  const script = readFileSync('scripts/smoke-production-integrity.mjs', 'utf8')
  const expected = script.match(/assert\.match\(app\.text, \/(.+)\/\)/)?.[1]
  expect(expected).toBeTruthy()
  expect(html).toMatch(new RegExp(expected!))
  expect(html).not.toMatch(/href="\/(?:vendors|go)\//)
})
