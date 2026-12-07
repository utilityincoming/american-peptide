// Bundle guard: keeps the peptide catalog off the client critical path and
// holds each page's first-load JavaScript under a budget.
//
//   node scripts/smoke-bundle.mjs             # against http://localhost:3000
//   BUNDLE_SMOKE_ORIGIN=http://localhost:3100 node scripts/smoke-bundle.mjs
//
// For each page it fetches the server HTML, collects the script chunks the HTML
// references (what the browser must load before the page is interactive, not
// lazy chunks or link prefetches), and checks two things:
//
// 1. No chunk carries the full catalog. Client pages get slim records from
//    their server page (see src/lib/catalog-card.ts, peptide-ref.ts,
//    coa-core.ts). One stray import of @/lib/peptides from a 'use client'
//    module puts ~150 KB gzipped back on the page; the markers below are text
//    that exists only in the full monographs and synthesis profiles.
// 2. The chunks' gzipped total stays under the page's budget. Budgets sit a
//    little above the size at the time they were set; raise one on purpose,
//    with the reason in the commit, rather than to get a red build green.
import { gzipSync } from 'node:zlib'

const origin = process.env.BUNDLE_SMOKE_ORIGIN ?? 'http://localhost:3000'

const CATALOG_MARKERS = [
  // BPC-157's monograph description (src/lib/peptides.ts).
  'derived from a protective protein found in human gastric juice',
  // A synthesis profile note (src/lib/synthesis-profiles.ts).
  'coupling efficiency and deletion-sequence removal set the purity',
]

// Gzipped KB of HTML-referenced chunks.
const BUDGETS = {
  '/': 215,
  '/catalog': 220,
  '/catalog/bpc-157': 230,
  '/research': 260,
  '/research-workspace': 210,
  '/melanocortin': 210,
  '/glp-1': 205,
  '/tools/design-lab': 255,
  '/tools/coa-decoder': 240,
  '/tools/calculator-beta': 235,
  '/tools/blend-calculator': 220,
  '/tools/reconstitution-calculator': 225,
  '/tools/tracker': 210,
  '/tools/lab': 225,
}

const chunkCache = new Map()
async function chunk(src) {
  if (!chunkCache.has(src)) {
    chunkCache.set(src, (async () => {
      const res = await fetch(origin + src)
      if (!res.ok) throw new Error(`${src}: HTTP ${res.status}`)
      const text = await res.text()
      return { text, gzip: gzipSync(text).length }
    })())
  }
  return chunkCache.get(src)
}

const failures = []
const rows = []
for (const [path, budgetKb] of Object.entries(BUDGETS)) {
  const res = await fetch(origin + path)
  if (!res.ok) {
    failures.push(`${path}: HTTP ${res.status}`)
    continue
  }
  const html = await res.text()
  const srcs = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"'\s)]+\.js/g)].map((m) => m[0]))]
  let total = 0
  for (const src of srcs) {
    const { text, gzip } = await chunk(src)
    total += gzip
    const marker = CATALOG_MARKERS.find((m) => text.includes(m))
    if (marker) failures.push(`${path}: ${src} (${Math.round(gzip / 1024)} KB) carries the full peptide catalog ("${marker.slice(0, 40)}…"). A 'use client' module imports @/lib/peptides; pass slim records from the server page instead.`)
  }
  const kb = Math.round(total / 1024)
  rows.push(`${path.padEnd(34)} ${String(kb).padStart(4)} KB / ${budgetKb} KB`)
  if (kb > budgetKb) failures.push(`${path}: ${kb} KB of first-load JS is over its ${budgetKb} KB budget.`)
}

console.log(rows.join('\n'))
if (failures.length) {
  console.error('\n' + failures.map((f) => `✗ ${f}`).join('\n'))
  process.exit(1)
}
console.log(`\nBundle smoke passed: ${rows.length} pages, no catalog in first-load JS, all within budget.`)
