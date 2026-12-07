import { calculatorHref } from '@/lib/bench-calculator'
import SyringePrecisionSvg from '@/components/SyringePrecisionSvg'
import { DESIGN_LAB, HOME_META, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Search, ChartNoAxesCombined, FlaskConical, Telescope } from 'lucide-react'
import { ClinicalPulseIcon, CompoundSearchIcon, PeptideAgentIcon, PeptideForgeIcon } from '@/components/ResearchToolIcons'
import {
  BROWSE_SPOTLIGHT,
  CATALOG_COUNT,
  CATEGORY_COUNT,
  CATALOG_FDA_APPROVED_COUNT,
  CATALOG_FULL_SEQUENCE_COUNT,
  getPeptideBySlug,
} from '@/lib/peptides'
import { STATIC_FAQS, faqPageJsonLd } from '@/lib/faqs'
import FaqAccordion from '@/components/FaqAccordion'
import DynamicFaqs from '@/components/DynamicFaqs'
import HeroSequence from '@/components/HeroSequence'
import ModulePreviewSvg from '@/components/ModulePreviewSvg'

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

const SPOTLIGHT_SLUGS = BROWSE_SPOTLIGHT
const HERO_PEPTIDE = getPeptideBySlug('bpc-157')

const features = [
  {
    Icon: PeptideAgentIcon,
    name: 'Peptide Agent',
    href: '/research',
    description:
      'Ask a research question and follow the citations to the source records.',
  },
  {
    Icon: PeptideForgeIcon,
    name: PEPTIDE_FORGE.label,
    href: PEPTIDE_FORGE.href,
    description: PEPTIDE_FORGE.description,
  },
  {
    Icon: FlaskConical,
    name: DESIGN_LAB.label,
    href: DESIGN_LAB.href,
    description: DESIGN_LAB.description,
  },
  {
    Icon: ClinicalPulseIcon,
    name: 'Clinical Trials',
    href: '/trials',
    description:
      'Search ClinicalTrials.gov for peptide studies and open the official records.',
  },
  {
    Icon: Telescope,
    name: RESEARCH_WORKSPACE.label,
    href: RESEARCH_WORKSPACE.href,
    description: RESEARCH_WORKSPACE.description,
  },
  {
    Icon: CompoundSearchIcon,
    name: 'Compound Search',
    href: '/compounds',
    description:
      'Find structures, formulas, and molecular weights in PubChem and open the NIH record.',
  },
]

const stats = [
  { value: CATALOG_COUNT, label: 'Catalog entries' },
  { value: CATALOG_FULL_SEQUENCE_COUNT, label: 'Full sequences' },
  { value: CATEGORY_COUNT, label: 'Research categories' },
]

const container = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8'
const textLink = 'inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline'
const primaryLink = 'inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-surface transition-opacity hover:opacity-90'

export default function HomePage() {
  return (
    <div className="home site-shell bg-surface text-ink">
      <section aria-labelledby="home-title" className="border-b border-hairline bg-[radial-gradient(ellipse_at_top_right,var(--fill-strong),transparent_65%)]">
        <div className={`${container} py-10 sm:py-14 lg:py-20`}>
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
            <div>
              <h1 id="home-title" className="max-w-xl text-balance text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
                A cited peptide reference
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted md:text-lg">
                Look up peptide sequences and their sources, explore clinical trials, and calculate
                sequence or solution properties. Follow the Peptide Agent&apos;s answers back to their sources.
              </p>
              <div className="mt-6">
                <Link href="/catalog" className={primaryLink}>
                  Browse the catalog <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <div className="mt-2 flex flex-wrap gap-x-5">
                  <Link href="/tools/reconstitution-calculator" className={textLink}>Open the reconstitution calculator</Link>
                  <Link href="/research" className={textLink}>Ask the Peptide Agent</Link>
                </div>
              </div>
              <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-hairline pt-4 sm:gap-5">
                {stats.map(({ value, label }) => (
                  <div key={label} className="flex flex-col">
                    <dt className="text-xs text-ink-muted sm:text-sm">{label}</dt>
                    <dd className="order-first font-scientific text-xl font-semibold text-ink sm:text-2xl">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {HERO_PEPTIDE?.sequence && (
              <HeroSequence
                href={`/catalog/${HERO_PEPTIDE.slug}`}
                name={HERO_PEPTIDE.name}
                sequence={HERO_PEPTIDE.sequence}
              />
            )}
          </div>
        </div>
      </section>

      <div className={`${container} space-y-12 py-10 sm:space-y-16 sm:py-14 lg:space-y-20`}>
        <div className="grid items-stretch gap-4 lg:grid-cols-2">
          <section aria-labelledby="home-calculator" className="bench-panel min-w-0 p-4 sm:p-6">
            <h2 id="home-calculator" className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              Reconstitution calculator
            </h2>
            <p className="mt-2 mb-4 max-w-prose text-sm leading-relaxed text-ink-muted">
              Calculate concentration and draw volume, then read the result on a scaled U-100 syringe.
              The calculator works offline after an online visit.
            </p>
            <div className="bench-well p-3 sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <span className="text-sm font-semibold">Worked example</span>
                <Link href={calculatorHref({ vial: '5', dose: '250', water: '2' })}
                  className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
                  Open example <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <p className="mb-3 text-xs font-scientific text-ink-muted">5 mg vial · 2 mL diluent · 250 mcg target</p>
              <SyringePrecisionSvg units={10} />
              <dl className="mt-3 grid grid-cols-2 gap-2">
                <PreviewTile value="20" unit="whole doses per vial" />
                <PreviewTile value="2,500" unit="mcg per mL" />
              </dl>
            </div>
            <Link href="/tools/calculator-beta" className={`${textLink} mt-2`}>Pen and reverse calculations</Link>
          </section>

          <section aria-labelledby="home-catalog" className="bench-panel min-w-0 p-4 sm:p-6">
            <h2 id="home-catalog" className="text-2xl font-semibold tracking-tight sm:text-3xl">Peptide catalog</h2>
            <p className="mt-2 mb-4 max-w-prose text-sm leading-relaxed text-ink-muted">
              Compare sequences, mechanisms, and chemical identifiers. Open an entry to review its evidence and source records.
            </p>
            <div className="bench-well p-3 sm:p-4">
              <h3 className="mb-2 text-sm font-semibold">Featured entries</h3>
              <ul className="grid grid-cols-2 gap-1.5">
                {SPOTLIGHT_SLUGS.map((slug) => {
                  const peptide = getPeptideBySlug(slug)
                  if (!peptide) return null
                  return (
                    <li key={slug}>
                      <Link href={`/catalog/${slug}`} className="group flex min-h-11 items-center justify-between gap-1.5 rounded-md border border-hairline bg-panel px-2 py-1.5 text-sm hover:border-accent/50">
                        <span className="font-medium group-hover:text-accent group-hover:underline">{peptide.name}</span>
                        <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-accent" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
            <p className="mt-3 text-xs text-ink-muted">{CATALOG_FDA_APPROVED_COUNT} FDA-approved entries</p>
            <Link href="/catalog" className={textLink}>View the full catalog <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </section>
        </div>

        <section id="features" aria-labelledby="home-tools">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-5 sm:mb-6">
            <h2 id="home-tools" className="text-2xl font-semibold tracking-tight sm:text-3xl">Research tools</h2>
            <Link href="/tools" className={textLink}>Browse all tools <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <nav aria-label="Research workflow" className="bench-well mb-4 flex flex-wrap items-center gap-3 p-3 text-sm">
            <Link className="inline-flex items-center gap-2" href="/catalog"><Search aria-hidden="true" className="size-4 text-accent" />Search</Link>
            <ArrowRight aria-hidden="true" className="size-3" />
            <Link className="inline-flex items-center gap-2" href={RESEARCH_WORKSPACE.href}><ChartNoAxesCombined aria-hidden="true" className="size-4 text-accent" />Analyze</Link>
            <ArrowRight aria-hidden="true" className="size-3" />
            <Link className="inline-flex items-center gap-2" href="/research"><Telescope aria-hidden="true" className="size-4 text-accent" />Discover</Link>
          </nav>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ Icon, name, href, description }) => (
              <Link key={name} href={href} className="bench-panel group flex min-w-0 flex-col p-4 transition-colors hover:border-accent/50 sm:p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <Icon className="size-5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
                  <h3 className="text-base font-semibold">{name}</h3>
                  <ArrowRight aria-hidden="true" className="ml-auto size-4 shrink-0 text-accent" />
                </div>
                <ModulePreviewSvg href={href} />
                <p className="text-sm leading-relaxed text-ink-muted">{description}</p>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="home-sourcing" className="bench-panel grid items-center gap-4 p-4 sm:p-6 lg:grid-cols-[1fr_16rem]">
          <div>
            <h2 id="home-sourcing" className="text-xl font-semibold tracking-tight sm:text-2xl">The US sourcing standard</h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">
              See how supplier listings are assessed against published lab evidence, including sequence traceability and testing.
            </p>
            <Link href="/us-peptides" className={`${textLink} mt-3`}>Explore the standard <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <SourcingStandardPreview />
        </section>

        <section id="faq" aria-labelledby="home-faq" className="mx-auto max-w-3xl">
          <h2 id="home-faq" className="mb-4 text-2xl font-semibold tracking-tight sm:mb-6 sm:text-3xl">
            Frequently asked questions
          </h2>
          <FaqAccordion items={STATIC_FAQS} />
          <DynamicFaqs />
          <div className="bench-panel mt-5 flex flex-wrap items-center justify-between gap-x-4 p-4">
            <p className="text-sm text-ink-muted">Have another research question?</p>
            <Link href="/research" className={textLink}>Ask the Peptide Agent <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd()) }} />
        </section>
      </div>
    </div>
  )
}

function SourcingStandardPreview() {
  const filled = [true, true, true, false, false]
  return (
    <figure className="bench-well p-3 tabular-nums">
      <figcaption className="mb-2 flex justify-between text-[10px] font-medium text-ink-muted">
        <span>3P verified</span>
        <span>VEN stated</span>
      </figcaption>
      <svg viewBox="0 0 160 28" role="img" className="h-7 w-full text-accent"
        aria-label="Verification bar. Solid segments are third-party 3P evidence. Outlined segments are vendor-stated VEN claims.">
        <title>3P versus VEN verification</title>
        <desc>Solid segments are verified third-party signals. Outlined segments are unverified vendor claims.</desc>
        {filled.map((solid, i) => (
          <rect key={i} x={4 + i * 32} y="4" width="26" height="20" rx="3"
            fill={solid ? 'currentColor' : 'none'} stroke="currentColor" />
        ))}
      </svg>
    </figure>
  )
}

function PreviewTile({ value, unit }: { value: string; unit: string }) {
  return (
    <div className="rounded-lg border border-hairline bg-panel p-2.5">
      <dt className="text-xs text-ink-muted">{unit}</dt>
      <dd className="font-scientific text-lg font-semibold text-ink">{value}</dd>
    </div>
  )
}
