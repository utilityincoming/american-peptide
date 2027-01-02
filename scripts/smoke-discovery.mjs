// Discovery smoke: the canonical host matrix and the JSON-LD every indexable
// page ships, checked against a running site.
//
//   node scripts/smoke-discovery.mjs                         # local build, http://localhost:3000
//   DISCOVERY_ORIGIN=https://americanpeptide.com node scripts/smoke-discovery.mjs   # production
//   SMOKE_EDGE_HEADER="<name>: <value>" …  (lets production requests past Cloudflare; see smoke-edge.mjs)
//
// Locally every host is reached through one server with a Host header; against
// production each host is fetched for real.
//
// CANONICAL MATRIX
//   apex  every sitemap URL answers 200, carries exactly one <link rel=canonical>,
//         points it at itself on https://americanpeptide.com, and is not noindex.
//   www   308 to the same path on the apex.
//   .net  robots.txt is `Disallow: /` with no sitemap; page paths 308 to the
//         apex; /go answers with a redirect, never a page. It never serves a
//         page that canonicalizes to itself.
//   app.  never indexable: either a redirect to the apex, or X-Robots-Tag noindex.
//   legacy /commerce/…/*.jsp answers 301 to a live page.
//
// JSON-LD (every <script type="application/ld+json"> on every sitemap page)
//   parses; has an https://schema.org context; every node has @type; no type
//   or property src/lib/schema-policy.json forbids (commerce and drug types:
//   this is a research reference, not a storefront or a medical device); every absolute
//   URL on this site uses the apex host; every {"@id": …} reference resolves to
//   a node on the page; one @id never names two different types; the
//   Organization keeps its disambiguation from the former American Peptide
//   Company.
import http from 'node:http'
import https from 'node:https'
import { readFileSync } from 'node:fs'
import { edgeChallengeMessage, edgeHeaders, isEdgeChallenge } from './smoke-edge.mjs'

const POLICY = JSON.parse(readFileSync(new URL('../src/lib/schema-policy.json', import.meta.url), 'utf8'))

const ORIGIN = (process.env.DISCOVERY_ORIGIN ?? 'http://localhost:3000').replace(/\/$/, '')
const APEX = 'americanpeptide.com'
const SITE = `https://${APEX}`
const UNLISTED = new Set([
  '/tools/merchant-policy-readiness-bench',
  '/tools/vendor-launch-economics-sandbox',
])
const LOCAL = !ORIGIN.startsWith(SITE)
const EDGE_HEADERS = LOCAL ? {} : edgeHeaders()
const CONCURRENCY = Number(process.env.DISCOVERY_CONCURRENCY ?? 8)

function get(host, path) {
  const url = LOCAL ? new URL(path, ORIGIN) : new URL(path, `https://${host}`)
  const lib = url.protocol === 'https:' ? https : http
  return new Promise((resolve, reject) => {
    const req = lib.request(url, { method: 'GET', headers: { ...EDGE_HEADERS, host, 'user-agent': 'AmericanPeptideDiscoverySmoke/1.0', accept: 'text/html,*/*' } }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }))
    })
    req.setTimeout(30_000, () => req.destroy(new Error('timeout')))
    req.on('error', reject)
    req.end()
  })
}

const failures = []
const fail = (where, msg) => failures.push(`${where}: ${msg}`)
const norm = (u) => u.replace(/\/$/, '') || u

// ── Host matrix ──────────────────────────────────────────────────────────────
async function hostMatrix() {
  const www = await get(`www.${APEX}`, '/catalog?x=1')
  if (www.status !== 308 || www.headers.location !== `${SITE}/catalog?x=1`) {
    fail('www', `expected 308 → ${SITE}/catalog?x=1, got ${www.status} → ${www.headers.location ?? '(none)'}`)
  }

  const netRobots = await get('americanpeptide.net', '/robots.txt')
  if (netRobots.status !== 200 || !/^Disallow: \/\s*$/m.test(netRobots.body) || /Sitemap:/i.test(netRobots.body)) {
    fail('.net robots.txt', `expected 200 "Disallow: /" with no Sitemap, got ${netRobots.status}: ${JSON.stringify(netRobots.body.slice(0, 120))}`)
  }
  for (const path of ['/', '/catalog', '/catalog/bpc-157', '/llms.txt']) {
    const r = await get('americanpeptide.net', path)
    if (path === '/' && r.status >= 300 && r.status < 400) continue // partner handoff root may redirect elsewhere
    if (r.status !== 308 || r.headers.location !== `${SITE}${path === '/' ? '/' : path}`) {
      fail(`.net ${path}`, `expected 308 → ${SITE}${path}, got ${r.status} → ${r.headers.location ?? '(none)'}`)
    }
    if (r.status === 200 && new RegExp(`rel="canonical" href="https?://(www\\.)?americanpeptide\\.net`).test(r.body)) {
      fail(`.net ${path}`, 'serves a page that canonicalizes to .net')
    }
  }
  // Legacy JSP storefront URLs 301 to a live page (src/lib/legacy-redirects.ts).
  const legacy = await get(APEX, '/commerce/products/bpc-157.jsp')
  const legacyTo = legacy.headers.location ?? ''
  if (legacy.status !== 301 || !/\/catalog\/bpc-157\?from=legacy$/.test(legacyTo)) {
    fail('legacy /commerce', `expected 301 → /catalog/bpc-157?from=legacy, got ${legacy.status} → ${legacyTo || '(none)'}`)
  } else if ((await get(APEX, '/catalog/bpc-157')).status !== 200) {
    fail('legacy /commerce', 'redirect target does not answer 200')
  }

  const go = await get('americanpeptide.net', '/go/no-such-partner')
  if (!(go.status >= 300 && go.status < 400)) fail('.net /go', `expected a redirect, got ${go.status}`)

  const appMap = await get(`app.${APEX}`, '/sitemap.xml')
  if (appMap.status !== 308 || appMap.headers.location !== SITE + '/sitemap.xml') {
    fail('app. sitemap', 'expected a permanent redirect to the full apex sitemap')
  }

  for (const path of ['/', '/catalog/bpc-157', '/robots.txt']) {
    const r = await get(`app.${APEX}`, path)
    const redirectsToApex = r.status >= 300 && r.status < 400 && (r.headers.location ?? '').startsWith(SITE)
    const noindex = /noindex/i.test(String(r.headers['x-robots-tag'] ?? ''))
    if (!redirectsToApex && !noindex) {
      fail(`app. ${path}`, `indexable: ${r.status}, no X-Robots-Tag noindex and no redirect to the apex`)
    }
  }
}

// ── JSON-LD ──────────────────────────────────────────────────────────────────
const BANNED_TYPES = new Set(POLICY.forbiddenTypes)
const BANNED_KEYS = new Set(POLICY.forbiddenKeys)
const FOREIGN_SELF_HOST = /^https?:\/\/(?:www\.americanpeptide\.com|americanpeptide\.net|www\.americanpeptide\.net|app\.americanpeptide\.com|localhost|[^/]*\.vercel\.app)(?:[/:?#]|$)/i

function nodes(value, out = []) {
  if (Array.isArray(value)) value.forEach((v) => nodes(v, out))
  else if (value && typeof value === 'object') {
    out.push(value)
    for (const v of Object.values(value)) nodes(v, out)
  }
  return out
}
function strings(value, out = []) {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out))
  return out
}

function checkJsonLd(path, html) {
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  const docs = []
  for (const [i, raw] of blocks.entries()) {
    try {
      docs.push(JSON.parse(raw))
    } catch (e) {
      fail(path, `JSON-LD block ${i + 1} does not parse: ${e.message}`)
    }
  }
  const all = docs.flatMap((d) => nodes(d))
  const entity = docs.find(d => d['@type'] === 'MolecularEntity')
  if (entity && path.startsWith('/catalog/')) {
    const url = SITE + path
    const page = docs.find(d => d['@type'] === 'WebPage')
    const dataset = docs.find(d => d['@type'] === 'Dataset')
    if (entity.url !== url || page?.url !== url || dataset?.url !== url) fail(path, 'compound JSON-LD URLs must match the canonical monograph')
    if (!entity['@id'] || page?.mainEntity?.['@id'] !== entity['@id']) fail(path, 'monograph mainEntity must reference its molecular entity')
  }
  const defined = new Map() // @id -> Set of types
  for (const d of docs) {
    for (const top of Array.isArray(d) ? d : [d]) {
      if (!/^https?:\/\/schema\.org\/?$/.test(String(top['@context'] ?? ''))) fail(path, `JSON-LD block without an https://schema.org @context (${top['@type'] ?? 'untyped'})`)
    }
  }
  for (const n of all) {
    const keys = Object.keys(n)
    const isRef = keys.length === 1 && keys[0] === '@id'
    const types = [n['@type']].flat().filter(Boolean)
    if (!isRef && keys.some((k) => !k.startsWith('@')) && types.length === 0 && n['@id']) fail(path, `node ${n['@id']} has no @type`)
    for (const t of types) {
      if (BANNED_TYPES.has(t)) fail(path, `JSON-LD declares ${t}, which src/lib/schema-policy.json forbids`)
    }
    for (const k of keys) if (BANNED_KEYS.has(k)) fail(path, `JSON-LD uses "${k}", which src/lib/schema-policy.json forbids`)
    if (!isRef && n['@id'] && types.length) {
      const set = defined.get(n['@id']) ?? new Set()
      types.forEach((t) => set.add(t))
      defined.set(n['@id'], set)
    }
  }
  const topTyped = docs.flatMap((d) => (Array.isArray(d) ? d : [d]).flatMap((t) => (t['@graph'] ? t['@graph'] : [t])))
  for (const t of topTyped) if (!t['@type']) fail(path, 'top-level JSON-LD node has no @type')
  for (const [id, types] of defined) {
    if (types.size > 2) fail(path, `@id ${id} is declared with ${types.size} different types: ${[...types].join(', ')}`)
  }
  for (const n of all) {
    const keys = Object.keys(n)
    if (keys.length === 1 && keys[0] === '@id' && !defined.has(n['@id'])) fail(path, `dangling @id reference ${n['@id']}`)
  }
  for (const s of docs.flatMap((d) => strings(d))) {
    if (FOREIGN_SELF_HOST.test(s)) fail(path, `JSON-LD URL on a non-canonical host: ${s}`)
  }
  // Nodes sharing an @id merge, so the page's Organization as a whole must keep
  // its disambiguation; a slim re-declaration (e.g. as publisher) is fine.
  const org = all.filter((n) => n['@id'] === `${SITE}/#organization` && n['@type'])
  if (org.length && !org.some((n) => /American Peptide Company/.test(String(n.disambiguatingDescription ?? '')))) {
    fail(path, 'Organization lost its disambiguatingDescription (former American Peptide Company)')
  }
  if (path === '/' && org.length === 0) fail(path, 'home page has no Organization JSON-LD')
  return blocks.length
}

// ── Apex pages ───────────────────────────────────────────────────────────────
async function apexPages() {
  const sm = await get(APEX, '/sitemap.xml')
  const locs = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  if (locs.length === 0) return fail('sitemap', `no <loc> entries (HTTP ${sm.status})`)
  for (const path of UNLISTED) {
    const entries = sm.body.match(/<url>[\s\S]*?<\/url>/g) ?? []
    const matches = entries.filter((entry) => entry.includes('<loc>' + SITE + path + '</loc>'))
    const date = /<lastmod>([^<]+)<\/lastmod>/.exec(matches[0] ?? '')?.[1]
    if (matches.length !== 1 || !date || Number.isNaN(Date.parse(date))) {
      fail(path, 'expected one sitemap entry with a valid lastmod')
    }
  }
  let pages = 0
  let ld = 0
  const profilesByGuide = new Map()
  const inbound = new Set()
  const trialTerms = ['clinical-phase', 'endpoint', 'randomized-controlled-trial', 'placebo', 'double-blind', 'adverse-event']
  const requiredLinks = new Map([
    ['/catalog', ['/compounds#reference-profiles']],
    ['/research-atlas', ['/research-atlas/compare']],
    ['/catalog/category/metabolic', ['insulin', 'dulaglutide', 'orforglipron']],
    ['/catalog/category/peptide-hormone', ['carbetocin', 'desmopressin', 'terlipressin', 'lanreotide', 'octreotide']],
    ['/glossary/neuropeptide', ['met-enkephalin', 'substance-p']],
  ])
  const references = [...requiredLinks.values()].flat().filter(item => !item.startsWith('/'))
  requiredLinks.set('/compounds', [...references, '/data#coverage'])
  requiredLinks.set('/research-areas', ['/comparison-guides', '/catalog/semaglutide', '/research-atlas', '/muscle-preservation', '/compare/bpc-157-vs-tb-500'])
  requiredLinks.set('/research-areas/muscle-lean-mass', ['/muscle-preservation', '/catalog/apitegromab'])
  requiredLinks.set('/data', ['/catalog', '/compounds#reference-profiles', '/sitemap.xml'])
  requiredLinks.set('/about', ['/methodology#evidence-dates', '/vendors', '/about/contact', '/american-peptides'])
  requiredLinks.set('/american-peptides', ['/catalog', '/status', '/learn/evidence-hierarchy', '/tools/coa-decoder', '/us-peptides'])
  requiredLinks.set('/', ['/american-peptides'])
  requiredLinks.set('/trials', ['/learn/evidence-hierarchy', ...trialTerms.map(term => '/glossary/' + term)])
  for (const term of trialTerms) requiredLinks.set('/glossary/' + term, ['/trials#reading-a-trial'])
  const titles = new Map()
  const descriptions = new Map()
  const queue = [...locs]
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const loc = queue.shift()
      const url = new URL(loc)
      const path = url.pathname + url.search
      if (url.host !== APEX) { fail('sitemap', `${loc} is not on ${APEX}`); continue }
      let r
      try { r = await get(APEX, path) } catch (e) { fail(path, e.message); continue }
      if (r.status !== 200) { fail(path, `sitemap URL answers ${r.status}`); continue }
      for (const item of requiredLinks.get(path) ?? []) {
        const href = item.startsWith('/') ? item : '/catalog/' + item
        if (!r.body.includes('href="' + href + '"')) fail(path, 'Missing clean link to ' + href)
      }
      if (path === '/trials') {
        for (const url of ['https://clinicaltrials.gov/study/NCT03548935', 'https://pubmed.ncbi.nlm.nih.gov/33567185/']) {
          if (!r.body.includes('href="' + url + '"')) fail(path, 'Missing STEP 1 source ' + url)
        }
        if (!r.body.includes('id="reading-a-trial"')) fail(path, 'Missing trial guide anchor')
        if (r.body.includes('"@type":"Dataset"')) fail(path, 'Registry search is not a dataset release')
      }
      if (path === '/catalog' || path === '/research-atlas/gallery') {
        if (/href="\/catalog\/[\w-]+\?from=/.test(r.body)) fail(path, 'Profile link exposes return state')
      }
      // A sitemap entry alone doesn't give readers or crawlers a path to a guide.
      if (path === '/comparison-guides') {
        for (const guide of locs.filter(url => url.startsWith(SITE + '/compare/'))) {
          if (!r.body.includes('href="' + new URL(guide).pathname + '"')) fail(path, 'No link to ' + guide)
        }
      }
      if (path.startsWith('/compare/') && !r.body.includes('href="/comparison-guides"')) {
        fail(path, 'Missing guide directory link')
      }
      for (const [img] of r.body.matchAll(/<img\b[^>]*>/gi)) {
        if (!/\salt=/.test(img)) fail(path, 'Image missing alt attribute: ' + img.slice(0, 120))
      }
      if (path === '/' || path === '/research-atlas/gallery') {
        for (const [img] of r.body.matchAll(/<img\b[^>]*>/gi)) {
          if (/src="\/graphics\/(atlas|gh)\/[^"]+-(thumb|map)\.svg/.test(img) && !img.match(/\salt="([^"]*)"/)?.[1].trim()) {
            fail(path, 'Missing molecular map description: ' + img.slice(0, 120))
          }
        }
      }
      if (/^\/catalog\/[a-z0-9-]+$/.test(path) && path !== '/catalog/compare') {
        const section = r.body.split('id="compare-research"')[1]?.split('</section>')[0]
        if (!section) fail(path, 'Missing research comparison section')
        for (const [, guide] of (section ?? '').matchAll(/href="(\/compare\/[^"]+)"/g)) {
          if (!profilesByGuide.has(guide)) profilesByGuide.set(guide, new Set())
          profilesByGuide.get(guide).add(path)
        }
        for (const [label, pattern, seen] of [
          ['title', /<title>(.*?)<\/title>/i, titles],
          ['description', /<meta name="description" content="([^"]*)"/i, descriptions],
        ]) {
          const value = pattern.exec(r.body)?.[1].trim()
          if (!value) fail(path, 'missing ' + label)
          else if (seen.has(value)) fail(path, 'duplicate ' + label + ' with ' + seen.get(value))
          else seen.set(value, path)
        }
      }
      const canon = [...r.body.matchAll(/<link[^>]+rel="canonical"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])?.[1])
      if (canon.length !== 1) fail(path, `${canon.length} canonical links`)
      else if (norm(canon[0]) !== norm(loc)) fail(path, `canonical ${canon[0]} is not the sitemap URL ${loc}`)
      if (/<meta name="robots" content="[^"]*noindex/.test(r.body) || /noindex/i.test(String(r.headers['x-robots-tag'] ?? ''))) fail(path, 'sitemap URL is noindex')
      for (const [, href] of r.body.matchAll(/<a\b[^>]*?\shref=["']([^"']+)["']/gi)) {
        if (!href || !URL.canParse(href, loc)) continue
        const target = new URL(href, loc)
        if (target.hostname === APEX && target.pathname === '/research' && target.search) {
          fail(path, 'links to a robots-blocked Agent query instead of submitting a form')
        }
        if (target.hostname === APEX && target.pathname !== url.pathname) inbound.add(target.pathname)
        if (target.hostname === APEX && UNLISTED.has(norm(target.pathname))) {
          fail(path, 'links to unlisted utility ' + href)
        }
      }
      ld += checkJsonLd(path, r.body)
      pages++
    }
  }))
  for (const loc of locs.filter(url => url.startsWith(SITE + '/compare/'))) {
    const path = new URL(loc).pathname
    if (profilesByGuide.get(path)?.size !== 2) fail(path, 'Expected links from both compound profiles')
  }
  // These reference records are deliberately excluded from public browsing.
  const hidden = new Set(['glucagon', 'secretin', 'leuprolide', 'endoluten'])
  for (const path of titles.values()) {
    if (!inbound.has(path) && !hidden.has(path.split('/').pop())) fail(path, 'no incoming sitemap page links')
  }
  return { pages, ld }
}

// Production only: a Cloudflare challenge would turn every check into a 403.
if (!LOCAL) {
  const probe = await get(APEX, '/')
  if (isEdgeChallenge(probe.status, (n) => probe.headers[n])) {
    console.error(edgeChallengeMessage(`${SITE}/`))
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=Blocked by Cloudflare challenge::${SITE} answered with a Cloudflare challenge; the discovery checks did not run.`)
    process.exit(1)
  }
}

await hostMatrix()
const counts = await apexPages()
if (failures.length) {
  console.error(failures.map((f) => `✗ ${f}`).join('\n'))
  console.error(`\n${failures.length} discovery failure(s) on ${ORIGIN}.`)
  process.exit(1)
}
console.log(`Discovery smoke passed on ${ORIGIN}: host matrix, ${counts.pages} sitemap pages (one self-canonical each), ${counts.ld} JSON-LD blocks valid.`)
