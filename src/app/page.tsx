import Image from 'next/image'
import { mapBase, mapHref, mapSlugs } from '@/lib/map-comparison'
import { catalogEvidence, matchesEvidence } from '@/lib/catalog-evidence'
import { getCompoundRecord } from '@/lib/compound-records'
import { LISTED_PEPTIDES } from '@/lib/peptides'
import { homeAtlas } from '@/lib/home-atlas'
import { AtlasGallery, AtlasIndex } from '@/components/HomeAtlas'
import AtlanticCoast from '@/components/graphics/AtlanticCoast'
import { DESIGN_LAB, HOME_META, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import type { Metadata } from 'next'
import Link from '@/components/HoverPrefetchLink'
import { ArrowRight, Search } from 'lucide-react'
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
      <section aria-labelledby="home-title" className="isolate border-b-4 border-[#72cbd2] bg-[radial-gradient(ellipse_at_78%_37%,#154964,transparent_52%)] bg-[#09243d] text-[#fffaf1]">
        <div className={`${container} grid items-center gap-7 py-9 md:grid-cols-[1.1fr_1fr] md:gap-10 lg:py-12`}>
          <div className="min-w-0">
            <p className="flex items-center gap-3 text-micro text-[#95e3e7]">
              <span className="h-0.5 w-6 bg-[#ff967e]" />Research reference
            </p>
            <h1 id="home-title" className="mt-5 text-[clamp(2.35rem,5vw,4.3rem)] leading-[1.04] tracking-tight">
              Peptide research, <em className="block text-[#95e3e7]">in context.</em>
            </h1>
            <p className="mt-5 max-w-md text-lg text-[#d2e1e9]">
              Explore molecular structures, see what researchers measured and follow the evidence to the original papers.
            </p>
            <form action="/catalog" method="get" role="search" aria-label="Search the peptide catalog"
              className="mt-7 flex items-center gap-2 rounded-sm bg-[#fffdf7] p-1.5 text-[#112f50]">
              <Search className="ml-2 hidden size-5 shrink-0 sm:block" aria-hidden="true" />
              <label htmlFor="home-search" className="sr-only">Name, alias, or sequence</label>
              <input id="home-search" name="q" type="search" required placeholder="Name, alias, or sequence"
                className="min-h-11 min-w-0 flex-1 px-2 text-base placeholder:text-[#50677c]" />
              <button className="min-h-11 rounded-sm bg-[#006492] px-4 text-sm font-semibold text-white hover:underline">Search</button>
            </form>
            <div className="mt-2 flex flex-wrap gap-x-5 text-sm text-[#d2e1e9]">
              <Link className="inline-flex min-h-11 items-center hover:underline" href="/catalog">Full catalog</Link>
              <a className="inline-flex min-h-11 items-center hover:underline" href="#agent">Ask the Peptide Agent ↓</a>
            </div>
          </div>
          <AtlasGallery entries={homeAtlas} />
        </div>
      </section>

      <div className={`${container} space-y-12 py-9 sm:space-y-16 sm:py-12`}>
        <Link href={mapHref(['semaglutide', 'tirzepatide'])} className="group grid items-center gap-4 rounded-lg border border-hairline bg-panel p-5 hover:border-accent sm:grid-cols-[1fr_auto] sm:px-8">
          <div>
            <p className="text-micro text-action">Molecular maps · {mapSlugs.size} compounds</p>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl">Semaglutide and tirzepatide</h2>
            <p className="mt-2 text-sm text-ink-muted">Compare formulas, molecular mass and study records side by side.</p>
            <span className="mt-3 inline-flex items-center gap-2 font-semibold text-accent group-hover:underline">Compare maps <ArrowRight size={16} /></span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-hairline overflow-hidden rounded-md border border-hairline bg-[#fffcf4]">
            {['semaglutide', 'tirzepatide'].map(slug => (
              <Image key={slug} alt="" unoptimized width={132} height={132} src={mapBase(slug) + '-thumb.svg'} className="mx-auto w-full max-w-36" />
            ))}
          </div>
        </Link>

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
                  <Link href={`/research?q=${encodeURIComponent(q)}`}
                    className="inline-flex min-h-9 items-center text-sm text-accent underline-offset-4 hover:underline">
                    {q}
                  </Link>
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
