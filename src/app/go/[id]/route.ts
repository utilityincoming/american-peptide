// Tracked affiliate redirect: /go/<vendor-id>
//
// Keeps the referral parameter server-side and gives us one chokepoint to
// attach analytics / rate the outbound later. Only redirects to a vendor whose
// affiliate relationship is active; everything else falls back to the catalog.

import { NextResponse, after } from 'next/server'
import { VENDORS } from '@/lib/vendors'
import { IS_APP_BUILD } from '@/lib/platform'
import { recordReferralClick, recordBotClick } from '@/lib/referrals'
import { isNonHumanClick } from '@/lib/bot-detect'
import { COMMUNITY_REF_ID, COMMUNITY_URL } from '@/lib/community'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // Reference-only on the Play (TWA) build: never route out to a vendor, even
  // via a deep link. Fall back to the catalog.
  if (IS_APP_BUILD) {
    return NextResponse.redirect(new URL('/catalog', req.url), 302)
  }

  const { id } = await params

  // Classify the hit once, from headers only. A non-human hit (crawler, link
  // unfurler, prefetch, uptime probe, headless browser) is counted in a separate
  // bot counter and is NOT forwarded: partners were logging those as visits
  // (Paramount showed 63% Chrome Headless), inflating their click counts with
  // traffic that never buys. A human misclassified as a bot gets the page below
  // with a plain link to continue. See lib/bot-detect.
  const { bot } = isNonHumanClick(req.headers)

  // The community (Telegram) is not a vendor, but it rides the same chokepoint
  // so a join click lands in the same no-PII referral counter. No ?p= handling
  // and no vendor lookup - the destination is a fixed constant.
  if (id === COMMUNITY_REF_ID) {
    after(async () => {
      try {
        await (bot ? recordBotClick(COMMUNITY_REF_ID) : recordReferralClick(COMMUNITY_REF_ID))
      } catch {
        /* analytics is a courtesy; never surface a store error to the redirect */
      }
    })
    return bot ? botStop(COMMUNITY_URL) : NextResponse.redirect(COMMUNITY_URL, 302)
  }

  const vendor = VENDORS.find((v) => v.id === id)

  // ?p=<catalog-slug> selects a per-product deep link when the partner supplied
  // one. The slug is only ever used as a KEY into our own map — never as a URL —
  // so an unknown or hostile value can't redirect anywhere except the vendor's
  // normal destination.
  // Own keys only: `?p=constructor` or `?p=__proto__` would otherwise read
  // Object.prototype off the map and hand redirect() a function.
  const slug = new URL(req.url).searchParams.get('p')
  const urls = vendor?.affiliate?.productUrls
  const productUrl = slug && urls && Object.hasOwn(urls, slug) ? urls[slug] : undefined

  const dest =
    vendor?.affiliate?.active && (productUrl || vendor.affiliate.url)
      ? (productUrl ?? vendor.affiliate.url!)
      : null

  if (!vendor || !dest) {
    return NextResponse.redirect(new URL('/catalog', req.url), 302)
  }

  // Best-effort, no-PII referral analytics on the single outbound chokepoint
  // (see lib/referrals). Scheduled via after() so a slow or failing store can
  // never delay or break the redirect — the outbound link is the product. The
  // counter accepts only known listings, including homepage-only referrals.
  const listed = slug && Array.isArray(vendor.peptides) && vendor.peptides.includes(slug)
  const productSlug = productUrl || listed ? (slug ?? undefined) : undefined
  after(async () => {
    try {
      // A bot's product deep link is not a real intent signal, so bots are
      // counted only at the vendor level, never per-product.
      await (bot ? recordBotClick(vendor.id) : recordReferralClick(vendor.id, productSlug))
    } catch {
      /* analytics is a courtesy; never surface a store error to the redirect */
    }
  })

  return bot ? botStop(dest) : NextResponse.redirect(dest, 302)
}

// What a non-human client gets in place of the redirect: no Location header,
// so crawlers and unfurlers never reach the partner, but a misclassified human
// still sees a link to continue. Never cached or indexed, and its link is
// nofollow so crawlers do not follow it either.
function botStop(dest: string): Response {
  const href = dest.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Leaving AmericanPeptide.com</title></head><body><p><a href="${href}" rel="sponsored nofollow noopener">Continue to the partner site</a></p></body></html>`
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}
