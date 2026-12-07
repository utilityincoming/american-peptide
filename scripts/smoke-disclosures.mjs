// Disclosure smoke: the two notices this site may never drop, checked on every
// sitemap page of a running build.
//
//   node scripts/smoke-disclosures.mjs                                   # http://localhost:3000
//   DISCLOSURES_ORIGIN=https://americanpeptide.com node scripts/smoke-disclosures.mjs
//
// FTC   A page whose server-rendered HTML carries an <a href> to a partner
//       chokepoint (/go/<vendor>, same-origin or on the .net redirect host)
//       must also show commission language in its visible text. /go/community
//       is the Telegram room, not a partner, and needs none.
// RUO   Every compound page (/catalog/<slug>, not a static sibling route such as
//       /catalog/compare) states research use only.
//
// Visible text means the HTML with <script>, <style> and tags removed, so a
// notice that exists only in the RSC payload or an attribute does not count.
import { readdirSync } from 'node:fs'

const ORIGIN = (process.env.DISCLOSURES_ORIGIN ?? 'http://localhost:3000').replace(/\/$/, '')
const CONCURRENCY = Number(process.env.DISCLOSURES_CONCURRENCY ?? 8)
const NOT_PARTNERS = new Set(['community'])

const PARTNER_HREF = /href="(?:https:\/\/(?:www\.)?americanpeptide\.(?:com|net))?\/go\/([a-z0-9-]+)[^"]*"/gi
const COMMISSION = /\bcommission\b/i
const RUO = /research[\s-]+use[\s-]+only/i
// Static routes beside src/app/catalog/[slug] are tools and hubs, not compounds.
const CATALOG_STATIC = new Set(
  readdirSync(new URL('../src/app/catalog/', import.meta.url), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('['))
    .map((d) => d.name),
)
const isCompound = (path) => {
  const m = path.match(/^\/catalog\/([^/]+)$/)
  return Boolean(m) && !CATALOG_STATIC.has(m[1])
}

async function get(path) {
  const res = await fetch(`${ORIGIN}${path}`, {
    headers: { 'user-agent': 'AmericanPeptideDisclosureSmoke/1.0', accept: 'text/html' },
    redirect: 'manual',
  })
  return { status: res.status, body: await res.text() }
}

const visibleText = (html) =>
  html
    .replace(/<script\b[\s\S]*?<\/script[^>]*>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\s+/g, ' ')

const sitemap = await get('/sitemap.xml')
if (sitemap.status !== 200) {
  console.error(`sitemap.xml answered ${sitemap.status}`)
  process.exit(1)
}
const paths = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)

const failures = []
let partnerPages = 0
let compoundPages = 0

async function check(path) {
  const { status, body } = await get(path)
  if (status !== 200) return failures.push(`${path}: answered ${status}`)
  const text = visibleText(body)
  const partners = new Set([...body.matchAll(PARTNER_HREF)].map((m) => m[1]).filter((id) => !NOT_PARTNERS.has(id)))
  if (partners.size) {
    partnerPages++
    if (!COMMISSION.test(text)) failures.push(`${path}: links ${[...partners].join(', ')} with no visible commission disclosure`)
  }
  if (isCompound(path)) {
    compoundPages++
    if (!RUO.test(text)) failures.push(`${path}: compound page without "research use only"`)
  }
}

const queue = [...paths]
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const path = queue.shift()
      try {
        await check(path)
      } catch (err) {
        failures.push(`${path}: ${err.message}`)
      }
    }
  }),
)

console.log(`${paths.length} pages · ${partnerPages} with partner links · ${compoundPages} compound pages`)
if (failures.length) {
  console.error(`\n${failures.length} disclosure failure(s):\n  ${failures.join('\n  ')}`)
  process.exit(1)
}
console.log('disclosures OK')
