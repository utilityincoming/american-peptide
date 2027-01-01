import { AtlasFamilies, FeaturedComparison } from '@/components/AtlasDiscovery'
import { catalogEvidence, matchesEvidence } from '@/lib/catalog-evidence'
import { getCompoundRecord } from '@/lib/compound-records'
import { CATALOG_COUNT, LISTED_PEPTIDES } from '@/lib/peptides'
import { homeAtlas } from '@/lib/home-atlas'
import { mapSlugs } from '@/lib/map-comparison'
import { catalogClaims, isLoadBearing } from '@/lib/evidence/from-catalog'
import { computeEvidenceFloor } from '@/lib/evidence/types'
import HomeSearch from '@/components/HomeSearch'
import { homeMolecules } from '@/components/HomeMolecules'
import { AtlasIndex } from '@/components/HomeAtlas'
import { introductions, readings } from './catalog/[slug]/AtlanticHero'
import HomeResearch from './HomeResearch'
import { DESIGN_LAB, HOME_META, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import type { Metadata } from 'next'
import { AgentQuestion } from '@/components/AgentQuestion'
import Link from '@/components/HoverPrefetchLink'
import { ArrowRight } from 'lucide-react'
import { POLICY_POINTS, TESTING_POINTS } from '@/lib/vendor-trust'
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

const floors = Object.fromEntries(LISTED_PEPTIDES.map(({ slug }) => [
  slug, computeEvidenceFloor(catalogClaims({ slug }), isLoadBearing)?.floor,
]))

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
  const { gallery, comparison } = homeMolecules()
  return (
    <div className="home site-shell bg-surface text-ink">
      <section aria-labelledby="home-title" className="atlantic-band relative z-10 border-b border-hairline">
        <div className={`${container} home-intro grid items-start gap-7 py-9 md:grid-cols-[1.03fr_1fr] md:gap-8 lg:gap-14 lg:py-14`}>
          <div className="min-w-0">
            <p className="flex items-center gap-3 text-micro text-accent">
              <span className="h-0.5 w-8 bg-[#ec8668]" />American Peptide
            </p>
            <h1 id="home-title" className="mt-4 font-serif text-[clamp(2rem,8.5vw,3rem)] leading-[1.04] tracking-tight md:text-[clamp(2.25rem,4.2vw,3.75rem)]">
              Research peptides database <span className="text-accent">and comparison tools</span>
            </h1>
            <p className="mt-4 max-w-lg leading-relaxed text-pretty text-ink-muted sm:text-lg">
              Find a peptide by name, alias or sequence. Compare structures and explore the studies behind each profile.
            </p>
            <p className="mt-3 max-w-lg border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-muted">
              We’re an independent reference. We don’t sell peptides, and we’re not connected to the supplier American
              Peptides.{' '}
              <Link className="text-accent underline underline-offset-4" href="/american-peptides">See which site is which</Link>
            </p>
            <HomeSearch floors={floors}>
              <nav aria-label="Research shortcuts" className="home-links">
                <Link href="/catalog"><strong>{CATALOG_COUNT}</strong> profiles</Link>
                <Link href="/research-atlas"><strong>{mapSlugs.size}</strong> maps</Link>
                <Link href="#compare-peptides">Compare peptides <ArrowRight aria-hidden size={16} /></Link>
              </nav>
            </HomeSearch>
          </div>
          {gallery}
        </div>
      </section>

      <div className={`${container} space-y-12 py-9 sm:space-y-16 sm:py-12`}>
        {comparison}
        <section aria-labelledby="home-guides">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="home-guides" className="font-serif text-3xl">Comparison guides</h2>
            <Link href="/comparison-guides" className={textLink}>All comparison guides <ArrowRight size={16} aria-hidden /></Link>
          </div>
          <nav aria-label="Peptide comparison guides" className="grid gap-3 sm:grid-cols-3">
            {[
              ['semaglutide-vs-tirzepatide', 'Semaglutide vs Tirzepatide', 'Clinical trial results'],
              ['bpc-157-vs-tb-500', 'BPC-157 vs TB-500', 'Animal and cell studies'],
              ['retatrutide-vs-tirzepatide', 'Retatrutide vs Tirzepatide', 'Receptor targets and trials'],
            ].map(([slug, label, topic]) => (
              <Link key={slug} href={'/compare/' + slug} className="group rounded-xl border border-hairline p-4 hover:bg-wash">
                <span className="block text-sm text-ink-muted">{topic}</span>
                <span className="mt-1 flex items-center justify-between gap-2 font-semibold text-action group-hover:underline">
                  {label} <ArrowRight className="size-4 shrink-0" aria-hidden />
                </span>
              </Link>
            ))}
          </nav>
        </section>
        <HomeResearch />

        <div className="grid gap-8 border-y border-hairline py-8 md:grid-cols-[1.4fr_1fr] md:gap-14">
          <article className="space-y-3">
            <p className="text-micro text-accent">Featured paper · {featured.design}</p>
            <h2 className="font-serif text-3xl"><Link className="hover:underline" href="/catalog/ghk-cu">GHK-Cu and collagen IV in skin samples</Link></h2>
            <p className="leading-relaxed">{featured.finding}</p>
            <p className="border-l-2 border-[#d97654] pl-4 leading-relaxed text-ink-muted"><strong>Study limit</strong> {featured.limit}</p>
            <a className={textLink} href={'https://pubmed.ncbi.nlm.nih.gov/' + featuredId + '/'}>{featured.citation} · PMID {featuredId} ↗</a>
          </article>
          <section id="recently-verified" className="scroll-mt-24" aria-labelledby="home-recent">
            <h2 id="home-recent" className="mb-4 font-serif text-3xl">Recently verified records</h2>
            <p className="mb-3 text-sm leading-relaxed text-ink-muted">
              Dates mark catalog checks. <Link className="reference-link" href="/methodology#evidence-dates">How we verify records</Link>
            </p>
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

        <section id="agent" aria-labelledby="agent-title" className="agent-panel scroll-mt-24 border-y border-hairline">
          <div className="agent-copy">
            <h2 id="agent-title" className="text-balance text-3xl font-medium tracking-tight sm:text-4xl">Ask the Peptide Agent</h2>
            <p className="mt-3 max-w-lg text-pretty text-base leading-relaxed text-ink-muted">
              Search PubMed, PubChem, UniProt and ClinicalTrials.gov. The Agent cites every record it uses.
            </p>
            <form action="/research" method="get" role="search" aria-label="Ask the Peptide Agent"
              className="mt-5 flex max-w-2xl items-center gap-2 rounded-sm border border-hairline-strong bg-panel p-1.5 focus-within:border-accent">
              <label htmlFor="home-ask" className="sr-only">Your research question</label>
              <input id="home-ask" name="q" type="text" required maxLength={500} autoComplete="off"
                placeholder="Ask a question…"
                className="min-h-11 min-w-0 flex-1 bg-transparent px-2 sm:px-4 text-base text-ink placeholder:text-ink-subtle focus:outline-none" />
              <button type="submit" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-sm bg-action px-3 sm:px-5 text-sm font-semibold text-surface transition-opacity hover:opacity-90">
                Ask <ArrowRight aria-hidden="true" className="hidden size-4 min-[360px]:block" />
              </button>
            </form>
            <ul aria-label="Example questions" className="mt-3 grid">
              {examples.map((q) => (
                <li key={q}>
                  <AgentQuestion question={q}
                    className="inline-flex min-h-11 items-center text-sm text-accent underline-offset-4 hover:underline">
                    {q}
                  </AgentQuestion>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-balance text-ink-muted">
              5 questions a day · cited · no account
            </p>
          </div>
          <div aria-hidden="true" data-atlantic-coast="" />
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
            <Link href="/compare/semaglutide-vs-tirzepatide" className={textLink}>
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
              See how US suppliers are scored against a public 100-point standard, on the testing evidence and buyer-protection policies they publish.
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

/** How the 100 points split, to scale. Says nothing about any one supplier. */
function SourcingStandardPreview() {
  const width = 152
  const gap = 6
  const testing = ((width - gap) * TESTING_POINTS) / (TESTING_POINTS + POLICY_POINTS)
  const label = `The 100-point score: ${TESTING_POINTS} points for testing evidence, ${POLICY_POINTS} for buyer-protection policies.`
  return (
    <figure className="mt-4 w-40">
      <figcaption className="mb-2 flex justify-between text-[10px] font-medium text-ink-muted">
        <span>Testing {TESTING_POINTS}</span>
        <span>Policies {POLICY_POINTS}</span>
      </figcaption>
      <svg viewBox="0 0 160 28" role="img" className="h-7 w-full text-accent" aria-label={label}>
        <title>{label}</title>
        <rect x="4" y="4" width={testing} height="20" rx="3" fill="currentColor" stroke="currentColor" />
        <rect x={4 + testing + gap} y="4" width={width - gap - testing} height="20" rx="3" fill="none" stroke="currentColor" />
      </svg>
    </figure>
  )
}
