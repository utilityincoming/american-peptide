import { AtlasFamilies, FeaturedComparison } from '@/components/AtlasDiscovery'
import { catalogEvidence, matchesEvidence } from '@/lib/catalog-evidence'
import { getCompoundRecord } from '@/lib/compound-records'
import { LISTED_PEPTIDES } from '@/lib/peptides'
import { homeAtlas } from '@/lib/home-atlas'
import { mapSlugs } from '@/lib/map-comparison'
import { catalogClaims, isLoadBearing } from '@/lib/evidence/from-catalog'
import { computeEvidenceFloor } from '@/lib/evidence/types'
import HomeSearch from '@/components/HomeSearch'
import HomeMolecules from '@/components/HomeMolecules'
import { AtlasIndex } from '@/components/HomeAtlas'
import { introductions, readings } from './catalog/[slug]/AtlanticHero'
import { topics } from './research-atlas/questions/topics'
import AtlanticCoast from '@/components/graphics/AtlanticCoast'
import { DESIGN_LAB, HOME_META, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import type { Metadata } from 'next'
import { AgentQuestion } from '@/components/AgentQuestion'
import Link from '@/components/HoverPrefetchLink'
import { ArrowRight } from 'lucide-react'
import { STATIC_FAQS, faqPageJsonLd } from '@/lib/faqs'
import { getPopularQuestions } from '@/lib/agent-faqs'
import FaqAccordion from '@/components/FaqAccordion'
import DynamicFaqs from '@/components/DynamicFaqs'

export const metadata: Metadata = {
  title: { absolute: HOME_META.title },
  description: HOME_META.description,
  alternates: { canonical: '/' },
  // Next.js replaces these objects at the route level, so keep the card settings here.
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'AmericanPeptide.com',
    url: '/',
    ...HOME_META,
  },
  twitter: {
    card: 'summary_large_image',
    site: '@USPeptide',
    ...HOME_META,
  },
}

const suggestions = LISTED_PEPTIDES.map(({ slug, name, aliases }) => ({
  slug, name, aliases, floor: computeEvidenceFloor(catalogClaims({ slug }), isLoadBearing)?.floor,
}))

const recent = LISTED_PEPTIDES.map(({ name, slug }) => ({
  name, slug, date: getCompoundRecord(slug)!.lastVerified,
})).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)

const featuredId = introductions.get('ghk-cu')!.pmid
const featured = readings.get(featuredId)!

const listedEvidence = LISTED_PEPTIDES.map(p => catalogEvidence(getCompoundRecord(p.slug)!))
const discovery = [
  { label: 'with PubMed citations', source: 'pubmed', phase: null },
  { label: 'with registered studies', source: 'trials', phase: null },
  { label: 'with Phase 3 as the highest listed phase', source: null, phase: '3' },
].map(({ label, source, phase }) => ({
  label,
  href: source ? `/catalog?evidence=${source}` : `/catalog?phase=${phase}`,
  count: listedEvidence.filter(record => matchesEvidence(record, source, phase)).length,
}))

const tools = [
  { name: 'Clinical Trials', href: '/trials', description: 'Search ClinicalTrials.gov for peptide studies and open the official records.' },
  { name: 'Compound Search', href: '/compounds', description: 'Find structures, formulas, and molecular weights in PubChem and open the NIH record.' },
  { name: 'Peptide Catalog', href: '/catalog', description: 'Compare sequences, mechanisms, and identifiers, each linked to its evidence.' },
  { name: DESIGN_LAB.label, href: DESIGN_LAB.href, description: DESIGN_LAB.description },
  { name: RESEARCH_WORKSPACE.label, href: RESEARCH_WORKSPACE.href, description: RESEARCH_WORKSPACE.description },
  { name: PEPTIDE_FORGE.label, href: PEPTIDE_FORGE.href, description: PEPTIDE_FORGE.description },
]

// Example questions under the hero: the Peptide Agent's most-asked questions
// (only those past agent-faqs' privacy bar), topped up from this list.
const FALLBACK_EXAMPLES = [
  'Compare semaglutide and tirzepatide.',
  'How do I read a peptide certificate of analysis?',
  'Which peptides have phase 3 trials?',
]
const EXAMPLE_COUNT = 3

// Static page, re-rendered hourly so the examples follow what people ask.
export const revalidate = 3600

async function exampleQuestions(): Promise<string[]> {
  const popular = (await getPopularQuestions(EXAMPLE_COUNT)).map((q) => q.text)
  const seen = new Set<string>()
  return [...popular, ...FALLBACK_EXAMPLES]
    .filter((q) => {
      const key = q.trim().toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, EXAMPLE_COUNT)
}

const container = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8'
const textLink = 'inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline'

export default async function HomePage() {
  const examples = await exampleQuestions()
  return (
    <div className="home site-shell bg-surface text-ink">
      <section aria-labelledby="home-title" className="atlantic-band relative z-10 border-b border-hairline">
        <div className={`${container} grid items-center gap-6 py-7 md:grid-cols-[1.05fr_1fr] md:gap-10 lg:py-12`}>
          <div className="min-w-0">
            <p className="flex items-center gap-3 text-micro text-accent">
              <span className="h-0.5 w-8 bg-[#ec8668]" />Peptide research library
            </p>
            <h1 id="home-title" className="mt-4 font-serif text-[clamp(2.2rem,10.7vw,3.25rem)] leading-[1.04] tracking-tight md:text-[clamp(2.5rem,5vw,4.5rem)]">
              Peptide research, <span className="block text-accent">in context.</span>
            </h1>
            <p className="mt-4 max-w-md leading-relaxed text-ink-muted sm:text-lg">
              Search the catalog for molecular structures, published findings and the limits of each study.
            </p>
            <HomeSearch entries={suggestions} />
            <nav aria-label="Research shortcuts" className="home-links">
              <Link href="/catalog"><strong>{suggestions.length}</strong> profiles</Link>
              <Link href="/research-atlas"><strong>{mapSlugs.size}</strong> maps</Link>
              <Link href="/catalog/compare">Compare <ArrowRight aria-hidden size={16} /></Link>
            </nav>
          </div>
          <HomeMolecules />
        </div>
      </section>

      <div className={`${container} space-y-12 py-9 sm:space-y-16 sm:py-12`}>
        <section aria-labelledby="home-questions">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="home-questions" className="font-serif text-3xl">Research questions</h2>
            <Link href="/research-atlas/questions" className={textLink}>All questions <ArrowRight aria-hidden className="size-4" /></Link>
          </div>
          <div className="question-grid">
            {topics.map(({ key, label, question, pair, context }, index) => (
              <article key={key}>
                <p className="text-micro text-accent"><span>0{index + 1}</span> {label}</p>
                <h3 className="font-serif text-2xl leading-tight">
                  <Link href={'/research-atlas/questions?topic=' + key + '&view=findings'}>{question}</Link>
                </h3>
                <p className="text-sm text-ink-muted">{pair.map(paper => paper.entry.name).join(' · ')}</p>
                <details>
                  <summary>Study context</summary>
                  <p>{context}</p>
                  <div className="flex flex-wrap gap-x-4">
                    {pair.map(({ entry, pmid }) => (
                      <a key={pmid} href={'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'}>{entry.name} ↗</a>
                    ))}
                  </div>
                </details>
                <div className="question-links">
                  {['Findings', 'Mechanisms', 'Structures'].map(view => (
                    <Link key={view} href={'/research-atlas/questions?topic=' + key + '&view=' + view.toLowerCase()}
                      aria-label={view + ' for ' + label.toLowerCase()}>{view}</Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="grid gap-8 border-y border-hairline py-8 md:grid-cols-[1.4fr_1fr] md:gap-14">
          <article className="space-y-3">
            <p className="text-micro text-accent">Featured paper · {featured.design}</p>
            <h2 className="font-serif text-3xl"><Link className="hover:underline" href="/catalog/ghk-cu">GHK-Cu and collagen IV in skin samples</Link></h2>
            <p className="leading-relaxed">{featured.finding}</p>
            <p className="border-l-2 border-[#d97654] pl-4 leading-relaxed text-ink-muted"><strong>Study limit</strong> {featured.limit}</p>
            <a className={textLink} href={'https://pubmed.ncbi.nlm.nih.gov/' + featuredId + '/'}>{featured.citation} · PMID {featuredId} ↗</a>
          </article>
          <section aria-labelledby="home-recent">
            <h2 id="home-recent" className="mb-4 font-serif text-3xl">Recently verified records</h2>
            {recent.map(({ slug, name, date }) => (
              <Link key={slug} href={'/catalog/' + slug} className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline py-4 hover:text-accent">
                <span className="font-semibold">{name}</span>
                <time dateTime={date} className="text-sm tabular-nums text-ink-muted">{date}</time>
              </Link>
            ))}
          </section>
        </div>

        <FeaturedComparison />
        <AtlasFamilies />
        <AtlasIndex entries={homeAtlas} />

        <section id="agent" aria-labelledby="agent-title" className="grid scroll-mt-24 gap-8 border-y border-hairline bg-wash p-5 sm:p-8 lg:grid-cols-[1.35fr_1fr]">
          <div className="min-w-0">
            <h2 id="agent-title" className="text-3xl font-medium tracking-tight">Ask the Peptide Agent</h2>
            <p className="mt-5 max-w-xl font-[family-name:var(--font-spectral)] text-lg leading-relaxed text-ink-muted md:text-xl">
              The Peptide Agent searches PubMed, PubChem, UniProt, and ClinicalTrials.gov, and cites every record it uses.
            </p>
            <form action="/research" method="get" role="search" aria-label="Ask the Peptide Agent"
              className="mt-8 flex max-w-2xl items-center gap-2 rounded-sm border border-hairline-strong bg-panel p-1.5 focus-within:border-accent">
              <label htmlFor="home-ask" className="sr-only">Your research question</label>
              <input id="home-ask" name="q" type="text" required maxLength={500} autoComplete="off"
                placeholder="Ask a question…"
                className="min-h-11 min-w-0 flex-1 bg-transparent px-4 text-base text-ink placeholder:text-ink-subtle focus:outline-none" />
              <button type="submit" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-sm bg-action px-5 text-sm font-semibold text-surface transition-opacity hover:opacity-90">
                Ask <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            </form>
            <ul aria-label="Example questions" className="mt-3 grid">
              {examples.map((q) => (
                <li key={q}>
                  <AgentQuestion question={q}
                    className="inline-flex min-h-9 items-center text-sm text-accent underline-offset-4 hover:underline">
                    {q}
                  </AgentQuestion>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-ink-muted">
              5 free questions a day · <Link href="/research/pass" className="font-semibold text-accent underline-offset-4 hover:underline">Research Pass</Link> for unlimited
            </p>
          </div>
          <AtlanticCoast />
        </section>

        <nav aria-labelledby="home-evidence">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="home-evidence" className="font-serif text-3xl font-medium tracking-tight">Browse by evidence</h2>
            <Link href="/catalog" className={textLink}>Full catalog <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <ul className="mt-3 grid divide-y divide-hairline border-t-2 border-ink border-b border-b-hairline sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {discovery.map(({ href, label, count }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-3 px-2 py-3 hover:bg-wash sm:px-4 sm:py-5">
                  <span className="min-w-12 font-serif text-3xl font-semibold tabular-nums text-action">{count}</span>
                  <span className="text-sm font-medium text-ink"><span className="sr-only">catalog entries </span>{label}</span>
                  <ArrowRight aria-hidden="true" className="ml-auto size-4 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
            <p className="text-sm text-ink-muted">Counts show catalog entries with saved records. Groups overlap.</p>
            <Link href="/catalog/compare?ids=semaglutide,tirzepatide" className={textLink}>
              Compare semaglutide and tirzepatide <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </nav>

        <section aria-labelledby="home-tools">
          <div className="flex flex-wrap items-baseline justify-between gap-x-5">
            <h2 id="home-tools" className="text-3xl font-medium tracking-tight">Research tools</h2>
            <Link href="/tools" className={textLink}>All tools <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <ul className="mt-5 border-t-2 border-ink">
            {tools.map(({ name, href, description }, index) => (
              <li key={name} className="grid items-center gap-x-5 border-b border-hairline py-4 md:grid-cols-[2rem_15rem_1fr]">
                <span className="hidden font-scientific text-sm text-action md:block">{String(index + 1).padStart(2, '0')}</span>
                <Link href={href} className="group inline-flex min-h-11 items-center gap-2 font-[family-name:var(--font-spectral)] text-xl font-medium text-ink hover:text-accent">
                  {name} <ArrowRight aria-hidden="true" className="size-4 text-accent transition-transform group-hover:translate-x-0.5" />
                </Link>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-12 border-t border-hairline pt-12 lg:grid-cols-2 lg:gap-16">
          <section aria-labelledby="home-sourcing">
            <h2 id="home-sourcing" className="text-2xl font-semibold tracking-tight">The US sourcing standard</h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">
              See how supplier listings are assessed against published lab evidence, including sequence traceability and testing.
            </p>
            <SourcingStandardPreview />
            <Link href="/us-peptides" className={`${textLink} mt-2`}>Explore the standard <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </section>

          <section id="faq" aria-labelledby="home-faq">
            <h2 id="home-faq" className="mb-4 text-2xl font-semibold tracking-tight">Frequently asked questions</h2>
            <FaqAccordion items={STATIC_FAQS} />
            <DynamicFaqs />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd()) }} />
          </section>
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          Research reference only, not a medical device or medical advice. Peptide Agent answers are computational
          hypotheses that require validation against the cited sources.
        </p>
      </div>
    </div>
  )
}

function SourcingStandardPreview() {
  const filled = [true, true, true, false, false]
  return (
    <figure className="mt-4 w-40">
      <figcaption className="mb-2 flex justify-between text-[10px] font-medium text-ink-muted">
        <span>3P verified</span>
        <span>VEN stated</span>
      </figcaption>
      <svg viewBox="0 0 160 28" role="img" className="h-7 w-full text-accent"
        aria-label="Verification bar. Solid segments are third-party 3P evidence. Outlined segments are vendor-stated VEN claims.">
        <title>3P versus VEN verification</title>
        {filled.map((solid, i) => (
          <rect key={i} x={4 + i * 32} y="4" width="26" height="20" rx="3"
            fill={solid ? 'currentColor' : 'none'} stroke="currentColor" />
        ))}
      </svg>
    </figure>
  )
}
