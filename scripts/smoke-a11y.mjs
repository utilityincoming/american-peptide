// Accessibility guard: runs axe-core (WCAG 2.2 AA + best-practice rules) over
// one page of every template, in the light and the dark theme, and fails on
// any violation. Keeps the site at the zero-violation baseline reached in
// #349/#350 (all 377 sitemap pages clean).
//
//   node scripts/smoke-a11y.mjs            # against http://localhost:3000
//   A11Y_SMOKE_ORIGIN=http://localhost:3100 node scripts/smoke-a11y.mjs
//   node scripts/smoke-a11y.mjs /bpc-157   # just these paths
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
  '/', '/research', '/research/pass', '/workspace', '/research-workspace', '/trials',
  // Each research-workspace tab, with data so the charts render.
  '/research-workspace?tool=compare&ids=bpc-157,tb-500,semaglutide',
  '/research-workspace?tool=pulse', '/research-workspace?tool=forge&seq=GEPPPGKPADDAGLV',
  '/catalog', '/catalog/bpc-157', '/catalog/semaglutide', '/catalog/igf-1',
  '/catalog/category/metabolic', '/catalog/compare?ids=bpc-157,tb-500',
  '/compare/bpc-157-vs-tb-500', '/compounds', '/compounds/builder',
  '/glossary', '/glossary/dose-response', '/sources', '/sources/thymosin-alpha-1',
  '/research-areas', '/research-areas/bioregulators',
  '/vendors', '/vendors/paramount-peptides', '/us-peptides',
  '/tools', '/tools/design-lab', '/tools/reconstitution-calculator', '/tools/coa-decoder',
  '/tools/calculator-beta', '/tools/blend-calculator',
  '/tools/tracker', '/tools/lab',
  '/learn', '/learn/evidence-hierarchy', '/synthesis', '/methodology',
  '/bpc-157', '/glp-1', '/melanocortin', '/muscle-preservation', '/immune-peptides',
  '/about', '/about/contact', '/developers', '/press',
]
const pages = process.argv.slice(2).length ? process.argv.slice(2) : PAGES
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const failures = []
let checked = 0
try {
  for (const colorScheme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme })
    const queue = [...pages]
    const worker = async () => {
      const page = await context.newPage()
      while (queue.length) {
        const path = queue.shift()
        const response = await page.goto(origin + path, { waitUntil: 'load' })
        if (!response?.ok()) {
          failures.push({ colorScheme, path, id: 'http-status', help: `HTTP ${response?.status()}`, nodes: [] })
          continue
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
