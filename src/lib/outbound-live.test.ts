import { describe, it, expect } from 'vitest'
import { appendFileSync } from 'node:fs'
import { VENDORS } from '@/lib/vendors'

// Live check of every partner destination /go/<partner> can redirect to.
// Skipped unless OUTBOUND_LIVE=1: it fetches third-party sites, so it runs on a
// weekly schedule (.github/workflows/outbound-links.yml), not in the build.
//
// Partner storefronts sit behind bot protection that answers automated clients
// with 403/429/503 whatever the page's state, so only definitive breakage fails:
//   ✗ 404 or 410
//   ✗ a redirect off the partner's host
//   ✗ a product deep link that lands on the homepage (the product is gone)
// Blocked or unreachable links are listed as unverified in the job summary.
// Automated link checks cannot verify whether a supplier accepts a coupon; see
// docs/outbound-links.md.

const LIVE = process.env.OUTBOUND_LIVE === '1'
const TIMEOUT_MS = 20_000
const UA = 'Mozilla/5.0 (compatible; AmericanPeptideLinkCheck/1.0; +https://americanpeptide.com/about)'

interface Link {
  vendor: string
  slug: string | null
  url: string
}

type Outcome =
  | { kind: 'ok'; status: number; final: string }
  | { kind: 'broken'; reason: string }
  | { kind: 'unverified'; reason: string }

const bareHost = (u: URL) => u.hostname.replace(/^www\./, '')

async function check(link: Link): Promise<Outcome> {
  let res: Response
  try {
    res = await fetch(link.url, { redirect: 'follow', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch (e) {
    return { kind: 'unverified', reason: (e as Error).name === 'TimeoutError' ? 'timeout' : 'network error' }
  }
  await res.body?.cancel()
  const final = new URL(res.url || link.url)
  if (res.status === 404 || res.status === 410) return { kind: 'broken', reason: `HTTP ${res.status}` }
  const allowedHosts = new Set([bareHost(new URL(link.url))])
  // Paramount's public host 301s to the checkout host and keeps the referral query.
  if (allowedHosts.has('paramountpeptides.com')) allowedHosts.add('paramount-online.com')
  if (!allowedHosts.has(bareHost(final))) return { kind: 'broken', reason: `redirected off-host to ${final.host}` }
  if (link.slug && final.pathname.replace(/\/+$/, '') === '') return { kind: 'broken', reason: 'deep link lands on the homepage' }
  if (!res.ok) return { kind: 'unverified', reason: `HTTP ${res.status}${res.headers.get('server') ? ` (${res.headers.get('server')})` : ''}` }
  return { kind: 'ok', status: res.status, final: final.href }
}

function links(): Link[] {
  return VENDORS.filter((v) => v.affiliate?.active && v.affiliate.url).flatMap((v) => [
    { vendor: v.id, slug: null, url: v.affiliate!.url! },
    ...Object.entries(v.affiliate!.productUrls ?? {}).map(([slug, url]) => ({ vendor: v.id, slug, url })),
  ])
}

describe.skipIf(!LIVE)('outbound partner links (live)', () => {
  it('no partner destination is definitively broken', { timeout: 600_000 }, async () => {
    const all = links()
    const results: Array<Link & Outcome> = []
    for (let i = 0; i < all.length; i += 4) {
      const batch = all.slice(i, i + 4)
      results.push(...(await Promise.all(batch.map(async (l) => ({ ...l, ...(await check(l)) })))))
    }
    const label = (r: Link) => `${r.vendor}${r.slug ? ` → ${r.slug}` : ' (referral link)'}`
    const broken = results.filter((r) => r.kind === 'broken')
    const unverified = results.filter((r) => r.kind === 'unverified')
    const summary = [
      `## Outbound partner links`,
      `${results.length} destinations: ${results.length - broken.length - unverified.length} ok, ${broken.length} broken, ${unverified.length} unverified.`,
      ...(broken.length ? ['', '### Broken', ...broken.map((r) => `- ✗ ${label(r)}: ${'reason' in r ? r.reason : ''} — ${r.url}`)] : []),
      ...(unverified.length ? ['', '### Unverified (blocked or unreachable from CI)', ...unverified.map((r) => `- ${label(r)}: ${'reason' in r ? r.reason : ''}`)] : []),
    ].join('\n')
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n')
    process.stderr.write(summary + '\n')
    expect(broken.map((r) => `${label(r)}: ${'reason' in r ? r.reason : ''}`)).toEqual([])
  })
})
