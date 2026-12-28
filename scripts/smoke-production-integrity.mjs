// Read only first-party pages. Never follow a redirect or forward the edge header.
import assert from 'node:assert/strict'
import { edgeHeaders, isEdgeChallenge, edgeChallengeMessage } from './smoke-edge.mjs'

const web = 'https://americanpeptide.com'
const android = 'https://app.americanpeptide.com'
const vendors = new Map([
  ['absim-peptides', 'https://absimpeptides.com'],
  ['paramount-peptides', 'https://paramountpeptides.com'],
])

async function request(url, status) {
  const res = await fetch(url, {
    headers: edgeHeaders(), redirect: 'manual', signal: AbortSignal.timeout(20000),
  })
  if (isEdgeChallenge(res.status, name => res.headers.get(name))) throw Error(edgeChallengeMessage(url))
  assert.equal(res.status, status, url + ' expected HTTP ' + status + ', got ' + res.status)
  return res
}

async function page(url) {
  const html = await (await request(url, 200)).text()
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  const links = [...markup.matchAll(/<a\b[^>]*?\shref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .map(([, href, label]) => ({ url: new URL(href, url), label: label.replace(/<[^>]*>/g, '').trim() }))
  for (const link of links) assert.doesNotMatch(link.url.pathname, /^\/go\/(?!community(?:\/|$))/i, url)
  return { links, text: markup.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ') }
}

const directory = await page(web + '/vendors')
const listings = links => links.filter(link => /^\/vendors\/[^/]+\/?$/.test(link.url.pathname))
assert.deepEqual([...new Set(listings(directory.links).map(l => l.url.href))].sort(),
  [...vendors.keys()].map(id => web + '/vendors/' + id).sort(), 'Unexpected supplier directory')

const app = await page(android + '/vendors')
assert.match(app.text, /\b0 scored\b/i)
assert.match(app.text, /no vendor listings/i)
assert.deepEqual(listings(app.links), [], 'Android exposes a supplier listing')

for (const [id, origin] of vendors) {
  const path = '/vendors/' + id
  const detail = await page(web + path)
  const visits = detail.links.filter(link => /^Visit\b/i.test(link.label))
  assert.deepEqual(visits.map(link => link.url.href), [origin + '/'], path + ' needs a direct supplier link')
  assert.ok(!app.links.some(link => link.url.origin === origin), 'Android links to ' + id)
  await request(android + path, 404)
}

for (const id of [...vendors.keys(), 'peptide-pro', 'amino-club', 'biolongevity-labs']) {
  const url = web + '/go/' + id
  const res = await request(url, 302)
  assert.equal(new URL(res.headers.get('location'), web).href, web + '/catalog', url)
}
console.log('Verified direct web links, empty Android directory, hidden detail pages and dormant redirects.')
