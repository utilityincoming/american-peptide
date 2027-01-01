import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'

vi.mock('@/lib/platform', async (load) => ({ ...(await load<typeof import('@/lib/platform')>()), IS_APP_BUILD: true }))

it('shows the Android edition the sentence the production check looks for', async () => {
  const { default: VendorsPage } = await import('./page')
  const html = renderToStaticMarkup(VendorsPage())
  const script = readFileSync('scripts/smoke-production-integrity.mjs', 'utf8')
  const expected = script.match(/assert\.match\(app\.text, \/(.+)\/\)/)?.[1]
  expect(expected).toBeTruthy()
  expect(html).toMatch(new RegExp(expected!))
  expect(html).not.toMatch(/href="\/(?:vendors|go)\//)
})
