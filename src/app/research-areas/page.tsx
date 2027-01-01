import ReferenceHeader from '@/components/ReferenceHeader'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Activity, BookOpenCheck, Compass, FlaskConical, Layers, Route } from 'lucide-react'
import { RESEARCH_AREAS, RESEARCH_AREAS_MAPPED_COUNT, getPeptidesForArea } from '@/lib/research-areas'
import Toolkit from '@/components/Toolkit'
import LearnMore from '@/components/LearnMore'
import AgentPrompt from '@/components/AgentPrompt'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'

const title = 'Peptide Research by Topic | Studies, Data & Evidence'
const description =
  'Explore peptide research across metabolism, cognition, longevity and tissue repair. Review mechanisms, published studies and supporting scientific evidence.'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${SITE}/research-areas` },
  openGraph: {
    images: [{ ...SITE_SHARE_IMAGE, url: '/research-areas/opengraph-image', alt: 'Peptide Research Areas' }],
    title,
    description,
    url: `${SITE}/research-areas`,
    type: 'website',
  },
}

export default function ResearchAreasPage() {
  const areas = RESEARCH_AREAS.map((a) => {
    const peptides = getPeptidesForArea(a)
    return { area: a, count: peptides.length, preview: peptides.slice(0, 3) }
  })
  const totalEntries = RESEARCH_AREAS_MAPPED_COUNT

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Peptide Research Areas',
    description:
      'Research peptides organized by indication and use case.',
    url: `${SITE}/research-areas`,
    isPartOf: { '@type': 'WebSite', name: 'AmericanPeptide.com', url: SITE },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: areas.map(({ area }, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: area.label,
        url: `${SITE}/research-areas/${area.slug}`,
      })),
    },
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Research areas',
        item: `${SITE}/research-areas`,
      },
    ],
  }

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

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
        <ReferenceHeader title="Browse peptides by research area"
          label={`Research guides / ${areas.length} areas · ${totalEntries} catalog entries`}
          actions={<Link href="/research-atlas" className="reference-button"><Compass size={17} /> Explore atlas</Link>}>
          <Link className="reference-link" href="/comparison-guides">Browse comparison guides</Link> or
          {' '}<Link className="reference-link" href="/explore#recently-verified">see recently verified records</Link>.
          {' '}Each guide covers the underlying biology, the peptide classes involved and links to matching catalog entries.
        </ReferenceHeader>
        <nav aria-label="Research starting points" className="mb-8 grid gap-4 border-y border-hairline py-5 sm:grid-cols-3">
          {[
            ['/catalog/semaglutide', 'Metabolic research', 'Read the semaglutide trial evidence'],
            ['/compare/bpc-157-vs-tb-500', 'Tissue repair', 'Compare animal and cell studies of BPC-157 and TB-500'],
            ['/muscle-preservation', 'Body composition', 'Explore myostatin and lean mass research'],
          ].map(([href, topic, text]) => (
            <Link key={href} href={href} className="group text-sm leading-relaxed text-ink-muted">
              <span className="mb-1 block font-semibold text-accent group-hover:underline">{topic} →</span>
              {text}
            </Link>
          ))}
        </nav>
        <h2 className="mb-5 font-serif text-2xl font-semibold">Browse by indication</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map(({ area, count, preview }) => (
            <Link
              key={area.slug}
              href={`/research-areas/${area.slug}`}
              className="group flex min-w-0 flex-col border-t-2 border-accent bg-wash p-5 hover:bg-fill"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="reference-label inline-flex items-center gap-1.5">
                  <FlaskConical className="h-3.5 w-3.5 text-accent" />
                  {count} peptide{count === 1 ? '' : 's'}
                </span>
              </div>
              <h3 className="mb-2 font-serif text-xl font-semibold">
                {area.label}
              </h3>
              <p className="mb-3 flex-1 text-sm leading-relaxed text-ink-muted">
                {area.tagline}
              </p>
              {preview.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {preview.map((p) => (
                    <span
                      key={p.slug}
                      className="rounded-sm border border-hairline-strong bg-panel px-2 py-1 text-xs text-ink-muted"
                    >
                      {p.name}
                    </span>
                  ))}
                  {count > preview.length && (
                    <span className="px-1 py-1 text-xs text-ink-muted">
                      +{count - preview.length} more
                    </span>
                  )}
                </div>
              )}
              <span className="flex items-center gap-2 text-sm font-medium text-accent group-hover:underline">
                Read guide
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        {/* ── How the index works — editorial substance ── */}
        <div className="mt-12 border-t border-hairline-strong pt-8">
          <h2 className="mb-2 text-lg font-semibold tracking-tight md:text-xl">
            How this index works
          </h2>
          <p className="mb-6 max-w-3xl text-sm leading-relaxed text-ink-subtle">
            Most peptide references sort compounds by chemistry. That’s the
            right frame if you already know what you’re looking for – but most
            research questions start from the other end: a biological outcome,
            and the open question of which signaling systems reach it. These
            guides are built for that direction of travel.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-hairline bg-fill p-5">
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                <Route className="h-4.5 w-4.5" strokeWidth={1.75} />
              </span>
              <h3 className="mb-1.5 text-sm font-semibold text-ink/90">
                Indication-first, mechanism-deep
              </h3>
              <p className="text-[13px] leading-relaxed text-ink-subtle">
                Each guide starts from the use case – weight loss, tissue
                repair, cognition – then works down into the receptor systems
                and peptide classes under study, so the biology explains the
                grouping rather than the other way around.
              </p>
            </div>
            <div className="rounded-2xl border border-hairline bg-fill p-5">
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                <Layers className="h-4.5 w-4.5" strokeWidth={1.75} />
              </span>
              <h3 className="mb-1.5 text-sm font-semibold text-ink/90">
                Mapped to the live catalog
              </h3>
              <p className="text-[13px] leading-relaxed text-ink-subtle">
                Every guide links to each matching{' '}
                <Link href="/catalog" className="text-accent underline decoration-accent/30 underline-offset-2 hover:text-accent">
                  catalog entry
                </Link>{' '}
                – sequence, mechanism, key research, and evidence tier – so you
                can move from indication overview to compound detail in one
                step, and back.
              </p>
            </div>
            <div className="rounded-2xl border border-hairline bg-fill p-5">
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                <BookOpenCheck className="h-4.5 w-4.5" strokeWidth={1.75} />
              </span>
              <h3 className="mb-1.5 text-sm font-semibold text-ink/90">
                Evidence, stated plainly
              </h3>
              <p className="text-[13px] leading-relaxed text-ink-subtle">
                Where a class is clinically validated, the guide says so; where
                the evidence is preclinical, it says that too. The standards
                behind those calls live on the{' '}
                <Link href="/methodology" className="text-accent underline decoration-accent/30 underline-offset-2 hover:text-accent">
                  methodology page
                </Link>
                .
              </p>
            </div>
          </div>
        </div>

        <LearnMore className="mx-auto mt-14 max-w-5xl" />

        <Toolkit className="mx-auto mt-14 max-w-5xl" />

        {/* Clinical trials — the pipeline behind the research areas */}
        <Link
          href="/trials"
          className="group mx-auto mt-14 flex max-w-5xl items-center gap-4 rounded-2xl border border-hairline bg-fill p-5 transition-all hover:-translate-y-0.5 hover:border-accent/25 hover:bg-fill-strong"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
            <Activity className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-ink/90">Track the clinical pipeline</h2>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-subtle">
              See which peptides are in active human trials — live intelligence from ClinicalTrials.gov.
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-accent transition-transform group-hover:translate-x-0.5">
            Clinical Trials
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        {/* ── Peptide Agent — for questions the guides don't answer ── */}
        <AgentPrompt
          className="mx-auto mt-14 max-w-5xl"
          heading="Still have a question the guides don’t answer?"
          subhead="Ask the Peptide Agent – citation-backed answers grounded in PubMed, PubChem, and ClinicalTrials.gov, aware of every research area and catalog entry on this site."
        />

        <div className="mx-auto mt-14 max-w-5xl rounded-xl border border-amber-500/15 bg-amber-500/[0.04] px-4 py-3">
          <p className="text-[11px] leading-relaxed text-amber-400">
            <span className="font-semibold text-amber-400">
              Research use only.
            </span>{' '}
            These guides are educational references, not medical advice, dosing
            protocols, or offers for sale. Independent validation required for
            any experimental use.
          </p>
        </div>
      </section>
    </div>
  )
}
