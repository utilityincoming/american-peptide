import StudyLinks from '@/components/StudyLinks'
import StudyCorrection from '@/components/StudyCorrection'
import { comparisonHref } from '@/lib/comparison-ids'
import { RESEARCH_AREAS, getAreasForPeptide } from '@/lib/research-areas'
import ComparisonEvidence from '@/components/ComparisonEvidence'
import { ReceptorComparison, ReceptorPanel } from '@/components/graphics/IncretinFigures'
import { StructureDiagram } from '@/components/graphics/StructureDiagram'
import { incretins } from '@/lib/incretins'
import { ComparisonVials } from '@/components/graphics/ResearchVial'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { breadcrumbJsonLd, freshnessProps, WEBSITE_ID } from '@/lib/schema'
import { ArrowRight, ShieldCheck, FlaskConical } from 'lucide-react'
import { COMPARISONS, getComparison, comparisonsFor } from '@/lib/comparisons'
import { getPeptideBySlug } from '@/lib/peptides'
import { getPubchemVerification } from '@/lib/verification'
import { catalogVerification } from '@/lib/catalog-verification'
import EvidenceContext from '@/components/EvidenceContext'
import AgentPrompt from '@/components/AgentPrompt'
import LastUpdated from '@/components/LastUpdated'
import { fitTitle } from '@/lib/page-meta'

const SITE = 'https://americanpeptide.com'
const A = 'var(--hue-green)'
const B = 'var(--accent-indigo)'

interface RouteParams {
  params: Promise<{ pair: string }>
}

export function generateStaticParams() {
  return COMPARISONS.map((c) => ({ pair: c.slug }))
}

// Only the comparisons we've authored resolve here — any other /compare/* 404s.
export const dynamicParams = false

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const { pair } = await params
  const c = getComparison(pair)
  if (!c) return { title: 'Not Found' }
  const url = `${SITE}/compare/${c.slug}`
  const title = c.metaTitle
  return {
    title: fitTitle(title),
    description: c.metaDescription,
    keywords: c.keywords,
    alternates: { canonical: url },
    openGraph: {
      images: [{ url: `${url}/opengraph-image`, width: 1200, height: 630, alt: `${c.aName} vs ${c.bName} — research comparison` }],
      title,
      description: c.metaDescription,
      url,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: c.metaDescription,
    },
  }
}

function VerifiedLine({ slug, name }: { slug?: string; name: string }) {
  if (!slug) return null
  const v = getPubchemVerification(slug)
  const peptide = getPeptideBySlug(slug)
  if (!v && !peptide) return null
  const differentForm = v?.molecularFormula && peptide?.molecularFormula &&
    v.molecularFormula !== peptide.molecularFormula
  const verified = catalogVerification(peptide)
  return (
    <div className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-subtle">
      <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-subtle" strokeWidth={1.75} />
      <span>
        <span className="text-ink/75">{name}</span>
        {peptide?.molecularFormula ? <> · {peptide.molecularFormula}</> : null}
        {peptide?.molecularWeight ? <> · {peptide.molecularWeight.toLocaleString()} Da</> : null}
        {v && (verified || differentForm) ? (
          <>
            {' · '}
            <a
              href={`https://pubchem.ncbi.nlm.nih.gov/compound/${v.cid}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-accent hover:underline"
            >
              {verified && <><ShieldCheck className="h-3 w-3" /> verified · </>}
              PubChem CID {v.cid}{differentForm && ' (different form)'}
            </a>
          </>
        ) : null}
      </span>
    </div>
  )
}

export default async function ComparePage({ params }: RouteParams) {
  const { pair } = await params
  const c = getComparison(pair)
  if (!c) notFound()

  const sharedAreas = [c.aSlug, c.bSlug].map(slug => {
    const peptide = slug && getPeptideBySlug(slug)
    return peptide ? getAreasForPeptide(peptide) : []
  })
  const areas = RESEARCH_AREAS.filter(area =>
    c.relatedAreas?.includes(area.slug) || sharedAreas.every(group => group.includes(area)),
  )
  const url = `${SITE}/compare/${c.slug}`
  const shared = comparisonsFor([c.aSlug, c.bSlug].filter((s): s is string => !!s))
  const nearby = [...new Set([...shared, ...COMPARISONS.filter(g => g.breadcrumb.href === c.breadcrumb.href)])]
    .filter(g => g.slug !== c.slug).slice(0, 3)
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    headline: `${c.aName} vs ${c.bName}: ${c.headline}`,
    description: c.metaDescription,
    url,
    isPartOf: { '@id': WEBSITE_ID },
    ...freshnessProps(c.updated),
    ...(c.about ? { about: c.about.map((d) => ({ '@type': 'MolecularEntity', ...d })) } : {}),
    audience: { '@type': 'Audience', audienceType: 'Researchers' },
  }
  const breadcrumbLd = breadcrumbJsonLd([
    { name: c.breadcrumb.label, path: c.breadcrumb.href },
    { name: `${c.aName} vs ${c.bName}`, path: `/compare/${c.slug}` },
  ])
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  const peptideSlugs = [c.aSlug, c.bSlug].filter((s): s is string => Boolean(s))

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* Breadcrumb */}
      <header className="flex flex-wrap items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href={c.breadcrumb.href} className="text-sm text-ink-subtle transition-colors hover:text-ink">
          {c.breadcrumb.label}
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">
          {c.aName} vs {c.bName}
        </span>
      </header>

      {/* Hero */}
      <section className="atlantic-band relative overflow-hidden border-b border-hairline px-6 py-16 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(126,224,181,0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative mx-auto max-w-4xl">
          <div className="mb-5 flex flex-wrap gap-2">
            <span
              className="inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-medium"
              style={{ borderColor: `color-mix(in srgb, ${A} 25%, transparent)`, background: `color-mix(in srgb, ${A} 8%, transparent)`, color: A }}
            >
              {c.aName} · {c.aPill}
            </span>
            <span className="self-center text-ink-muted">{' vs '}</span>
            <span
              className="inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-medium"
              style={{ borderColor: `color-mix(in srgb, ${B} 25%, transparent)`, background: `color-mix(in srgb, ${B} 8%, transparent)`, color: B }}
            >
              {c.bName} · {c.bPill}
            </span>
          </div>
          <div className="mb-4 grid items-center gap-4 md:grid-cols-[3fr_2fr]">
            <h1 className="min-w-0 wrap-anywhere font-serif text-4xl font-semibold leading-[1.1] tracking-tight md:text-5xl">
              {c.aName.trim()} vs {c.bName.trim()}{' '}
              <span className="block text-2xl font-normal text-ink-muted md:text-3xl">{c.headline.trim()}</span>
            </h1>
            <ComparisonVials compounds={[
              { name: c.aName, slug: c.aSlug ?? c.slug + '-a' },
              { name: c.bName, slug: c.bSlug ?? c.slug + '-b' },
            ]} />
          </div>
          <LastUpdated date={c.updated} className="mb-4 text-[11px] text-ink-muted" />
          {c.intro.map((p, i) => (
            <p key={i} className="max-w-2xl text-sm leading-relaxed text-ink-muted md:text-base">
              {p}
            </p>
          ))}
          <p className="mt-3 text-xs text-ink-muted">
            Research reference only. Not medical advice, prescribing guidance, or a product recommendation.
          </p>
          <nav aria-label="Related research" className="mt-5 flex flex-wrap gap-2 text-xs">
            {c.aSlug && (
              <Link href={`/catalog/${c.aSlug}`} className="rounded-full border border-accent/30 px-3 py-1 text-accent">
                {c.aName} monograph
              </Link>
            )}
            {c.bSlug && (
              <Link href={`/catalog/${c.bSlug}`} className="rounded-full border border-accent/30 px-3 py-1 text-accent">
                {c.bName} monograph
              </Link>
            )}
            {c.aSlug && c.bSlug && (
              <Link href={comparisonHref([c.aSlug, c.bSlug])} className="reference-link">Compare evidence side by side</Link>
            )}
            {areas.map(({ slug, label }) => (
              <Link key={slug} href={`/research-areas/${slug}`} className="rounded-full border border-hairline px-3 py-1 text-ink/70 hover:text-accent">
                {label} research guide
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-6 py-12 md:px-10">
        <div className="grid gap-16 lg:grid-cols-[1fr_280px]">
          {/* Main column */}
          <div className="min-w-0 space-y-16">
            {/* At a glance */}
            <section>
              <h2 className="mb-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">At a glance</h2>
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="At a glance">
                <table className="w-full text-sm wrap-anywhere sm:min-w-[480px]">
                  <ComparisonHeader a={c.aName} b={c.bName} />
                  <tbody className="divide-y divide-hairline">
                    {c.atAGlance.map((row) => (
                      <tr key={row.dim} className="hover:bg-fill">
                        <td className="py-3 pr-3 text-xs sm:pr-6 font-medium text-ink-subtle">{row.dim}</td>
                        <td className="w-[37%] py-3 pr-3 text-sm text-ink/70 sm:w-auto sm:pr-6">{row.a}</td>
                        <td className="w-[37%] py-3 text-sm text-ink/70 sm:w-auto">{row.b}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {c.aSlug && c.bSlug && <StudyLinks slugs={[c.aSlug, c.bSlug]} />}
            {c.aSlug && c.bSlug && <ComparisonEvidence slugs={[c.aSlug, c.bSlug]} />}

            {c.incretinFigures && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{c.incretinFigures}</h2>
                <ReceptorComparison>
                  <div className="mt-3 grid divide-y divide-hairline border-t-2 border-ink bg-panel md:grid-cols-3 md:divide-x md:divide-y-0">
                    {incretins.map(compound => (
                      <div key={compound.slug} className="px-2 py-4">
                        <p className="font-serif text-xl font-semibold">{compound.name}</p>
                        <ReceptorPanel compound={compound} />
                      </div>
                    ))}
                  </div>
                </ReceptorComparison>
              </section>
            )}

            {/* Column sections (mechanisms) */}
            {c.columnSections?.map((sec) => (
              <section key={sec.title}>
                <h2 className="mb-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">{sec.title}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {sec.columns.map((col) => {
                    const accent = col.accent === 'a' ? A : col.accent === 'b' ? B : 'var(--hue-slate)'
                    return (
                      <div key={col.heading} className="rounded-2xl border border-hairline bg-fill p-5">
                        <h3 className="mb-3 text-sm font-semibold" style={{ color: accent }}>{col.heading}</h3>
                        <ul className="space-y-2 text-[13px] leading-relaxed text-ink/60">
                          {col.points.map((pt, i) => (
                            <li key={i} className="flex gap-2">
                              <span style={{ color: accent }}>·</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}

            {/* Prose sections */}
            {c.proseSections?.map((sec) => (
              <section key={sec.title}>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">{sec.title}</h2>
                <div className="space-y-4 text-sm leading-relaxed text-ink/65">
                  {sec.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            ))}

            {/* Trials */}
            {c.trials && c.trials.length > 0 && (
              <section>
                <h2 className="mb-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Key clinical trials</h2>
                <div className="space-y-3">
                  {c.trials.map((t) => (
                    <div key={t.name} className="rounded-xl border border-hairline bg-fill p-4">
                      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-ink/85">{t.name}</span>
                        <span className="text-xs text-ink-subtle">{t.arm}</span>
                      </div>
                      {!c.incretinFigures && !t.pmid && <p className="text-sm text-ink/70">{t.result}</p>}
                      <p className="mt-1 text-xs text-ink-subtle">
                        {[t.endpoint, t.n ? `n=${t.n}` : null, t.duration].filter(Boolean).join(' · ')}
                        {(c.incretinFigures || t.pmid) && <span className="text-sm text-ink/70"> — {t.result}</span>}
                        {t.pmid && <a className="ml-2 text-accent underline" href={`https://pubmed.ncbi.nlm.nih.gov/${t.pmid}/`}>PMID {t.pmid}</a>}
                        {t.note && (c.incretinFigures || t.pmid ? <span className="mt-1 block">{t.note}</span> : ` — ${t.note}`)}
                      </p>
                      {t.pmid && <StudyCorrection pmid={t.pmid} />}
                      {t.estimatesHref && (
                        <Link href={t.estimatesHref} className="mt-2 inline-block text-sm text-accent underline underline-offset-2">
                          Why estimates differ in {t.name}
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Extra tables (synthesis) */}
            {c.tables?.map((tbl) => (
              <section key={tbl.title}>
                <h2 className="mb-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">{tbl.title}</h2>
                {c.incretinFigures && (
                  <div className="mb-5 grid min-w-0 items-start gap-4 sm:grid-cols-2">
                    {[c.aSlug, c.bSlug].map(slug => {
                      const compound = slug && getPeptideBySlug(slug)
                      if (!compound) return null
                      return (
                        <div key={slug} className="min-w-0">
                          <h3 className="mb-2 text-sm font-medium">{compound.name}</h3>
                          <StructureDiagram name={compound.name} formula={compound.molecularFormula}
                            mass={compound.molecularWeight?.toString() ?? null} sequence={compound.sequence} />
                        </div>
                      )
                    })}
                  </div>
                )}
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={tbl.title}>
                  <table className="w-full min-w-[480px] text-sm">
                    <ComparisonHeader a={c.aName} b={c.bName} />
                    <tbody className="divide-y divide-hairline">
                      {tbl.rows.map((row) => (
                        <tr key={row.dim} className="hover:bg-fill">
                          <td className="w-40 py-3 pr-6 text-xs font-medium text-ink-subtle">{row.dim}</td>
                          <td className="py-3 pr-6 text-sm text-ink/70">{row.a}</td>
                          <td className="py-3 text-sm text-ink/70">{row.b}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {tbl.note && <p className="mt-3 text-xs text-ink-subtle">{tbl.note}</p>}
              </section>
            ))}

            {/* Verdict */}
            {c.verdict && (
              <section className="rounded-2xl border border-accent/15 bg-accent/[0.04] p-6">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-accent">{c.verdict.title}</h2>
                <div className="space-y-3 text-sm leading-relaxed text-ink/70">
                  {c.verdict.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            )}

            {/* FAQ */}
            {c.faqs.length > 0 && (
              <section>
                <h2 className="mb-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Frequently asked questions</h2>
                <div className="space-y-3">
                  {c.faqs.map((f) => (
                    <details
                      key={f.q}
                      className="group rounded-xl border border-hairline bg-fill p-5 [&_summary::-webkit-details-marker]:hidden"
                    >
                      <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-ink/85">
                        {f.q}
                        <span className="text-ink-subtle transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-3 text-sm leading-relaxed text-ink-subtle">{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {c.sources && (
              <section>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Sources</h2>
                <ul className="space-y-2 text-sm leading-relaxed">
                  {c.sources.map((s) => (
                    <li key={s.url}>
                      <a className="text-accent underline underline-offset-2" href={s.url}>{s.label}</a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <AgentPrompt
              context={{ kind: 'comparison', slug: c.slug }}
              heading={`Ask the Agent: ${c.aName} vs ${c.bName}`}
              subhead={`Mechanism, evidence, and trade-offs between ${c.aName} and ${c.bName} — citation-backed answers grounded in PubMed, PubChem, and ClinicalTrials.gov.`}
              examples={[
                `How do ${c.aName} and ${c.bName} differ in mechanism?`,
                `Which has stronger clinical evidence, ${c.aName} or ${c.bName}?`,
                `What are the trade-offs between ${c.aName} and ${c.bName}?`,
              ]}
            />
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Verified provenance */}
            {peptideSlugs.length > 0 && (
              <div className="rounded-2xl border border-hairline bg-fill p-5">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Compound identity</h3>
                <div className="space-y-3">
                  <VerifiedLine slug={c.aSlug} name={c.aName} />
                  <VerifiedLine slug={c.bSlug} name={c.bName} />
                </div>
                <div className="mt-4 flex flex-col gap-1.5 border-t border-hairline pt-3 text-[13px]">
                  {c.aSlug && (
                    <Link href={`/catalog/${c.aSlug}`} className="inline-flex items-center gap-1 text-accent hover:underline">
                      {c.aName} in catalog <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                  {c.bSlug && (
                    <Link href={`/catalog/${c.bSlug}`} className="inline-flex items-center gap-1 text-accent hover:underline">
                      {c.bName} in catalog <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* Contextual education */}
            <EvidenceContext
              peptideSlugs={peptideSlugs}
              areaSlugs={c.relatedAreas}
              moreLinks={[
                ...nearby.map(g => ({ href: '/compare/' + g.slug, label: g.aName + ' vs ' + g.bName })),
                { href: '/comparison-guides', label: 'All comparison guides' },
              ]}
            />
          </aside>
        </div>
      </div>
    </div>
  )
}

function ComparisonHeader({ a, b }: { a: string; b: string }) {
  return (
    <thead>
      <tr className="border-b border-hairline text-left text-xs">
        <th scope="col" className="w-40 pb-3 pr-6 font-medium text-ink-subtle">Dimension</th>
        <th scope="col" className="pb-3 pr-6 font-medium" style={{ color: A }}>{a}</th>
        <th scope="col" className="pb-3 font-medium" style={{ color: B }}>{b}</th>
      </tr>
    </thead>
  )
}
