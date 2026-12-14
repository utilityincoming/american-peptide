import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import { NextRequest } from 'next/server.js'

const [version, change] = process.argv.slice(2)
// Use the same TypeScript loader as the test suite. No external service or
// running dev server is needed to produce a release from this checkout.
const server = await createServer({
  configFile: false,
  resolve: { alias: { '@': resolve('src') } },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
})
const { GET } = await server.ssrLoadModule('/src/app/api/catalog/route.ts')
const { openApiSpec } = await server.ssrLoadModule('/src/lib/openapi.ts')
await server.close()

async function get(path) {
  const response = await GET(new NextRequest('https://americanpeptide.com' + path))
  assert.equal(response.status, 200, path)
  return response.json()
}
const json = value => JSON.stringify(value, null, 2) + '\n'
const example = await get('/api/catalog?area=weight-loss&fda=true')
assert.equal(example.count, example.peptides.length)
await writeFile('src/app/developers/catalog.generated.json', json(example))

if (version) {
  assert.match(version, /^\d{4}\.\d{2}\.\d{2}$/)
  const date = version.replaceAll('.', '-')
  assert.equal(new Date(date).toISOString().slice(0, 10), date)
  assert.ok(change, 'Supply a changelog entry')
  const { count, peptides } = await get('/api/catalog')
  const { properties } = openApiSpec().components.schemas.Peptide
  assert.equal(count, peptides.length)
  const fields = Object.keys(properties)
  for (const row of peptides) assert.deepEqual(Object.keys(row).sort(), fields.toSorted())

  const cell = value => '"' + (typeof value === 'string' ? value : JSON.stringify(value)).replaceAll('"', '""') + '"'
  const csv = [fields.join(','), ...peptides.map(row => fields.map(key => cell(row[key])).join(','))]
  const dir = 'public/data/' + version
  await mkdir('public/data', { recursive: true })
  await mkdir(dir) // Never overwrite a published release.
  await writeFile(dir + '/catalog.csv', csv.join('\r\n') + '\r\n')
  await writeFile(dir + '/catalog.ndjson', peptides.map(row => JSON.stringify(row)).join('\n') + '\n')
  await writeFile(dir + '/catalog.json', json(peptides))
  await writeFile('src/app/data/' + version + '.json', json({ version, change, count, properties }))
  await writeFile('CITATION.cff', `cff-version: 1.2.0
message: "Please cite the dated AmericanPeptide.com catalog snapshot used in your work."
type: dataset
title: AmericanPeptide.com Peptide Catalog
authors:
  - name: AmericanPeptide.com
version: "${version}"
date-released: "${date}"
license: CC-BY-4.0
url: https://americanpeptide.com/data
repository-artifact: https://americanpeptide.com/data/${version}
`)
}
