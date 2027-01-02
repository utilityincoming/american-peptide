// Accessibility guard: runs axe-core (WCAG 2.2 AA + best-practice rules) over
// one page of every template, in the light and the dark theme, and fails on
// any violation. Keeps the site at the zero-violation baseline reached in
// #349/#350 (all 377 sitemap pages clean).
//
//   node scripts/smoke-a11y.mjs            # against http://localhost:3000
//   A11Y_SMOKE_ORIGIN=http://localhost:3100 node scripts/smoke-a11y.mjs
//   node scripts/smoke-a11y.mjs /bpc-157   # just these paths
//   node scripts/smoke-a11y.mjs --crawl    # every page linked from /, not just PAGES
//
// --crawl follows same-origin links in the server HTML from the home page and
// checks every HTML page it reaches, plus up to three query-string variants
// per page (prefilled tools). It finds pages the sitemap leaves out (noindex
// betas, hubs) and takes a few minutes, so CI runs the PAGES list instead.
//
// Limit: axe reports text over a gradient or image background as "needs
// review", not as a violation, so those spots aren't covered here. The
// no-restricted-syntax rules in eslint.config.mjs catch the usual causes of
// faint text (low text-ink/accent opacity, fixed hex colours) at lint time.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'

const origin = process.env.A11Y_SMOKE_ORIGIN ?? 'http://localhost:3000'
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

// One page per template, plus the long-form landing pages that carry custom
// colours. Add a path here when a new kind of page ships.
const PAGES = [
  '/explore',
  '/', '/research', '/workspace', '/research-workspace', '/trials',
  // Each research-workspace tab, with data so the charts render.
  '/research-workspace?tool=compare&ids=bpc-157,tb-500,semaglutide',
  '/research-workspace?tool=pulse', '/research-workspace?tool=forge&seq=GEPPPGKPADDAGLV',
  '/research/citations', '/research/citations?compound=liraglutide',
  '/catalog', '/catalog?q=smaglutide', '/catalog/bpc-157', '/catalog/ghk-cu', '/catalog/semaglutide', '/catalog/enicepatide', '/catalog/igf-1',
  '/catalog/category/metabolic', '/catalog/compare?ids=bpc-157,tb-500',
  '/compare/bpc-157-vs-tb-500', '/compare/cagrisema-vs-semaglutide', '/compare/enicepatide-vs-tirzepatide', '/compounds', '/compounds/builder',
  '/glossary', '/glossary/dose-response', '/sources', '/sources/bpc-157',
  '/research-atlas/collections/gnrh', '/research-atlas/collections/vasopressin', '/research-atlas/collections/somatostatin',
  '/research-atlas/compare?ids=anserine,balenine', '/catalog/secretin-16129665', '/catalog/sincalide',
  '/research-atlas/collections/angiotensins', '/research-atlas/collections/gnrh-antagonists',
  '/catalog/angiotensin-1-7', '/catalog/abarelix', '/catalog/ganirelix',
  '/catalog/carbetocin', '/catalog/buserelin', '/catalog/leu-enkephalin', '/catalog/met-enkephalin', '/catalog/bradykinin', '/catalog/substance-p',
  '/catalog/angiotensin-ii', '/catalog/desmopressin', '/catalog/octreotide', '/catalog/histrelin',
  '/research-atlas/collections', '/research-atlas/collections/incretins', '/research-atlas/collections/amylin',
  '/research-atlas', '/research-atlas/compare', '/research-atlas/gallery', '/research-atlas/questions', '/research-atlas/timeline', '/research-areas', '/research-areas/bioregulators',
  '/research-atlas/structures', '/research-atlas/structures/browse',
  '/research-atlas/structures/timeline', '/research-atlas/workspace',
  '/research-atlas/network', '/research-atlas/network?trial=NCT01578239', '/research-atlas/network?trial=29801010',
  '/catalog/degarelix?from=%2Fresearch-atlas%2Fnetwork%3Ftrial%3DNCT02663908', '/research-atlas/compare?ids=octreotide,lanreotide&lane=a&lib-q=tide',
  '/research-atlas/timeline?compare=semaglutide,tirzepatide',
  '/vendors', '/vendors/paramount-peptides', '/us-peptides', '/status',
  '/tools', '/tools/design-lab', '/tools/reconstitution-calculator', '/tools/coa-decoder',
  '/tools/calculator-beta', '/tools/blend-calculator',
  '/tools/tracker', '/tools/lab',
  '/learn', '/learn/evidence-hierarchy', '/synthesis', '/methodology',
  '/bpc-157', '/glp-1', '/melanocortin', '/muscle-preservation', '/immune-peptides',
  '/about', '/about/contact', '/american-peptides', '/developers', '/press',
]
const args = process.argv.slice(2)
const pages = args.includes('--crawl') ? await crawl() : args.length ? args : PAGES

async function crawl() {
  const skip = /^\/(api|_next|admin)\b|\.[a-z0-9]+$|opengraph-image|twitter-image/i
  const seen = new Set(['/'])
  const html = []
  const variants = new Map()
  let queue = ['/']
  while (queue.length) {
    const next = []
    await Promise.all(queue.map(async (path) => {
      // manual: /go/ affiliate links redirect off-site; only this site's pages count.
      const res = await fetch(origin + path, { redirect: 'manual' }).catch(() => null)
      if (!res?.ok || !(res.headers.get('content-type') ?? '').includes('text/html')) return
      html.push(path)
      for (const [, href] of (await res.text()).matchAll(/href="([^"#]+)/g)) {
        let url
        try { url = new URL(href.replace(/&amp;/g, '&'), origin + path) } catch { continue }
        if (url.origin !== origin || skip.test(url.pathname)) continue
        const key = url.pathname + url.search
        if (seen.has(key)) continue
        if (url.search) {
          const n = variants.get(url.pathname) ?? 0
          if (n >= 3) continue
          variants.set(url.pathname, n + 1)
        }
        seen.add(key)
        next.push(key)
      }
    }))
    queue = next
  }
  console.log(`Crawl reached ${html.length} HTML pages from ${origin}/`)
  return html.sort()
}
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const failures = []
let checked = 0
try {
  for (const colorScheme of ['light', 'dark']) {
    // bypassCSP: axe-core is injected as an inline script, which the nonce CSP
    // on src/lib/csp.ts NONCE_PATHS rightly refuses. The page's own scripts are
    // checked against the real policy by smoke-csp.mjs.
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme, bypassCSP: true })
    const queue = [...pages]
    const worker = async () => {
      const page = await context.newPage()
      while (queue.length) {
        const path = queue.shift()
        if (path === '/research-atlas/workspace') {
          // Exercise real saved records and the annotation editor in the
          // disposable browser context. No Agent request is needed.
          await page.goto(origin + '/research-atlas/structures/browse')
          const card = page.getByRole('article', { name: /7KI0/ })
          await card.getByRole('button', { name: 'Save 7KI0' }).click()
          await card.getByRole('link', { name: /Saved · Workspace/ }).waitFor()
        }
        const response = await page.goto(origin + path, { waitUntil: 'load' })
        if (!response?.ok()) {
          failures.push({ colorScheme, path, id: 'http-status', help: `HTTP ${response?.status()}`, nodes: [] })
          continue
        }
        if (path === '/research-atlas/workspace') {
          await page.getByRole('button', { name: /Edit collection/ }).first().click()
        }
        if (path === '/research-atlas/structures/browse') {
          await page.getByRole('article', { name: /7KI0/ }).scrollIntoViewIfNeeded()
        }
        // Let client islands hydrate and late data (trials, catalog) settle.
        await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
        await page.addScriptTag({ content: axeSource })
        const violations = await page.evaluate(async (tags) => {
          const result = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } })
          return result.violations.map((v) => ({
            id: v.id,
            help: v.help,
            nodes: v.nodes.slice(0, 3).map((n) => ({
              target: n.target.join(' '),
              summary: (n.failureSummary ?? '').split('\n').slice(1, 2).join(' ').trim(),
            })),
            count: v.nodes.length,
          }))
        }, TAGS)
        for (const v of violations) failures.push({ colorScheme, path, ...v })
        checked++
      }
      await page.close()
    }
    await Promise.all(Array.from({ length: 4 }, worker))
    await context.close()
  }
} finally {
  await browser.close()
}

if (failures.length) {
  for (const f of failures) {
    console.error(`✗ [${f.colorScheme}] ${f.path} — ${f.id}${f.count ? ` ×${f.count}` : ''}: ${f.help}`)
    for (const n of f.nodes) console.error(`    ${n.target}\n      ${n.summary}`)
  }
  console.error(`\n${failures.length} accessibility violation group(s). Fix them, or see https://dequeuniversity.com/rules/axe/ for each rule id.`)
  process.exit(1)
}
console.log(`Accessibility smoke passed: ${checked} page loads (${pages.length} pages × light/dark), 0 axe violations`)
