// Bundle guard: keeps the peptide catalog off the client critical path and
// holds every page's first-load JavaScript under a budget.
//
//   node scripts/smoke-bundle.mjs             # every page linked from /, against http://localhost:3000
//   BUNDLE_SMOKE_ORIGIN=http://localhost:3100 node scripts/smoke-bundle.mjs
//   node scripts/smoke-bundle.mjs /research /tools/lab   # just these paths
//
// It follows same-origin links in the server HTML from the home page (no
// browser, so the whole site takes well under a minute) and, for each HTML page,
// collects the script chunks the HTML references: what a browser must load
// before the page is interactive, not lazy chunks or link prefetches. Scripts
// marked noModule (legacy polyfills) are left out, since module-capable
// browsers never fetch them. Then it checks two things:
//
// 1. No chunk carries the full catalog. Client pages get slim records from
//    their server page (see src/lib/catalog-card.ts, peptide-ref.ts,
//    coa-core.ts). One stray import of @/lib/peptides from a 'use client'
//    module puts ~150 KB gzipped back on the page; the markers below are text
//    that exists only in the full monographs and synthesis profiles.
// 2. The chunks' gzipped total stays under the page's budget: its entry in
//    BUDGETS, else DEFAULT_BUDGET, so a new page is covered the day it ships.
//    Budgets sit a little above the size at the time they were set; raise one
//    on purpose, with the reason in the commit, rather than to get a red build
//    green.
import { gzipSync } from 'node:zlib'

const origin = process.env.BUNDLE_SMOKE_ORIGIN ?? 'http://localhost:3000'
const args = process.argv.slice(2)

const CATALOG_MARKERS = [
  // BPC-157's monograph description (src/lib/peptides.ts).
  'derived from a protective protein found in human gastric juice',
  // A synthesis profile note (src/lib/synthesis-profiles.ts).
  'coupling efficiency and deletion-sequence removal set the purity',
]

// Gzipped KB of HTML-referenced module chunks. React, Next's runtime and the
// site layout come to ~150 KB on every page; DEFAULT_BUDGET leaves a page ~20 KB
// of its own. Pages that need more are listed with their own budget. A key is a
// path or a route pattern, a [segment] matching any one path segment; an exact
// path wins.
const DEFAULT_BUDGET = 170
const BUDGETS = {
  '/': 170,
  '/catalog': 180,
  '/catalog/[slug]': 185,
  '/research': 175,
  '/research-workspace': 165,
  // Atlas 3.9: sticky jump-to navigation with scroll-spy, URL-held library filters and
  // return links to monographs put the comparison ~2 KB over the default (172 KB).
  '/research-atlas/compare': 175,
  '/melanocortin': 170,
  '/tools/design-lab': 175,
  '/tools/coa-decoder': 195,
  '/tools/calculator-beta': 195,
  '/tools/blend-calculator': 180,
  '/tools/reconstitution-calculator': 185,
  '/tools/tracker': 170,
  '/tools/lab': 185,
}

const matches = (key, path) => {
  const k = key.split('/')
  const p = path.split('/')
  return k.length === p.length && k.every((seg, i) => seg === p[i] || /^\[.+\]$/.test(seg))
}

/** The BUDGETS key that covers a path, exact entries first; null for the default. */
function budgetKey(path) {
  if (path in BUDGETS) return path
  return Object.keys(BUDGETS).find((key) => matches(key, path)) ?? null
}

async function crawl() {
  const skip = /^\/(api|_next|admin|go)\b|\.[a-z0-9]+$|opengraph-image|twitter-image/i
  const seen = new Set(['/'])
  const pages = new Map()
  let queue = ['/']
  while (queue.length) {
    const next = []
    await Promise.all(queue.map(async (path) => {
      const res = await fetch(origin + path, { redirect: 'manual' }).catch(() => null)
      if (!res?.ok || !(res.headers.get('content-type') ?? '').includes('text/html')) return
      const html = await res.text()
      pages.set(path, html)
      for (const [, href] of html.matchAll(/href="([^"#?]+)/g)) {
        let url
        try { url = new URL(href, origin + path) } catch { continue }
        // Query strings prefill a page; they don't change its bundle.
        if (url.origin !== origin || skip.test(url.pathname) || seen.has(url.pathname)) continue
        seen.add(url.pathname)
        next.push(url.pathname)
      }
    }))
    queue = next
  }
  return pages
}

async function fetchPages(paths) {
  const pages = new Map()
  for (const path of paths) {
    const res = await fetch(origin + path)
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
    pages.set(path, await res.text())
  }
  return pages
}

/** Module chunks the HTML references, legacy noModule scripts left out. */
function firstLoadChunks(html) {
  const legacy = new Set()
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    const src = /\bsrc="([^"]+)"/.exec(tag)?.[1]
    if (src && /\bnomodule\b/i.test(tag)) legacy.add(src)
  }
  const srcs = new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"'\s)\\]+\.js/g)].map((m) => m[0]))
  return [...srcs].filter((src) => !legacy.has(src))
}

const chunkCache = new Map()
function chunk(src) {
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

const pages = args.length ? await fetchPages(args) : await crawl()
// A crawl that misses a budgeted page means a broken link or route, not a pass.
const missing = args.length ? [] : Object.keys(BUDGETS).filter((key) => ![...pages.keys()].some((p) => matches(key, p)))

const failures = missing.map((p) => `${p}: has a budget but the crawl from / never reached it.`)
const results = []
for (const [path, html] of [...pages].sort(([a], [b]) => a.localeCompare(b))) {
  const key = budgetKey(path)
  const budgetKb = key ? BUDGETS[key] : DEFAULT_BUDGET
  let total = 0
  for (const src of firstLoadChunks(html)) {
    const { text, gzip } = await chunk(src)
    total += gzip
    const marker = CATALOG_MARKERS.find((m) => text.includes(m))
    if (marker) failures.push(`${path}: ${src} (${Math.round(gzip / 1024)} KB) carries the full peptide catalog ("${marker.slice(0, 40)}…"). A 'use client' module imports @/lib/peptides; pass slim records from the server page instead.`)
  }
  const kb = Math.round(total / 1024)
  results.push({ path, key, kb, budgetKb })
}

// Over-budget pages, one line per budget so a route's 150 pages read as one failure.
const over = Map.groupBy(results.filter((r) => r.kb > r.budgetKb), (r) => r.key ?? r.path)
for (const [, rs] of over) {
  const worst = rs.reduce((a, b) => (b.kb > a.kb ? b : a))
  const where = rs.length > 1 ? `${worst.key} (${rs.length} pages, e.g. ${worst.path})` : worst.path
  failures.push(`${where}: ${worst.kb} KB of first-load JS is over its ${worst.budgetKb} KB budget${worst.key ? '' : ' (the default; give it an entry in BUDGETS only if the weight is deliberate)'}.`)
}

// Each budget's heaviest page, then the heaviest of the rest, so the log shows the headroom.
const listed = [...Map.groupBy(results.filter((r) => r.key), (r) => r.key).values()]
  .map((rs) => rs.reduce((a, b) => (b.kb > a.kb ? b : a)))
  .sort((a, b) => a.key.localeCompare(b.key))
const others = results.filter((r) => !r.key).sort((a, b) => b.kb - a.kb)
const row = (r) => `${(r.key && r.key !== r.path ? `${r.key} (${r.path})` : r.path).padEnd(48)} ${String(r.kb).padStart(4)} KB / ${r.budgetKb} KB`
console.log(listed.map(row).join('\n'))
if (others.length) console.log(`\nHeaviest of the other ${others.length} pages (default ${DEFAULT_BUDGET} KB):\n` + others.slice(0, 8).map(row).join('\n'))
if (failures.length) {
  console.error('\n' + failures.map((f) => `✗ ${f}`).join('\n'))
  process.exit(1)
}
console.log(`\nBundle smoke passed: ${results.length} pages, no catalog in first-load JS, all within budget.`)
