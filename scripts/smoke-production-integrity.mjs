// Read only first-party pages. Never follow a redirect or forward the edge header.
import assert from 'node:assert/strict'
import { edgeHeaders, isEdgeChallenge, edgeChallengeMessage } from './smoke-edge.mjs'

const web = 'https://americanpeptide.com'
const android = 'https://app.americanpeptide.com'
const vendors = new Map([
  ['biolongevity-labs', 'https://biolongevitylabs.com/r/americanpeptide?campaign=ampep'],
  ['paramount-peptides', 'https://paramountpeptides.com/?ref=AMERICANPEPTIDE&campaign=ampep'],
  ['absim-peptides', 'https://absimpeptides.com/?ref=americanpeptide&campaign=ampep'],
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
  return { links, markup, text: markup.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ') }
}

const directory = await page(web + '/vendors')
const listings = links => links.filter(link => /^\/vendors\/[^/]+\/?$/.test(link.url.pathname))
assert.deepEqual([...new Set(listings(directory.links).map(l => l.url.href))].sort(),
  [...vendors.keys()].flatMap(id => [web + '/vendors/' + id, web + '/vendors/' + id + '#certificate-review']).sort(),
  'Unexpected supplier directory or investigation links')

const app = await page(android + '/vendors')
// The sentence src/app/vendors/page.tsx shows when an edition has no suppliers.
assert.match(app.text, /This research edition omits supplier listings\./)
assert.deepEqual(listings(app.links), [], 'Android exposes a supplier listing')

for (const [id, dest] of vendors) {
  const path = '/vendors/' + id
  const detail = await page(web + path)
  assert.match(detail.markup, /id="certificate-review"/, path + ' needs an investigation target')
  const visits = detail.links.filter(link => /^Visit\b/i.test(link.label))
  assert.deepEqual(visits.map(link => link.url.pathname), ['/go/' + id], path + ' needs a /go referral link')
  const redirect = await request(web + '/go/' + id, 302)
  assert.equal(new URL(redirect.headers.get('location'), web).href, new URL(dest).href, id)
  assert.ok(!app.links.some(link => link.url.pathname === '/go/' + id), 'Android links to ' + id)
  await request(android + path, 404)
}

for (const id of ['peptide-pro', 'amino-club']) {
  const url = web + '/go/' + id
  const res = await request(url, 302)
  assert.equal(new URL(res.headers.get('location'), web).href, web + '/catalog', url)
}
console.log('Verified affiliate web links, empty Android directory, hidden detail pages and dormant redirects.')
