import ReferenceHeader from '@/components/ReferenceHeader'
import EvidenceLine from '@/components/EvidenceLine'
import { discoveryRecord } from '@/lib/discovery-record'
import { hasAtlasFigures } from '@/lib/atlas-figures'
import { atlasHref } from '@/lib/atlas-view'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { breadcrumbJsonLd, faqPageJsonLd, freshnessProps, WEBSITE_ID } from '@/lib/schema'
import { comparisonsFor } from '@/lib/comparisons'
import { ArrowRight, ArrowLeft, HelpCircle } from 'lucide-react'
import { CATEGORIES, type Peptide } from '@/lib/peptides'
import {
  RESEARCH_AREAS,
  getResearchAreaBySlug,
  getPeptidesForArea,
} from '@/lib/research-areas'
import AgentPrompt from '@/components/AgentPrompt'
import GlossaryText from '@/components/GlossaryText'
import EvidenceContext from '@/components/EvidenceContext'
import Toolkit from '@/components/Toolkit'
import LastUpdated from '@/components/LastUpdated'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'
import { fitTitle } from '@/lib/page-meta'

const SITE = 'https://americanpeptide.com'

interface RouteParams {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return RESEARCH_AREAS.map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({
  params,
}: RouteParams): Promise<Metadata> {
  const { slug } = await params
  const area = getResearchAreaBySlug(slug)
  if (!area) return { title: 'Not Found' }
  return {
    title: fitTitle(area.metaTitle),
    description: area.metaDescription,
    alternates: { canonical: `${SITE}/research-areas/${area.slug}` },
    openGraph: {
      images: [SITE_SHARE_IMAGE],
      title: area.metaTitle,
      description: area.metaDescription,
      url: `${SITE}/research-areas/${area.slug}`,
      type: 'article',
    },
  }
}

export default async function ResearchAreaPage({ params }: RouteParams) {
  const { slug } = await params
  const area = getResearchAreaBySlug(slug)
  if (!area) notFound()

  const peptides = getPeptidesForArea(area)
  const others = RESEARCH_AREAS.filter((a) => a.slug !== area.slug)

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${area.label} Peptides`,
    description: area.metaDescription,
    url: `${SITE}/research-areas/${area.slug}`,
    isPartOf: { '@id': WEBSITE_ID },
    ...freshnessProps(area.updated),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: peptides.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.name,
        url: `${SITE}/catalog/${p.slug}`,
      })),
    },
  }

  const breadcrumbLd = breadcrumbJsonLd([
    { name: 'Research areas', path: '/research-areas' },
    { name: area.label, path: `/research-areas/${area.slug}` },
  ])

  const faqLd = area.faqs.length ? faqPageJsonLd(area.faqs) : null
  const areaComparisons = comparisonsFor(peptides.map((p) => p.slug)).slice(0, 3)

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}

      {/* ── Breadcrumb ── */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-8 sm:pt-10">
        <ReferenceHeader label={<><Link href="/research-areas" className="hover:underline">Research areas</Link> / {peptides.length} compounds</>}
          title={area.label}
          actions={<div className="flex flex-wrap gap-2">
            <Link href={'/catalog?area=' + slug} className="reference-link">Filter catalog</Link>
            {peptides.some(p => hasAtlasFigures(p.slug)) && (
              <Link href={atlasHref('Research areas', area.label)} className="reference-button">Map connections <ArrowRight size={16} /></Link>
            )}
          </div>}>
          {area.tagline}
          <LastUpdated date={area.updated} className="mt-3 text-xs text-ink-muted" />
        </ReferenceHeader>
        <div>
          <nav aria-label="Catalog for this area" className="flex flex-wrap gap-2 text-sm">
            {(area.featuredSlugs ?? []).slice(0, 4).map((slug) => {
              const peptide = peptides.find((item) => item.slug === slug)
              if (!peptide) return null
              return (
                <Link
                  key={slug}
                  href={`/catalog/${slug}`}
                  className="reference-link"
                >
                  {peptide.name} monograph
                </Link>
              )
            })}
            {area.relatedCategories.map((cat) => (
              <Link
                key={cat}
                href={`/catalog/category/${cat}`}
                className="reference-link"
              >
                {CATEGORIES.find((item) => item.id === cat)?.label ?? cat} catalog
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="px-4 py-8 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* Main column */}
          <div className="space-y-12">
            {/* Overview */}
            <div>
              <h2 className="mb-4 font-serif text-2xl font-semibold">
                Overview
              </h2>
              <div className="space-y-4">
                {area.intro.map((para, i) => (
                  <p key={i} className="text-base leading-relaxed text-ink-muted">
                    {i === 0 ? <GlossaryText text={para} /> : para}
                  </p>
                ))}
                {area.slug === 'weight-loss' && (
                  <p>Start with the <Link className="reference-link" href="/catalog/semaglutide">semaglutide profile</Link> or
                    {' '}<Link href="/compare/semaglutide-vs-tirzepatide" className="reference-link">compare trial designs and outcomes with tirzepatide</Link>.</p>
                )}
                {area.slug === 'wound-healing' && (
                  <Link className="reference-link" href="/compare/bpc-157-vs-tb-500">BPC-157 and TB-500 in animal and cell studies</Link>
                )}
                {area.slug === 'muscle-lean-mass' && (
                  <p>See how <Link href="/muscle-preservation" className="reference-link">muscle preservation research</Link> distinguishes
                    {' '}lean mass from strength, including work on the <Link href="/catalog/apitegromab" className="reference-link">antibody apitegromab</Link>.</p>
                )}
                {area.slug === 'immune-inflammation' && (
                  <Link className="inline-block text-accent underline underline-offset-4" href="/immune-peptides">
                    Immune peptide guide to thymosin α1, LL-37 and thymosin β4
                  </Link>
                )}
              </div>
            </div>

            {/* Peptides */}
            <div>
              <h2 className="mb-4 font-serif text-2xl font-semibold">
                Peptides studied in {area.label.toLowerCase()}
              </h2>
              {peptides.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {peptides.map((p) => (
                    <AreaPeptideCard key={p.slug} peptide={p} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-subtle">
                  No catalog entries mapped yet.
                </p>
              )}
            </div>

            {/* FAQ */}
            {area.faqs.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  <HelpCircle className="h-3.5 w-3.5" />
                  Frequently asked questions
                </h2>
                <div className="space-y-3">
                  {area.faqs.map((f) => (
                    <details
                      key={f.q}
                      className="group rounded-xl border border-hairline bg-fill p-5 [&_summary::-webkit-details-marker]:hidden"
                    >
                      <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-ink/85">
                        {f.q}
                        <span className="text-ink-subtle transition-transform group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <p className="mt-3 text-sm leading-relaxed text-ink-subtle">
                        {f.a}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            )}

            {/* Contextual education — evidence primer + area-scoped key terms */}
            <EvidenceContext
              areaSlugs={[area.slug]}
              moreLinks={[{ href: '/research-areas', label: 'All research areas' }]}
            />
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {areaComparisons.length > 0 && (
              <div className="rounded-2xl border border-hairline bg-fill p-5">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Head-to-head comparisons
                </h3>
                <ul className="space-y-2 text-sm">
                  {areaComparisons.map((item) => (
                    <li key={item.slug}>
                      <Link href={`/compare/${item.slug}`} className="text-accent hover:underline">
                        {item.aName} vs {item.bName}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Related categories */}
            {area.relatedCategories.length > 0 && (
              <div className="rounded-2xl border border-hairline bg-fill p-5">
                <h3 className="mb-4 font-serif text-2xl font-semibold">
                  Related catalog categories
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {area.relatedCategories.map((cat) => (
                    <Link
                      key={cat}
                      href={`/catalog/category/${cat}`}
                      className="rounded-full border border-hairline bg-fill px-3 py-1 text-xs text-ink-subtle transition-colors hover:border-accent/30 hover:text-accent"
                    >
                      {CATEGORIES.find((c) => c.id === cat)?.label ?? cat}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Other research areas */}
            <div className="rounded-2xl border border-hairline bg-fill p-5">
              <h3 className="mb-4 font-serif text-2xl font-semibold">
                Other research areas
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {others.map((a) => (
                  <Link
                    key={a.slug}
                    href={`/research-areas/${a.slug}`}
                    className="rounded-full border border-hairline bg-fill px-3 py-1 text-xs text-ink-subtle transition-colors hover:border-accent/30 hover:text-accent"
                  >
                    {a.label}
                  </Link>
                ))}
              </div>
            </div>

            <Link
              href="/research-areas"
              className="flex items-center gap-1.5 text-xs text-ink-subtle transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All research areas
            </Link>

            <div className="rounded-xl border border-amber-500/15 bg-amber-500/[0.04] px-4 py-3">
              <p className="text-[11px] leading-relaxed text-amber-400">
                <span className="font-semibold text-amber-400">
                  Research use only.
                </span>{' '}
                Educational reference, not medical advice, a dosing protocol, or
                an offer for sale. Independent validation required for any
                experimental use.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="border-t border-hairline px-4 py-8 sm:px-8">
        <Toolkit className="mx-auto max-w-5xl" />
      </section>

      <section className="border-t border-hairline px-4 py-8 sm:px-8">
        <AgentPrompt
          className="mx-auto max-w-5xl"
          context={{ kind: 'research-area', slug: area.slug }}
          heading={`Ask the Agent about ${area.label}`}
          subhead={`Which peptides are best studied for ${area.label.toLowerCase()}, how they compare, and what the clinical evidence shows — citation-backed answers grounded in PubMed, PubChem, and ClinicalTrials.gov.`}
          examples={[
            `Which peptides are best studied for ${area.label.toLowerCase()}?`,
            `What does the clinical evidence show for ${area.label.toLowerCase()}?`,
            `Compare the leading options for ${area.label.toLowerCase()}.`,
          ]}
        />
      </section>
    </div>
  )
}

function AreaPeptideCard({ peptide }: { peptide: Peptide }) {
  const { evidence, approval } = discoveryRecord(peptide)
  return (
    <Link
      href={`/catalog/${peptide.slug}`}
      className="group flex min-w-0 flex-col border-t-2 border-accent bg-wash p-4 hover:bg-fill"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="font-serif text-xl font-semibold wrap-anywhere">{peptide.name}</h3>
        {approval === 'yes' && (
          <span className="shrink-0 rounded border border-accent/25 bg-accent/[0.08] px-1 py-px text-xs font-semibold uppercase tracking-wider text-accent">
            FDA
          </span>
        )}
      </div>
      <p className="mb-3 flex-1 text-sm leading-relaxed text-ink-muted">
        {peptide.shortDescription}
      </p>
      <EvidenceLine record={evidence} />
      <span className="mt-4 flex items-center gap-2 text-sm text-accent group-hover:underline">
        View profile
        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}
