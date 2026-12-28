import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Building2, Check, Info, ShieldCheck } from 'lucide-react'
import { currentPurity } from '@/lib/evidence/from-vendors'
import AffiliateDisclosure from '@/components/AffiliateDisclosure'
import SpotlightComparison from '@/components/SpotlightComparison'
import VendorOutbound from '@/components/VendorOutbound'
import {
  certificateCaveat,
  getSpotlightVendor,
  getVendorsForPeptide,
  hasSourcingPage,
  trustScore,
  isAffiliate,
  vendorHref,
  vendorTier,
  VENDOR_TIERS,
  type Vendor,
} from '@/lib/vendors'

interface SourcingCardProps {
  /** Catalog slugs this class page covers; the card ranks every vendor that carries any of them. */
  slugs: string[]
  /** Accent hex to match the host page (defaults to the site green). */
  accent?: string
  className?: string
}

// Aggregate directory vendors across a class page's catalog slugs, best-trust
// first, deduped by id. Returns [] on the Play (TWA) build — getVendorsForPeptide
// gates outbound vendor links there — which is exactly when we render nothing.
function topVendorsFor(slugs: string[]): Vendor[] {
  const byId = new Map<string, Vendor>()
  for (const slug of slugs) {
    for (const v of getVendorsForPeptide(slug)) byId.set(v.id, v)
  }
  return [...byId.values()].sort((a, b) => trustScore(b) - trustScore(a))
}

/**
 * Sidebar "where to source" card for the SEO class-landing pages.
 *
 * Propagates the GLP-1 hub's trust-gated pattern: instead of a static
 * "coming soon" placeholder, it surfaces the single highest-trust vendor that
 * carries the page's compounds — ranked by the same transparency signals as the
 * catalog directory (never by commission) — with an FTC disclosure and a link
 * to the full ranked list. On the reference-only Play build (or when no known
 * source exists) it renders nothing, because the trust-ranked directory IS the
 * sourcing layer; this platform never sells peptides itself.
 */
export default function SourcingCard({
  slugs,
  accent = 'var(--hue-green)',
  className = '',
}: SourcingCardProps) {
  const vendors = topVendorsFor(slugs)
  if (vendors.length === 0) return null

  const best = vendors[0]

  // A paid featured partner for any of this page's slugs, if one is booked AND
  // eligible (canSpotlight gates on an active affiliate + a non-'unvetted' tier).
  // The hero slot still goes to the honest trust-ranked winner — the spotlight is
  // NEVER pinned as the top pick. Instead it surfaces as a SEPARATE, labeled
  // "Featured partner · paid" callout below the hero (see the block near the end),
  // so a real negotiated offer reaches the sidebar without an ad masquerading as
  // "best trust". `featured` is true ONLY in the one case where the trust hero
  // genuinely IS that spotlight vendor — the only case SpotlightComparison's
  // paid-partner claims (chargeback cover, US card rails, negotiated discount)
  // are accurate for. Otherwise the hero renders as a pure trust card.
  const spotlightSlug = slugs.find((s) => getSpotlightVendor(s))
  const spotlight = spotlightSlug ? getSpotlightVendor(spotlightSlug) : undefined
  const featured = Boolean(spotlight && spotlight.id === best.id)
  const tier = VENDOR_TIERS.find((t) => t.id === vendorTier(best))!
  const t = best.trust
  const caveat = certificateCaveat(best)
  // Testing signals are the supplier's own statements, so they read as such and
  // carry the info mark, not the check that a published policy gets.
  const signals: { text: string; stated?: boolean }[] = []
  if (t.thirdPartyTested) signals.push({ text: 'Supplier states independent HPLC/MS testing', stated: true })
  if (t.perBatchTesting) signals.push({ text: 'Supplier states per-batch (lot-level) COAs', stated: true })
  const purity = currentPurity(best)
  if (purity != null) signals.push({ text: `Supplier states ${purity}% purity · ${t.coaDate}`, stated: true })
  if (t.refundPolicy) signals.push({ text: 'Published refund policy' })

  // Where "compare the sources" actually leads. This used to point at the
  // primary compound's monograph, which does carry a trust-ranked panel — the
  // link was never broken, just aimed at a page whose job is the compound, with
  // sourcing as one section of it. /sources/<slug> is the page built for this
  // exact promise: the same vendors ranked by claim tier, with the evidence
  // floor and verified chemistry alongside. Prefer it wherever it exists.
  //
  // A class page covers several compounds, so take the first that has a sourcing
  // page (gated by the same ≥2-vendor rule the page generates from) and fall
  // back to the monograph when none does. The count is read from whichever
  // destination wins, so the label can't promise a number the next page
  // contradicts.
  const sourcedSlug = slugs.find(hasSourcingPage)
  const allSourcesHref = sourcedSlug ? `/sources/${sourcedSlug}` : `/catalog/${slugs[0]}`
  const linkedVendorCount = sourcedSlug
    ? getVendorsForPeptide(sourcedSlug).length
    : vendors.length

  return (
    <div
      className={`rounded-xl border p-5 ${className}`}
      style={{ borderColor: `color-mix(in srgb, ${accent} 20%, transparent)`, backgroundColor: `color-mix(in srgb, ${accent} 5%, transparent)` }}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `color-mix(in srgb, ${accent} 10%, transparent)`, color: accent }}
        >
          <Building2 className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: accent }}
          >
            {featured
              ? 'Where to source · featured partner (paid)'
              : 'Where to source · ranked by trust'}
          </p>
          <p className="truncate text-sm font-semibold text-ink/90">{best.name}</p>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full border border-hairline-strong px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
          {trustScore(best)}/100{caveat && ` · ${caveat}`}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-fill px-2 py-0.5 text-[10px] font-medium text-ink-subtle">
          <ShieldCheck className="h-3 w-3" style={{ color: accent }} />
          {tier.label}
        </span>
      </div>

      {featured && best.affiliate?.offer && (
        <p className="mb-3 rounded-lg border border-amber-400/30 bg-amber-400/[0.08] px-3 py-2.5 text-sm font-semibold text-amber-200">
          {best.affiliate.offer}
        </p>
      )}

      {featured ? (
        <SpotlightComparison vendor={best} accent={accent} className="mb-4" />
      ) : (
        signals.length > 0 && (
        <ul className="mb-4 space-y-1.5 text-xs">
          {signals.map(({ text, stated }) => {
            const Mark = stated ? Info : Check
            return (
              <li key={text} className="flex items-start gap-2 text-ink/65">
                <Mark
                  className="mt-0.5 h-3 w-3 shrink-0"
                  style={{ color: stated ? 'var(--ink-subtle)' : accent }}
                  strokeWidth={2.5}
                />
                {text}
              </li>
            )
          })}
        </ul>
        )
      )}

      <VendorOutbound vendor={best} />

      {best.affiliate?.code &&
        (featured && best.affiliate?.offer ? (
          // Discount case: the offer above stays pure benefit; this line carries
          // the redemption mechanics so the discount reads as guaranteed — the
          // referral link applies it automatically, the code is the fallback.
          <p className="mt-2 text-center text-[11px] leading-relaxed text-ink-subtle">
            Discount applies automatically — or enter{' '}
            <span className="font-mono font-semibold text-ink/80">
              {best.affiliate.code}
            </span>{' '}
            when ordering.
          </p>
        ) : (
          <p className="mt-2 text-center text-[11px] text-ink-subtle">
            Referral code{' '}
            <span className="font-mono font-semibold text-ink/70">
              {best.affiliate.code}
            </span>
          </p>
        ))}

      {vendors.length > 1 && (
        <Link
          href={allSourcesHref}
          className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-ink/60 transition-colors hover:text-ink"
        >
          Compare all {linkedVendorCount} scored sources
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}

      {/* Separate, disclosed paid-partner callout. Renders ONLY when a genuine
          spotlight vendor exists for this page, carries a real offer, and is NOT
          already the trust hero above (the `featured` case already shows it via
          SpotlightComparison). This is how a negotiated offer reaches the sidebar
          where the honest trust winner has none to show — labeled "paid", never
          dressed as "best trust". Links through the same /go chokepoint. */}
      {!featured && spotlight && spotlight.affiliate?.offer && (
        <div className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/[0.08] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            Featured partner · paid
          </p>
          <p className="mt-1 text-sm font-semibold text-amber-200">
            {spotlight.affiliate.offer}
          </p>
          <a
            href={vendorHref(spotlight)}
            target="_blank"
            rel="sponsored nofollow noopener"
            className="mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/10"
          >
            Shop {spotlight.name}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          {spotlight.affiliate.code && (
            <p className="mt-1.5 text-center text-[11px] leading-relaxed text-amber-200">
              Discount applies automatically — or enter{' '}
              <span className="font-mono font-semibold text-amber-100">
                {spotlight.affiliate.code}
              </span>{' '}
              when ordering.
            </p>
          )}
        </div>
      )}

      {/* Non-featured: caveats render inline. Featured: the SpotlightComparison
          above already carries the safety line + fine-print expander. */}
      {!featured && best.notes && (
        <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-400">
          <Info className="mt-0.5 h-3 w-3 shrink-0" strokeWidth={2} />
          <span>{best.notes}</span>
        </p>
      )}

      {(isAffiliate(best) || spotlight) && <AffiliateDisclosure className="mt-3" />}
    </div>
  )
}
