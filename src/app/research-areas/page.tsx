import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Activity, BookOpenCheck, Compass, FlaskConical, Layers, Route } from 'lucide-react'
import { RESEARCH_AREAS, RESEARCH_AREAS_MAPPED_COUNT, getPeptidesForArea } from '@/lib/research-areas'
import Toolkit from '@/components/Toolkit'
import LearnMore from '@/components/LearnMore'
import AgentPrompt from '@/components/AgentPrompt'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'

export const metadata: Metadata = {
  title: 'Peptide Research Areas — Indication Guide',
  description:
    'Browse research peptides by what they’re studied for — weight loss, wound healing, cognition, longevity, growth hormone, immune modulation, and more. Mechanism, references, and catalog entries for each indication.',
  alternates: { canonical: `${SITE}/research-areas` },
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: 'Peptide Research Areas — Indication Guide',
    description:
      'Browse research peptides by indication: weight loss, wound healing, cognition, longevity, growth hormone, immune modulation, and more.',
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

      {/* ── Breadcrumb ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <Compass className="h-4 w-4 text-accent" />
          Research areas
        </span>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden border-b border-hairline px-6 py-16 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(126,224,181,0.10) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative mx-auto max-w-5xl">
          <h1 className="mb-4 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
            Browse peptides by{' '}
            <span className="bg-gradient-to-r from-[var(--hue-green)] via-[var(--hue-mint)] to-[var(--hue-green)] bg-clip-text text-transparent">
              research area
            </span>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-subtle md:text-lg">
            Where the catalog organizes peptides by mechanism, these guides
            organize them by what they’re studied for — the indication or
            use case. Each area covers the underlying biology, the peptide
            classes involved, and links to every matching catalog entry.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-ink-subtle">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-accent" />
              {areas.length} research areas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FlaskConical className="h-3.5 w-3.5 text-accent" />
              {totalEntries} catalog entries mapped
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpenCheck className="h-3.5 w-3.5 text-accent" />
              Indication-level FAQs on every guide
            </span>
          </div>
        </div>
      </section>

      {/* ── Grid ── */}
      <section className="px-6 py-12 md:px-10">
        <h2 className="mx-auto mb-5 max-w-5xl text-lg font-semibold tracking-tight md:text-xl">
          Browse by indication
        </h2>
        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map(({ area, count, preview }) => (
            <Link
              key={area.slug}
              href={`/research-areas/${area.slug}`}
              className="group flex flex-col rounded-2xl border border-hairline bg-fill p-5 transition-all duration-300 hover:-translate-y-1 hover:border-accent/25 hover:bg-fill-strong hover:shadow-[0_18px_50px_-12px_rgba(126,224,181,0.12)]"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-subtle">
                  <FlaskConical className="h-3.5 w-3.5 text-accent" />
                  {count} peptide{count === 1 ? '' : 's'}
                </span>
              </div>
              <h3 className="mb-1.5 text-base font-semibold tracking-tight">
                {area.label}
              </h3>
              <p className="mb-3 line-clamp-2 flex-1 text-[13px] leading-relaxed text-ink-subtle">
                {area.tagline}
              </p>
              {preview.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {preview.map((p) => (
                    <span
                      key={p.slug}
                      className="rounded-full border border-hairline bg-fill px-2 py-0.5 text-[10.5px] text-ink-subtle"
                    >
                      {p.name}
                    </span>
                  ))}
                  {count > preview.length && (
                    <span className="rounded-full px-1 py-0.5 text-[10.5px] text-ink-subtle">
                      +{count - preview.length} more
                    </span>
                  )}
                </div>
              )}
              <span className="flex items-center gap-1 text-[11px] text-accent transition-colors group-hover:text-accent">
                Read guide
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        {/* ── How the index works — editorial substance ── */}
        <div className="mx-auto mt-16 max-w-5xl">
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
