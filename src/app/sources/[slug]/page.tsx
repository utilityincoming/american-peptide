import type { Metadata } from 'next'
import SourcesHeader from '../SourcesHeader'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { ArrowRight, BadgeCheck } from 'lucide-react'
import { getPeptideBySlug, PEPTIDES } from '@/lib/peptides'
import { catalogVerification } from '@/lib/catalog-verification'
import { reconcileCompoundSources } from '@/lib/evidence/from-vendors'
import { hasSourcingPage } from '@/lib/vendors'
import { TierBadge, EvidenceFloor } from '@/components/evidence'
import SourceComparison from '@/components/SourceComparison'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'
import { fitTitle } from '@/lib/page-meta'

const SITE = 'https://americanpeptide.com'

// A sourcing page earns its place only where at least two directory vendors
// carry the compound. The directory is the scored suppliers in vendorsRanked(),
// so a compound fewer than two of them list has no page.
// Only those pages are prerendered. Any other catalog compound is answered on
// demand with a permanent (308) redirect to its monograph: many such URLs were
// indexed while the directory was wider, and a redirect hands their search
// standing to the monograph instead of dropping it on a 404. Slugs outside the
// catalog still 404. The /sources index, the sitemap, and the monograph's
// "Sources by evidence tier" link all gate on the same hasSourcingPage(), so
// nothing on the site links to a redirect.
export const dynamicParams = true

export function generateStaticParams() {
  return PEPTIDES.filter((p) => hasSourcingPage(p.slug)).map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const p = getPeptideBySlug(slug)
  if (!p || !hasSourcingPage(slug)) return {}
  return {
    title: fitTitle(`${p.name} — Sources by Evidence Tier`),
    description: `Where to source ${p.name}, ranked by the provenance tier of each vendor's purity claim — a third-party COA outranks a vendor-reported number — with chemistry references where available and COA freshness. A trust layer, not a store.`,
    alternates: { canonical: `${SITE}/sources/${slug}` },
    openGraph: {
      images: [SITE_SHARE_IMAGE],
      title: `${p.name} — Sources by Evidence Tier`,
      description: `Vendors for ${p.name}, ranked by the provenance tier of each purity claim, never by commission.`,
      url: `${SITE}/sources/${slug}`,
      type: 'article',
    },
  }
}

export default async function SourcesPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const peptide = getPeptideBySlug(slug)
  if (!peptide) notFound()
  if (!hasSourcingPage(slug)) permanentRedirect(`/catalog/${slug}`)

  const verification = catalogVerification(peptide)
  const reconciliation = reconcileCompoundSources(slug)
  const identityClaims = reconciliation.identityClaims
  // The sourcing floor is the weakest LOAD-BEARING claim — the vendor purities,
  // not the reference-grade chemistry above them.
  const floor = reconciliation.sourcingFloor

  // Sibling discovery: other sourced compounds that share a category with this
  // one, most-related (most shared categories) first. Broadening past the single
  // primary category keeps the cross-links from going thin, while the shared-tag
  // requirement keeps them relevant. Same hasSourcingPage() gate as everywhere,
  // so every chip points at a real page — and it links pages that were otherwise
  // reachable only from their own monograph.
  const alsoSourceable = PEPTIDES.filter(
    (p) =>
      p.slug !== slug &&
      hasSourcingPage(p.slug) &&
      p.categories.some((c) => peptide.categories.includes(c)),
  )
    .map((p) => ({
      p,
      overlap: p.categories.filter((c) => peptide.categories.includes(c)).length,
    }))
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 6)
    .map((x) => x.p)

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: peptide.name, item: `${SITE}/catalog/${slug}` },
      { '@type': 'ListItem', position: 3, name: 'Sources', item: `${SITE}/sources/${slug}` },
    ],
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* Breadcrumb */}
      <header className="flex flex-wrap items-center gap-2 border-b border-hairline directory-inset py-3">
        <Link href="/" className="text-sm text-ink-subtle transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-ink-subtle">/</span>
        <Link
          href={`/catalog/${slug}`}
          className="text-sm text-ink-subtle transition-colors hover:text-ink"
        >
          {peptide.name}
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">Sources</span>
      </header>

      <SourcesHeader
        name={peptide.name}
        note={<>
          {floor ? 'Only dated vendor claims contribute to the evidence floor.' : 'No dated vendor-wide purity evidence is on file.'}
          {' '}Check each lot against its own dated certificate.
        </>}
      >
        {floor && <div className="mt-6"><EvidenceFloor floor={floor} /></div>}
      </SourcesHeader>

      <div className="mx-auto max-w-5xl px-[5%] space-y-12 py-6 md:py-8">
        {/* Verified chemistry — reference tier (real data) */}
        {verification && identityClaims.length > 0 && (
          <section className="rounded-xl border border-hairline bg-fill p-5">
            <div className="mb-4 flex items-center gap-2">
              <BadgeCheck className="h-3.5 w-3.5 text-accent" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Verified chemistry · reference tier
              </h2>
            </div>
            <div className="flex flex-wrap gap-x-10 gap-y-4">
              {identityClaims.map((c) => (
                <div key={c.field}>
                  <p className="text-[11px] uppercase tracking-wide text-ink-subtle">
                    {c.field === 'molecular_weight' ? 'Molecular weight' : 'Molecular formula'}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-sm font-medium text-ink/85">
                      {c.value}
                      {c.unit ? ` ${c.unit}` : ''}
                    </span>
                    <TierBadge claim={c} showDate />
                  </div>
                </div>
              ))}
              <div>
                <p className="text-[11px] uppercase tracking-wide text-ink-subtle">PubChem</p>
                <a
                  href={`https://pubchem.ncbi.nlm.nih.gov/compound/${verification.cid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm text-accent hover:underline"
                >
                  CID {verification.cid}
                </a>
              </div>
            </div>
            {verification.molecularWeight != null && (
              <p className="mt-4 border-t border-hairline pt-3 text-[11px] leading-relaxed text-ink-subtle">
                Reading a COA: an independent mass-spec should land on ≈
                {verification.molecularWeight} Da
                {verification.molecularFormula ? ` (${verification.molecularFormula})` : ''}. A
                reported mass far from this isn&rsquo;t {peptide.name}, whatever the purity
                number says.{' '}
                <Link href="/tools/coa-decoder" className="text-accent underline underline-offset-2">
                  Decode a COA
                </Link>
                .
              </p>
            )}
          </section>
        )}

        {/* The ranked comparison */}
        <section>
          <div className="mb-5">
            <h2 className="mb-2 font-serif text-[1.75rem] leading-tight tracking-tight">
              Every source, in tier order
            </h2>
            <p className="max-w-2xl text-[15px] leading-relaxed text-ink-muted">
              Ranked by the tier of each vendor&rsquo;s purity claim, strongest
              first; within a tier, by transparency score. We show every source and
              do not average purities across vendors — a median across a
              third-party COA and a self-reported number is a figure belonging to
              neither. Each vendor sits at its honest tier, strongest evidence first,
              and nothing is pinned above its band.
            </p>
          </div>
          <SourceComparison slug={slug} />
        </section>

        {/* Disclaimer */}
        <section className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-5 text-xs leading-relaxed text-ink-subtle">
          <strong className="text-ink/60">Research reference only.</strong> Purity
          tiers reflect each vendor&rsquo;s own published transparency signals unless
          an independent COA is on file, and are not certification. Always request
          and match the third-party COA for your specific lot before any use. This
          is not medical advice, dosing guidance, or an offer for sale.
        </section>

        {/* Sibling sourcing pages — discovery + internal linking */}
        {alsoSourceable.length > 0 && (
          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Related compounds you can source
            </h2>
            <div className="flex flex-wrap gap-2">
              {alsoSourceable.map((p) => (
                <Link
                  key={p.slug}
                  href={`/sources/${p.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-1.5 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
                >
                  {p.name}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related */}
        <section className="flex flex-wrap gap-3">
          {[
            { href: `/catalog/${slug}`, label: `${peptide.name} in the catalog` },
            { href: '/sources', label: 'Every ranked source' },
            { href: '/methodology', label: 'How the tiers work — the Standard' },
            { href: '/tools/coa-decoder', label: 'Decode a COA' },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-2 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
            >
              {l.label}
              <ArrowRight className="h-3 w-3" />
            </Link>
          ))}
        </section>
      </div>
    </div>
  )
}
