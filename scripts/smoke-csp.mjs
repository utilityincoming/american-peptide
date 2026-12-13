// CSP smoke in a real browser: load the nonce-CSP pages and a sample of static
// pages in Chromium and fail on any Content Security Policy violation or page
// error. Catches what header checks can't: an inline script added without the
// nonce or hash, or a new third-party origin missing from src/lib/csp.ts.
//
//   node scripts/smoke-csp.mjs              # http://localhost:3000
//   CSP_SMOKE_ORIGIN=https://… node scripts/smoke-csp.mjs
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const origin = (process.env.CSP_SMOKE_ORIGIN ?? 'http://localhost:3000').replace(/\/$/, '')
const cspModule = readFileSync(new URL('../src/lib/csp.ts', import.meta.url), 'utf8')
const NONCE_PATHS = [...(/NONCE_PATHS = \[([^\]]+)\]/.exec(cspModule)?.[1] ?? '').matchAll(/'([^']+)'/g)]
  .map((m) => m[1])
  // Only plain same-origin page paths are requested, whatever the module holds.
  .filter((p) => /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(p))
const STATIC_SAMPLE = ['/', '/catalog/bpc-157', '/catalog/tesamorelin', '/tools/reconstitution-calculator', '/glp-1']

if (!NONCE_PATHS.length) {
  console.error('could not read NONCE_PATHS from src/lib/csp.ts')
  process.exit(1)
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const failures = []
for (const path of [...NONCE_PATHS, ...STATIC_SAMPLE]) {
  const page = await browser.newPage()
  const problems = []
  await page.exposeFunction('__cspViolation', (v) => problems.push(`CSP ${v}`))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      window.__cspViolation(`${e.violatedDirective} blocked ${e.blockedURI || 'inline'} (${e.sourceFile || 'document'}:${e.lineNumber})`),
    )
  })
  page.on('pageerror', (e) => problems.push(`page error: ${e.message.slice(0, 160)}`))
  const res = await page.goto(origin + path, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1000)
  const nonce = NONCE_PATHS.includes(path)
  if (res?.status() !== 200) problems.push(`HTTP ${res?.status()}`)
  console.log(`${problems.length ? '✗' : '✓'} ${nonce ? 'nonce ' : 'static'} ${path}`)
  for (const p of problems) failures.push(`${path}: ${p}`)
  await page.close()
}
await browser.close()

if (failures.length) {
  console.error('\n' + [...new Set(failures)].map((f) => `✗ ${f}`).join('\n'))
  process.exit(1)
}
console.log(`\nCSP smoke passed on ${origin}: no violations on ${NONCE_PATHS.length} nonce pages and ${STATIC_SAMPLE.length} static pages.`)
