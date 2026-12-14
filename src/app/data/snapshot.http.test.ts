import { readFile } from 'node:fs/promises'
import { expect, it } from 'vitest'
import { releases } from './releases'
import example from '../developers/catalog.generated.json'

const origin = process.env.PARITY_BASE_URL
async function get(path: string) {
  const response = await fetch(new URL(path, origin))
  expect(response.status, path).toBe(200)
  return response
}

it.skipIf(!origin)('serves the rendered example and matching live records', async () => {
  const html = await (await get('/developers')).text()
  const body = html.match(/<pre id="catalog-example"[^>]*>([^]*?)<\/pre>/)?.[1]
  const decoded = body!.replaceAll('&quot;', '"').replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
  const rendered = JSON.parse(decoded)
  expect(rendered).toStrictEqual(example)
  const live = await (await get('/api/catalog?area=weight-loss&fda=true')).json()
  // Each HTTP request has its own timestamp. The in-process test also checks
  // this field exactly with the server clock set to the capture instant.
  expect(new Date(live.generated).toISOString()).toBe(live.generated)
  expect(live).toStrictEqual({ ...rendered, generated: live.generated })
})

it.skipIf(!origin)('serves every archived release and its original downloads', async () => {
  const index = await (await get('/data')).text()
  expect(index).toContain('"@type":"Dataset"')
  expect(await (await get('/data/attribution')).text()).toContain('@misc{')
  for (const { version, count } of releases) {
    const path = '/data/' + version
    expect(index).toContain('href="' + path + '"')
    const page = await (await get(path)).text()
    for (const ext of ['json', 'csv', 'ndjson']) {
      const file = path + '/catalog.' + ext
      expect(page).toContain('href="' + file + '"')
      const content = await (await get(file)).text()
      expect(content).toBe(await readFile('public' + file, 'utf8'))
      if (ext === 'json') expect(JSON.parse(content)).toHaveLength(count)
    }
  }
}, 30000)
