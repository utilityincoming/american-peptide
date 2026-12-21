import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { breadcrumbJsonLd } from '@/lib/schema'
import { ArrowLeft, ArrowRight, BookText, FlaskConical } from 'lucide-react'
import { getPeptideBySlug } from '@/lib/peptides'
import { getResearchAreaBySlug } from '@/lib/research-areas'
import {
  GLOSSARY,
  GLOSSARY_CATEGORY_BY_ID,
  getGlossaryTerm,
  resolveRelatedTerms,
} from '@/lib/glossary'
import {
  getCatalogUsages,
  glossarySources,
  getExtendedParagraphs,
  isGlossaryTermIndexable,
} from '@/lib/glossary-usage'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'
import { fitTitle } from '@/lib/page-meta'

const SITE = 'https://americanpeptide.com'

const searchTitles: Partial<Record<string, string>> = {
  pegylation: 'What Does PEGylated Mean? PEGylation',
  'clinical-phase': 'Clinical Trial Phases 1 to 4 Explained',
  endpoint: 'Primary and Secondary Trial Endpoints',
  'randomized-controlled-trial': 'What Is a Randomized Controlled Trial?',
  placebo: 'What Is a Placebo Group?',
  'double-blind': 'What Is a Double-Blind Study?',
  'adverse-event': 'Adverse Events · Serious vs. Severe',
  'lipid-metabolism': 'Lipid Metabolism and Blood Lipid Tests',
  'blood-brain-barrier': 'How the Blood–Brain Barrier Works',
  fibroblast: 'What Fibroblasts Do in Wound Healing',
  telomere: 'Telomeres, Cell Division and Aging',
}

interface RouteParams {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return GLOSSARY.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({
  params,
}: RouteParams): Promise<Metadata> {
  const { slug } = await params
  const term = getGlossaryTerm(slug)
  if (!term) return { title: 'Not Found' }

  const title = searchTitles[slug] ?? `${term.term} — Peptide Glossary`
  const url = `${SITE}/glossary/${term.slug}`
  return {
    title: fitTitle(title),
    description: term.short,
    alternates: { canonical: url },
    openGraph: { images: [SITE_SHARE_IMAGE], title, description: term.short, url, type: 'article' },
    // A term with no written explainer yet is a two-sentence page: keep it
    // reachable but out of the index (and the sitemap) until it is expanded.
    ...(isGlossaryTermIndexable(term) ? {} : { robots: { index: false, follow: true } }),
  }
}

export default async function GlossaryTermPage({ params }: RouteParams) {
  const { slug } = await params
  const term = getGlossaryTerm(slug)
  if (!term) notFound()

  const url = `${SITE}/glossary/${term.slug}`
  const categoryMeta = GLOSSARY_CATEGORY_BY_ID[term.category]
  const relatedTerms = resolveRelatedTerms(term)
  const extended = getExtendedParagraphs(term)
  const usages = getCatalogUsages(term)
  const sources = glossarySources[slug]

  // Resolve cross-links defensively — unknown slugs simply drop out.
  const relatedPeptides = (term.relatedPeptides ?? [])
    .map((s) => getPeptideBySlug(s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
  const relatedAreas = (term.relatedAreas ?? [])
    .map((s) => getResearchAreaBySlug(s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))

  const definedTermLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: term.term,
    description: term.definition,
    url,
    ...(term.aliases?.length ? { alternateName: term.aliases } : {}),
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: 'Peptide Research Glossary',
      url: `${SITE}/glossary`,
    },
  }

  const breadcrumbLd = breadcrumbJsonLd([
    { name: 'Glossary', path: '/glossary' },
    { name: term.term, path: `/glossary/${term.slug}` },
  ])

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* ── Breadcrumb ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link
          href="/glossary"
          className="flex items-center gap-1.5 text-sm text-ink-subtle transition-colors hover:text-ink"
        >
          <BookText className="h-4 w-4" />
          Glossary
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">{term.term}</span>
      </header>

      {/* ── Definition ── */}
      <section className="px-6 py-12 md:px-10">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/glossary"
            className="mb-6 inline-flex items-center gap-1.5 text-xs text-ink-subtle transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All terms
          </Link>

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-hairline bg-fill px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink-subtle">
              {categoryMeta.label}
            </span>
            {term.abbr && term.abbr !== term.term && (
              <span className="rounded-md border border-accent/25 bg-accent/[0.08] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                {term.abbr}
              </span>
            )}
          </div>

          <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">
            {term.term}
          </h1>

          {term.aliases && term.aliases.length > 0 && (
            <p className="mb-5 text-sm text-ink-subtle">
              Also called {term.aliases.join(' · ')}
            </p>
          )}

          <p className="text-lg leading-relaxed text-ink/75">
            {term.definition}
          </p>

          {term.tool && (
            <Link className="mt-4 inline-block text-accent underline" href={term.tool.href}>{term.tool.label}</Link>
          )}

          {extended.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-3 text-xl font-semibold tracking-tight">
                {term.term} in more depth
              </h2>
              <div className="space-y-4 text-base leading-relaxed text-ink-muted">
                {extended.map((p) => (
                  <p key={p.slice(0, 32)}>{p}</p>
                ))}
              </div>
            </div>
          )}

          {sources && (
            <section className="mt-8 border-t border-hairline pt-5">
              <h2 className="text-lg font-semibold">Sources and further reading</h2>
              <ul className="mt-2 space-y-2 text-sm">
                {sources.map(({ href, label }) => (
                  <li key={href}><a href={href} className="text-accent underline underline-offset-4">{label}</a></li>
                ))}
              </ul>
            </section>
          )}

          {usages.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-1 text-xl font-semibold tracking-tight">
                In the catalog
              </h2>
              <p className="mb-4 text-sm text-ink-subtle">
                How {term.term} comes up in compound monographs.
              </p>
              <ul className="space-y-3">
                {usages.map((u) => (
                  <li key={u.slug} className="rounded-xl border border-hairline bg-fill p-4">
                    <blockquote className="text-sm leading-relaxed text-ink-muted">
                      {u.sentence}
                    </blockquote>
                    <Link
                      href={`/catalog/${u.slug}`}
                      className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      {u.name} monograph
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Related glossary terms */}
          {relatedTerms.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Related terms
              </h2>
              <dl className="divide-y divide-hairline rounded-xl border border-hairline">
                {relatedTerms.map((r) => (
                  <div key={r.slug} className="px-4 py-3">
                    <dt>
                      <Link
                        href={`/glossary/${r.slug}`}
                        className="text-sm font-medium text-ink transition-colors hover:text-accent"
                      >
                        {r.term}
                      </Link>
                    </dt>
                    <dd className="mt-0.5 text-sm text-ink-subtle">{r.short}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Cross-links into research areas */}
          {relatedAreas.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Research guides
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {relatedAreas.map((a) => (
                  <Link
                    key={a.slug}
                    href={`/research-areas/${a.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fill px-3 py-1 text-xs text-ink-subtle transition-colors hover:border-accent/30 hover:text-accent"
                  >
                    <FlaskConical className="h-3 w-3 text-accent" />
                    {a.label}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Cross-links into catalog peptides */}
          {relatedPeptides.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Related peptides
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {relatedPeptides.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/catalog/${p.slug}`}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-hairline bg-fill p-3 transition-colors hover:border-accent/25 hover:bg-fill-strong"
                  >
                    <span className="truncate text-sm font-medium">{p.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-10 rounded-xl border border-amber-500/15 bg-amber-500/[0.04] px-4 py-3">
            <p className="text-[11px] leading-relaxed text-amber-400">
              <span className="font-semibold text-amber-400">
                Research use only.
              </span>{' '}
              This definition is an educational reference, not medical advice or
              dosing guidance.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
