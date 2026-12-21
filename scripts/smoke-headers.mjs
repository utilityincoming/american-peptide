// Security header smoke test, run against a built server (CI: after `npm start`).
//
//   node scripts/smoke-headers.mjs                       # http://localhost:3000
//   HEADERS_SMOKE_ORIGIN=https://americanpeptide.com node scripts/smoke-headers.mjs
//   HEADERS_SMOKE_BYPASS=<secret> HEADERS_SMOKE_ORIGIN=https://<preview>.vercel.app …
//     (a Vercel Protection Bypass for Automation secret, for protected previews)
//   SMOKE_EDGE_HEADER="<name>: <value>" …  (lets the request past Cloudflare; see smoke-edge.mjs)
//
// The header set is declared once, in next.config.ts headers() on '/(.*)'.
// This checks it actually reaches every KIND of response: static and SSG pages,
// dynamic pages, API routes (JSON, errors, SSE), the service worker and
// manifest, markdown twins, text surfaces, build assets, redirects (config,
// middleware and route handler) and the 404 page. A response kind that skips
// next.config headers is exactly how a header set silently goes missing.

import { readFileSync } from 'node:fs'
import { edgeChallengeMessage, edgeHeaders, isEdgeChallenge } from './smoke-edge.mjs'

const origin = (process.env.HEADERS_SMOKE_ORIGIN ?? 'http://localhost:3000').replace(/\/$/, '')
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(origin)
const bypass = process.env.HEADERS_SMOKE_BYPASS
const baseHeaders = { ...edgeHeaders(), ...(bypass ? { 'x-vercel-protection-bypass': bypass } : {}) }

// A Cloudflare challenge in front of the site would make every check below
// report the challenge page's headers. Probe once and stop with one clear error.
{
  const probe = await fetch(origin + '/', { redirect: 'manual', headers: baseHeaders })
  await probe.body?.cancel()
  if (isEdgeChallenge(probe.status, (n) => probe.headers.get(n))) {
    console.error(edgeChallengeMessage(origin + '/'))
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=Blocked by Cloudflare challenge::${origin} answered with a Cloudflare challenge; no headers were checked.`)
    process.exit(1)
  }
}

// `next start` answers next.config redirects() before headers() applies, so a
// local server sends them bare; Vercel applies the header set to them (checked
// post-deploy by .github/workflows/headers-post-deploy.yml). Skipped locally.
const VERCEL_ONLY = new Set(['config redirect'])

// [label, path, init?]: one per response kind.
const TARGETS = [
  ['static page', '/'],
  ['SSG monograph', '/catalog/bpc-157'],
  ['dynamic page', '/catalog/compare'],
  ['client tool page', '/tools/reconstitution-calculator'],
  ['research agent page', '/research'],
  ['API JSON', '/api/v2/catalog'],
  ['API route (agent)', '/api/chat'],
  ['API error (cross-origin POST)', '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}' }],
  ['service worker', '/sw.js'],
  ['web manifest', '/manifest.json'],
  ['markdown twin', '/catalog/bpc-157.md'],
  ['llms.txt', '/llms.txt'],
  ['robots.txt', '/robots.txt'],
  ['sitemap', '/sitemap.xml'],
  ['/go redirect', '/go/no-such-partner'], // unknown id: redirects without recording a referral click
  ['config redirect', '/coa-decoder'],
  ['404 page', '/no-such-page-for-header-smoke'],
]

// Each rule: header name, predicate, and what it requires.
const RULES = [
  ['content-security-policy', (v) => /frame-ancestors 'none'/.test(v), "frame-ancestors 'none'"],
  ['content-security-policy', (v) => /object-src 'none'/.test(v) && /base-uri 'self'/.test(v), "object-src 'none' and base-uri 'self'"],
  ['content-security-policy', (v) => !/script-src[^;]*'unsafe-eval'/.test(v), "no 'unsafe-eval' in script-src"],
  ['strict-transport-security', (v) => Number(/max-age=(\d+)/.exec(v)?.[1]) >= 63072000 && /includeSubDomains/i.test(v) && /preload/i.test(v), 'max-age ≥ 2 years, includeSubDomains, preload'],
  ['x-content-type-options', (v) => v.toLowerCase() === 'nosniff', 'nosniff'],
  ['x-frame-options', (v) => v.toUpperCase() === 'DENY', 'DENY'],
  ['referrer-policy', (v) => v === 'strict-origin-when-cross-origin', 'strict-origin-when-cross-origin'],
  ['permissions-policy', (v) => ['camera=()', 'microphone=()', 'geolocation=()'].every((d) => v.includes(d)), 'camera, microphone and geolocation denied'],
]

async function fetchTarget(path, init = {}) {
  const res = await fetch(origin + path, { redirect: 'manual', ...init, headers: { ...baseHeaders, ...init.headers } })
  await res.body?.cancel()
  return res
}

const failures = []
let assetChecked = false
for (const [label, path, init] of TARGETS) {
  if (local && VERCEL_ONLY.has(label)) {
    console.log(`- skip ${label.padEnd(30)}${path} (checked on Vercel)`)
    continue
  }
  let res
  try {
    res = await fetchTarget(path, init)
  } catch (e) {
    failures.push(`${label} (${path}): request failed: ${e.message}`)
    continue
  }
  const missing = RULES.filter(([name, ok]) => {
    const v = res.headers.get(name)
    return v === null || !ok(v)
  }).map(([name, , want]) => `${name} (${want}; got ${JSON.stringify(res.headers.get(name))})`)
  console.log(`${missing.length ? '✗' : '✓'} ${String(res.status).padEnd(4)}${label.padEnd(30)}${path}`)
  for (const m of missing) failures.push(`${label} (${path}, HTTP ${res.status}): ${m}`)
}

// One build asset, found from the home page's HTML.
const home = await (await fetch(origin + '/', { headers: baseHeaders })).text()
const asset = /\/_next\/static\/[^"'\s)\\]+\.js/.exec(home)?.[0]
if (asset) {
  const res = await fetchTarget(asset)
  const v = res.headers.get('x-content-type-options')
  console.log(`${v === 'nosniff' ? '✓' : '✗'} ${String(res.status).padEnd(4)}${'build asset'.padEnd(30)}${asset}`)
  if (v !== 'nosniff') failures.push(`build asset (${asset}): x-content-type-options is ${JSON.stringify(v)}`)
  assetChecked = true
}
if (!assetChecked) failures.push('no /_next/static asset found in the home page HTML')

// Nonce CSP (src/lib/csp.ts): the pages in NONCE_PATHS get a per-request
// policy whose script-src has a nonce and no 'unsafe-inline'; every other page
// keeps the static policy. Paths are read from the module so they cannot drift.
const cspModule = readFileSync(new URL('../src/lib/csp.ts', import.meta.url), 'utf8')
const NONCE_PATHS = [...(/NONCE_PATHS = \[([^\]]+)\]/.exec(cspModule)?.[1] ?? '').matchAll(/'([^']+)'/g)]
  .map((m) => m[1])
  // Only plain same-origin page paths are requested, whatever the module holds.
  .filter((p) => /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(p))
if (!NONCE_PATHS.length) failures.push('could not read NONCE_PATHS from src/lib/csp.ts')
const scriptSrc = (res) => /script-src ([^;]*)/.exec(res.headers.get('content-security-policy') ?? '')?.[1] ?? ''
for (const path of NONCE_PATHS) {
  const get = () => fetch(origin + path, { redirect: 'manual', headers: baseHeaders })
  const [a, b] = [await get(), await get()]
  await b.body?.cancel()
  const [na, nb] = [a, b].map((r) => /'nonce-([^']+)'/.exec(scriptSrc(r))?.[1])
  const problems = []
  if (!na || !nb) problems.push('no nonce in script-src')
  else if (na === nb) problems.push('nonce repeats across requests')
  if (/'unsafe-inline'/.test(scriptSrc(a))) problems.push("script-src allows 'unsafe-inline'")
  const html = await a.text()
  if (na && !html.includes(`nonce="${na}"`)) problems.push('page scripts do not carry the response nonce')
  console.log(`${problems.length ? '✗' : '✓'} ${String(a.status).padEnd(4)}${'nonce CSP page'.padEnd(30)}${path}`)
  for (const p of problems) failures.push(`nonce CSP (${path}): ${p}`)
}
const homeCsp = scriptSrc(await fetchTarget('/'))
if (/'nonce-/.test(homeCsp)) failures.push("static page (/) unexpectedly carries a nonce CSP")

if (failures.length) {
  console.error('\n' + failures.map((f) => `✗ ${f}`).join('\n'))
  process.exit(1)
}
console.log(`\nHeader smoke passed on ${origin}: every response kind checked carries the security header set.`)
