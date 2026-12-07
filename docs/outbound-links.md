# Outbound partner links

Every link to a partner leaves the site through one route, `/go/<partner>`
(`src/app/go/[id]/route.ts`), optionally with `?p=<catalog-slug>` for a
product deep link. The destinations live in `src/lib/vendors.ts`
(`affiliate.url`, `affiliate.productUrls`) and, for Amino Club,
`src/config/partnerRoutes.ts`.

## What is checked, and where

| Check | Where | Fails the build |
|---|---|---|
| Every active partner's `/go/<id>` redirects (302) to its https referral link | `src/app/go/[id]/route.test.ts` | yes |
| Every supplied deep link is reachable through `?p=<slug>` | same | yes |
| An unknown or hostile `?p=` (`constructor`, a URL) falls back to the referral link | same | yes |
| Unknown and inactive partners go to `/catalog` | same | yes |
| Each deep link is a catalog slug the partner is listed for, on the partner's host, with the referral query intact | `src/lib/vendors.test.ts` | yes |
| Each coupon `code` pairs with its links as pinned (same string in the link, or deliberately different) | `src/app/go/[id]/route.test.ts` (`CODE_IN_LINK`) | yes |
| Each destination is live: not 404/410, not redirected off-host, a deep link not bounced to the homepage | `src/lib/outbound-live.test.ts`, run by `.github/workflows/outbound-links.yml` | on PRs that touch vendor data, and weekly |

## What cannot be checked automatically

Whether a coupon code is still accepted at the partner's checkout. That takes
a checkout session, so the code is only as current as the last confirmation
from the partner. When a partner confirms or changes a code, update `code` in
`src/lib/vendors.ts`, the `CODE_IN_LINK` row if the pairing changed, and the
dated comment next to it.

## Adding a deep link

Only add a product URL the partner supplied or published (their sitemap,
storefront or affiliate dashboard). A guessed URL is a broken landing page and
an unpaid referral. Run the live check before merging:

    OUTBOUND_LIVE=1 npx vitest run src/lib/outbound-live.test.ts
