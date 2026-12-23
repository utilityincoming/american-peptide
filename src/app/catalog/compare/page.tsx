import { DiscoveryView } from '@/components/DiscoveryAnalytics'
import citationPapers from '@/app/research/citations/featured.json'
import StudyLinks from '@/components/StudyLinks'
import PairPicker from './PairPicker'
import DirectoryArt from '@/components/DirectoryArt'
import DiscoveryControls from '@/components/DiscoveryControls'
import { discoveryKeys, discoveryQuery, discoveryValues, matchesDiscovery } from '@/lib/catalog-discovery'
import { discoveryRecord } from '@/lib/discovery-record'
import { RESEARCH_AREAS } from '@/lib/research-areas'
import AtlasComparison, { illustratedPair } from '@/components/AtlasComparison'
import ComparisonEvidence from '@/components/ComparisonEvidence'
import SaveResearch from '@/components/SaveResearch'
import { ComparisonVials } from '@/components/graphics/ResearchVial'
import { guidePaths, curatedPairHref } from '@/lib/comparisons'
import { catalogSequence, toolHref } from '@/lib/tool-handoff'
import CompareBiophysicsPanel from '@/components/CompareBiophysicsPanel'
import ComparisonProfiles from '@/components/ComparisonProfiles'
import type { Metadata } from 'next'
import { mapHref, mapSlugs } from '@/lib/map-comparison'
import { MAX_COMPARE, parseComparisonIds, comparisonHref } from '@/lib/comparison-ids'
import ComparisonGuides from '@/components/ComparisonGuides'
import { COMPARE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import { breadcrumbJsonLd } from '@/lib/schema'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Minus } from 'lucide-react'
import {
  PEPTIDES,
  LISTED_PEPTIDES,
  CATEGORIES,
  getPeptideBySlug,
  SYNTHESIS_DIFFICULTY_LABEL,
  type Peptide,
} from '@/lib/peptides'
import { CATALOG_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'
interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const catalogSlugs = new Set(PEPTIDES.map(p => p.slug))

function resolvePeptides(raw: string | string[] | undefined): Peptide[] {
  return parseComparisonIds(raw, catalogSlugs)
    .map(getPeptideBySlug)
    .filter((entry): entry is Peptide => Boolean(entry))
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { ids } = await searchParams
  const peptides = resolvePeptides(ids)
  if (peptides.length < 2) {
    const title = 'Peptide Comparison Tool & Study Guides'
    const description = COMPARE.description
    return {
      title,
      description,
      alternates: { canonical: `${SITE}${COMPARE.href}` },
      openGraph: {
        images: [CATALOG_SHARE_IMAGE],
        title,
        description,
        url: `${SITE}${COMPARE.href}`,
        type: 'website',
      },
    }
  }
  const names = peptides.map((p) => p.name).join(' vs ')
  const title = `${names} — Catalog Comparison`
  const description = `Side-by-side comparison of ${names}: sequence, molecular weight, mechanism, synthesis difficulty, FDA status, and PubChem identifiers.`
  const selected = peptides.map(p => p.slug)
  const guide = curatedPairHref(selected)
  const url = SITE + (guide ?? comparisonHref(selected))
  return {
    title,
    description,
    // Keep arbitrary user selections out of the index. Curated pairs
    // consolidate into their editorial guide through the canonical link.
    ...(!guide && { robots: { index: false, follow: true } }),
    alternates: { canonical: url },
    openGraph: { images: [CATALOG_SHARE_IMAGE], title, description, url, type: 'website' },
  }
}

export default async function ComparePage({ searchParams }: Props) {
  const params = await searchParams
  const peptides = resolvePeptides(params.ids)
  const filters = new URLSearchParams()
  for (const key of discoveryKeys) {
    const value = params[key]
    if (typeof value === 'string') filters.set(key, value)
  }
  const discovery = discoveryQuery(filters)
  const catalog = discovery ? '/catalog?' + discovery : '/catalog'
  const selectedSlugs = peptides.map(p => p.slug)
  const pair = illustratedPair(selectedSlugs)
  const guide = curatedPairHref(selectedSlugs)
  const itemListLd =
    peptides.length >= 2
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: `Compare: ${peptides.map((p) => p.name).join(' vs ')}`,
          itemListElement: peptides.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: p.name,
            url: `${SITE}/catalog/${p.slug}`,
          })),
        }
      : null

  const breadcrumbLd = breadcrumbJsonLd([
    { name: 'Catalog', path: '/catalog' },
    { name: COMPARE.label, path: COMPARE.href },
  ])
  const workspaceParams = new URLSearchParams({ tool: 'compare' })
  if (peptides.length) workspaceParams.set('ids', peptides.map((p) => p.slug).join(','))

  return (
    <div className="min-h-screen bg-surface text-ink">
      {peptides.length >= 2 && <DiscoveryView key={selectedSlugs.join(',')} action="comparison_completed" />}
      {itemListLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <header className="flex items-center gap-2 border-b border-hairline directory-inset py-3">
        <Link
          href={catalog}
          className="text-sm text-ink-subtle transition-colors hover:text-ink"
        >
          Catalog
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">{COMPARE.label}</span>
      </header>

      <section className="directory-band comparison-intro">
        {peptides.length < 2 && <DirectoryArt variant="compare" />}
        <div className={!pair && peptides.length === 2 ? 'grid items-center gap-5 md:grid-cols-[3fr_2fr]' : ''}>
          <div className={peptides.length < 2 ? 'md:max-w-[64%]' : ''}>
            <p className="directory-label">{peptides.length < 2 ? 'Comparison workspace' : 'Catalog comparison'}</p>
            <h1 className="wrap-anywhere">
              {pair ? <>{pair[0].name} <em className="text-[.75em] text-[var(--crest-coral)]">vs</em> {pair[1].name}</> : COMPARE.label}
            </h1>
            {peptides.length < 2 && (
              <p className="leading-relaxed text-ink-muted">
                Choose two compounds to compare their structures, mechanisms and approval status. Open a comparison guide to see which findings come from human trials, animal studies or laboratory experiments.
              </p>
            )}
            <div className="comparison-links">
              {peptides.length >= 2 && (
                <>
                  <SaveResearch
                    kind="comparison"
                    title={peptides.map((p) => p.name).join(' vs ')}
                    value={peptides.map((p) => p.slug).join(',')}
                  />
                  {guide && <Link className="font-semibold" href={guide}>Read the evidence guide →</Link>}
                  <Link href="#comparison-evidence">Evidence and US status</Link>
                  <Link href="#comparison-attributes">Full comparison</Link>
                  <Link href="#find-compounds">Find another compound</Link>
                </>
              )}
              {selectedSlugs.length === 2 && selectedSlugs.every(slug => mapSlugs.has(slug)) && (
                <Link href={mapHref(selectedSlugs)}>Compare molecular maps</Link>
              )}
              <details className="open:basis-full">
                <summary className="min-h-11 cursor-pointer content-center">More options</summary>
                <p className="mb-3 max-w-2xl leading-relaxed text-ink-muted">
                  Side-by-side reference for sequence, molecular weight, mechanism,
                  synthesis difficulty, and approval status. Add or remove peptides
                  from the <Link className="underline" href={catalog}>catalog</Link>.
                </p>
                <Link className="mr-5 inline-flex min-h-11" href="/comparison-guides">Comparison Guides</Link>
                <Link className="inline-flex min-h-11" href={`${RESEARCH_WORKSPACE.href}?${workspaceParams}`}>Sequence Alignment &amp; Exports</Link>
              </details>
            </div>
          </div>
          {!pair && peptides.length === 2 && <ComparisonVials compounds={peptides} />}
        </div>
      </section>

      {peptides.length < 2 ? (
        <section className="directory-inset py-6 md:py-8">
          <h2 className="font-serif text-3xl tracking-tight">Choose a pair</h2>
          <PairPicker
            key={selectedSlugs[0] ?? 'empty'}
            guides={guidePaths}
            initial={selectedSlugs[0]}
            choices={LISTED_PEPTIDES.concat(peptides.filter(p => !LISTED_PEPTIDES.includes(p)))
              .map(({ slug, name }) => ({ slug, name }))
              .sort((a, b) => a.name.localeCompare(b.name))}
            discovery={discovery}
          />
          <Link href={catalog} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-accent">
            <ArrowLeft className="size-4" /> Back to catalog
          </Link>
        </section>
      ) : (
        <ComparisonGrid discovery={discovery} peptides={peptides} pair={pair} />
      )}
      <ComparisonGuides />
    </div>
  )
}

interface Row {
  label: string
  render: (p: Peptide) => React.ReactNode
}

const ROWS: Row[] = [
  {
    label: 'Aliases',
    render: (p) =>
      p.aliases && p.aliases.length > 0 ? (
        <span className="text-ink/75">{p.aliases.join(' · ')}</span>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'Categories',
    render: (p) => (
      <div className="flex flex-wrap gap-1">
        {p.categories.map((c) => (
          <Link
            key={c}
            href={`/catalog/category/${c}`}
            className="rounded-md border border-hairline bg-fill px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-ink-subtle transition-colors hover:border-accent/30 hover:text-accent"
          >
            {CATEGORIES.find((cm) => cm.id === c)?.label ?? c}
          </Link>
        ))}
      </div>
    ),
  },
  {
    label: 'Molecular weight',
    render: (p) =>
      p.molecularWeight ? (
        <span className="font-mono text-[13px] text-ink/80">
          {p.molecularWeight.toLocaleString()} Da
        </span>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'Molecular formula',
    render: (p) =>
      p.molecularFormula ? (
        <span className="font-mono text-[13px] text-ink/80">
          {p.molecularFormula}
        </span>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'Sequence',
    render: (p) =>
      p.sequence ? (
        <code className="block max-h-40 overflow-y-auto whitespace-pre-wrap break-all rounded-md border border-hairline bg-code px-2 py-1.5 font-mono text-[11px] leading-relaxed text-accent">
          {p.sequence}
        </code>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'Synthesis difficulty',
    render: (p) =>
      p.synthesisDifficulty ? (
        <Link
          href={`/catalog?difficulty=${p.synthesisDifficulty}`}
          title="Browse peptides by this synthesis difficulty"
          className="inline-flex items-center rounded-md border border-accent/25 bg-accent/[0.08] px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent transition-colors hover:border-accent/45"
        >
          {SYNTHESIS_DIFFICULTY_LABEL[p.synthesisDifficulty]}
        </Link>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'Synthetic features',
    render: (p) =>
      p.syntheticFeatures && p.syntheticFeatures.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {p.syntheticFeatures.map((f) => (
            <Link
              key={f}
              href={`/catalog?synthesis=${encodeURIComponent(f)}`}
              title={`Browse peptides with: ${f}`}
              className="rounded-md border border-hairline bg-fill px-1.5 py-0.5 text-[10.5px] font-medium text-ink/60 transition-colors hover:border-accent/30 hover:text-accent"
            >
              {f}
            </Link>
          ))}
        </div>
      ) : (
        <span className="text-[11px] text-ink-subtle">No notable modifications</span>
      ),
  },
  {
    label: 'Mechanism',
    render: (p) =>
      p.mechanism ? (
        <p className="text-[13px] leading-relaxed text-ink/70">
          {p.mechanism}
        </p>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'Research areas',
    render: (p) =>
      p.researchAreas && p.researchAreas.length > 0 ? (
        <ul className="space-y-0.5 text-[12px] text-ink/65">
          {p.researchAreas.map((a) => (
            <li key={a}>· {a}</li>
          ))}
        </ul>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'CAS',
    render: (p) =>
      p.cas ? (
        <span className="font-mono text-[12px] text-ink/75">{p.cas}</span>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'PubChem CID',
    render: (p) =>
      p.pubchemCid ? (
        <a
          href={`https://pubchem.ncbi.nlm.nih.gov/compound/${p.pubchemCid}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[12px] text-accent underline-offset-2 hover:underline"
        >
          {p.pubchemCid}
        </a>
      ) : (
        <Dash />
      ),
  },
  {
    label: 'UniProt',
    render: (p) =>
      p.uniprotId ? (
        <a
          href={`https://www.uniprot.org/uniprotkb/${p.uniprotId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[12px] text-accent underline-offset-2 hover:underline"
        >
          {p.uniprotId}
        </a>
      ) : (
        <Dash />
      ),
  },
]

function Dash() {
  return (
    <span className="inline-flex h-4 items-center text-ink-subtle">
      <Minus className="h-3 w-3" />
    </span>
  )
}

function ComparisonBrief({ peptides }: { peptides: Peptide[] }) {
  const guide = curatedPairHref(peptides.map(p => p.slug))
  const repair = guide === '/compare/bpc-157-vs-tb-500'
  const incretins = guide === '/compare/semaglutide-vs-tirzepatide'
  const notes: Record<string, string> = {
    'bpc-157': 'Animal study · Tendon strength and limb function after injury in rats.',
    'tb-500': 'Cell study · Gap closure in cultured fibroblasts exposed to the fragment or its breakdown products.',
    semaglutide: 'GLP-1 receptor agonist. Human trials include comparisons with placebo and tirzepatide.',
    tirzepatide: 'GIP and GLP-1 receptor agonist. SURMOUNT-5 compared it directly with semaglutide.',
  }

  return (
    <section aria-labelledby="brief-title" className="mb-7 border-b border-hairline pb-5">
      <h2 id="brief-title" className="font-serif text-2xl font-semibold">Key differences</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {peptides.map(p => (
          <article key={p.slug} className="min-w-0 rounded-xl border border-hairline bg-panel px-4 py-3 wrap-anywhere">
            <h3 className="font-serif text-xl">{p.name}</h3>
            <p className="mt-1 text-sm leading-relaxed">{repair || incretins ? notes[p.slug] : p.shortDescription}</p>
            <div className="flex flex-wrap gap-x-4 text-sm font-medium text-accent">
              <Link className="inline-flex min-h-11 items-center hover:underline" href={'/catalog/' + p.slug + '#specification'}>Structure and sources</Link>
              <Link className="inline-flex min-h-11 items-center hover:underline" href={Object.hasOwn(citationPapers, p.slug) ? '/research/citations?compound=' + p.slug : '/catalog/' + p.slug + '#references'}>Citations</Link>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted">
        <strong className="text-ink">Study limits. </strong>
        {repair ? 'These experiments measured different outcomes. Neither tested healing in humans.'
          : incretins ? 'Compare outcomes within the same trial. Populations, follow-up and analysis methods differ across studies.'
          : 'The records below can describe different populations and endpoints. A registered trial alone does not show benefit.'}
      </p>
    </section>
  )
}

function ComparisonGrid({ peptides, pair, discovery }: {
  peptides: Peptide[]
  pair: ReturnType<typeof illustratedPair>
  discovery: string
}) {
  const selected = peptides.map(p => p.slug)
  const filters = discoveryValues(new URLSearchParams(discovery), RESEARCH_AREAS)
  const candidates = LISTED_PEPTIDES.map(p => ({ ...discoveryRecord(p), molecularWeight: p.molecularWeight, slug: p.slug, name: p.name }))
  const matches = candidates.filter(p => !selected.includes(p.slug) && matchesDiscovery(p, filters))
  const suffix = discovery ? '&' + discovery : ''
  const replacing = selected.length === MAX_COMPARE

  return (
    <>
      <section className="directory-inset py-5">
        <div className="mx-auto max-w-6xl">
          <ComparisonBrief peptides={peptides} />
          {pair && <AtlasComparison pair={pair} suffix={suffix} />}
          <ComparisonEvidence slugs={peptides.map(p => p.slug)} />
          <StudyLinks slugs={selected} />
          <h2 className="mt-10 mb-2 font-serif text-2xl font-semibold">Molecular profiles</h2>
          <p className="mb-3 text-xs text-ink-muted">Mass uses a logarithmic scale from 150 to 150,000 Da. Length is relative to the longest selected sequence. Hydropathy spans −4.5 to +4.5 across each listed backbone.</p>
          <ComparisonProfiles peptides={peptides.map(p => ({ ...p, floor: candidates.find(item => item.slug === p.slug)?.floor }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            {peptides.map(p => {
              const state = { compound: p.slug, mw: p.molecularWeight, seq: catalogSequence(p.sequence) }
              return <nav key={p.slug} aria-label={p.name + ' tools'} className="flex flex-wrap gap-3 text-sm">
                <strong>{p.name}</strong>
                <Link className="underline" href={toolHref('calculator', state)}>Calculator</Link>
                <Link className="underline" href={toolHref('coa', state)}>COA Decoder</Link>
                {state.seq && <Link className="underline" href={toolHref('forge', state)}>PeptideForge</Link>}
              </nav>
            })}
          </div>
          <CompareBiophysicsPanel entries={peptides.map(({name,slug,sequence})=>({name,slug,sequence}))} />
          <p className="mt-5 text-sm text-ink-muted md:hidden">Scroll across to compare compounds. The attribute column stays visible.</p>
          <div id="comparison-attributes" role="region" aria-label="Compound attributes" tabIndex={0} className="mt-3 scroll-mt-24 max-h-[72dvh] snap-x snap-mandatory scroll-pl-24 overflow-auto rounded-xl border border-hairline bg-panel focus-visible:outline-accent sm:snap-none">
            <table className="w-full table-fixed border-separate border-spacing-0 text-left align-top wrap-anywhere" style={{ minWidth: 100 + peptides.length * 208 }}>
              <thead className="sticky top-0 z-20 bg-surface">
                <tr className="border-b border-hairline bg-fill">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 w-24 min-w-24 border-r border-hairline bg-surface px-2 sm:w-44 sm:min-w-40 sm:px-4 py-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle"
                  >
                    Attribute
                  </th>
                  {peptides.map((p) => (
                    <th
                      key={p.slug}
                      scope="col"
                      className="min-w-[12rem] snap-start border-l border-hairline px-3 py-3 align-top sm:min-w-[14rem] sm:px-4"
                    >
                      <Link
                        href={`/catalog/${p.slug}`}
                        className="block"
                      >
                        <div className="mb-1 flex items-baseline gap-2">
                          <span className="text-base font-semibold text-ink">
                            {p.name}
                          </span>
                          {discoveryRecord(p).approval === 'yes' && (
                            <span className="shrink-0 rounded border border-accent/25 bg-accent/[0.08] px-1 py-px text-[8px] font-semibold uppercase tracking-wider text-accent">
                              FDA
                            </span>
                          )}
                        </div>
                        <p className="hidden text-[11px] leading-snug text-ink-subtle sm:line-clamp-2">
                          {p.shortDescription}
                        </p>
                        <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent hover:underline">
                          View profile
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row, ri) => (
                  <tr
                    key={row.label}
                    className={
                      ri % 2 === 0
                        ? 'border-b border-hairline'
                        : 'border-b border-hairline bg-fill'
                    }
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-10 w-24 min-w-24 border-r border-hairline bg-surface px-2 break-words sm:w-44 sm:min-w-40 sm:px-4 py-4 text-left text-[11px] font-medium uppercase tracking-wider text-ink-subtle"
                    >
                      {row.label}
                    </th>
                    {peptides.map((p) => (
                      <td
                        key={p.slug}
                        className="min-w-[12rem] border-l border-hairline px-3 py-3 align-top sm:min-w-[14rem] sm:px-4 text-sm"
                      >
                        {row.render(p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-[11px] text-ink-subtle">
            Empty fields indicate the attribute is not catalogued for that
            peptide. Data is reference-only; independent validation required
            before experimental use.
          </p>
        </div>
      </section>

      <section id="find-compounds" className="scroll-mt-24 border-t border-hairline bg-wash px-6 py-10 md:px-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-3 font-serif text-2xl font-semibold">
            {replacing ? 'Replace ' + peptides.at(-1)?.name : 'Add a compound'}
          </h2>
          <form key={discovery} action="/catalog/compare#find-compounds" method="get">
            <input type="hidden" name="ids" value={selected.join(',')} />
            <DiscoveryControls areas={RESEARCH_AREAS} peptides={candidates} filters={filters} />
            <div className="my-4 flex flex-wrap items-center gap-4 text-sm font-medium">
              <button className="reference-button">Filter matches</button>
              {discovery && <Link className="text-accent underline" href={comparisonHref(selected) + '#find-compounds'}>Clear filters</Link>}
            </div>
          </form>
          <p className="mb-2 text-sm text-ink-muted">
            {matches.length === 0 && 'No other listed compounds match these filters.'}
            {matches.length === 1 && 'One additional match'}
            {matches.length > 1 && `Showing ${Math.min(matches.length, 6)} of ${matches.length} additional matches`}
          </p>
          <div className="flex flex-wrap gap-2">
            {matches.slice(0, 6).map(p => (
              <Link key={p.slug} href={comparisonHref([...selected.slice(0, MAX_COMPARE - 1), p.slug]) + suffix}
                className="inline-flex min-h-11 items-center rounded-full border border-hairline-strong bg-panel px-4 text-sm hover:border-accent">
                {replacing ? 'Replace with ' : '+ '}{p.name}
              </Link>
            ))}
            <Link className="inline-flex min-h-11 items-center text-sm text-accent underline" href={discovery ? '/catalog?' + discovery : '/catalog'}>Browse catalog</Link>
          </div>
        </div>
      </section>
    </>
  )
}
