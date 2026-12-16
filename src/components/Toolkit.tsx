import DirectoryArt from './DirectoryArt'
import { COMPARE, DESIGN_LAB, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import Link from '@/components/HoverPrefetchLink'
import { ArrowRight } from 'lucide-react'

// Prominent, utility-forward promotion of the interactive tools — the theme the
// /compounds page leads with (PeptideForge). Reusable across pages so the
// "here's something hands-on you can do" feeling is consistent site-wide.

interface Tool {
  href: string
  name: string
  desc: string
  badge?: string
}

const TOOLS: Tool[] = [
  { href: COMPARE.href, name: COMPARE.label, desc: COMPARE.description },
  { href: '/trials', name: 'Clinical Trials', desc: 'Search the ClinicalTrials.gov registry.' },
  { href: '/tools/blend-calculator', name: 'Blend Calculator', desc: 'Calculate the volumes for a multi-peptide blend.' },
  { href: '/tools/calculator-beta', name: 'Peptide Calculator (Beta)', desc: 'Experimental calculator modes and unit conversions.' },
  { href: '/tools/lab', name: 'Lab Tools', desc: 'Review batch COAs, access the catalog feed, and submit sourcing information.' },
  {
    href: '/research',
    name: 'Peptide Agent',
    desc: 'Ask in plain language — citation-backed answers from PubMed, PubChem & trials.',
    badge: 'AI',
  },
  {
    href: PEPTIDE_FORGE.href,
    name: PEPTIDE_FORGE.label,
    desc: PEPTIDE_FORGE.description,
    badge: 'New',
  },
  {
    href: RESEARCH_WORKSPACE.href,
    name: RESEARCH_WORKSPACE.label,
    desc: RESEARCH_WORKSPACE.description,
  },
  {
    href: DESIGN_LAB.href,
    name: DESIGN_LAB.label,
    desc: DESIGN_LAB.description,
    badge: 'Beta',
  },
  {
    href: '/tools/coa-decoder',
    name: 'COA Decoder',
    desc: 'Paste a certificate of analysis; grade its transparency and spot red flags.',
  },
  {
    href: '/tools/tracker',
    name: 'Protocol Tracker',
    desc: 'Private, local-first logbook — log, plan & track vials with live cost-per-dose.',
    badge: 'Beta',
  },
  {
    href: '/tools/reconstitution-calculator',
    name: 'Reconstitution Calculator',
    desc: 'Dose, dilution and syringe-unit math for reconstituting a vial.',
  },
  {
    href: '/compounds',
    name: 'Compound Search',
    desc: 'Verified peptide monographs plus a live PubChem compound lookup.',
  },
]

export default function Toolkit({
  title = 'Hands-on tools',
  subtitle = 'Put the science to work — interactive utilities that run right here.',
  heading: Heading = 'h2',
  exclude = [],
  className = '',
}: {
  heading?: 'h1' | 'h2'
  title?: string
  subtitle?: string
  exclude?: string[]
  className?: string
}) {
  const tools = TOOLS.filter((t) => !exclude.includes(t.href))
  if (tools.length === 0) return null

  const ItemHeading = Heading === 'h1' ? 'h2' : 'h3'
  const big = Heading === 'h1'
  return (
    <section className={className}>
      {big ? (
        <header className="directory-band">
          <DirectoryArt variant="tools" />
          <div className="max-w-[60%]">
            <p className="directory-label">Research tools / {tools.length} utilities</p>
            <h1>{title}</h1>
            <p className="leading-relaxed text-ink-muted">{subtitle}</p>
            <Link className="reference-button mt-5" href="/research-atlas">Explore atlas <ArrowRight size={16} /></Link>
          </div>
        </header>
      ) : (
        <>
          <Heading className="font-serif text-2xl font-semibold">{title}</Heading>
          {subtitle && <p className="mt-2 max-w-prose text-base leading-relaxed text-ink-muted">{subtitle}</p>}
        </>
      )}
      <ul className={big ? 'directory-inset tool-index grid gap-x-12 md:mt-3 md:grid-cols-2' : 'mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
        {tools.map((t, index) => (
          <li key={t.href} className={big
            ? 'group relative border-b border-hairline py-4 pr-5 pl-10 hover:border-[var(--crest-wave)] hover:bg-fill md:py-5 md:pl-13'
            : 'group relative border-t-2 border-accent bg-wash px-5 py-4 hover:bg-fill'}>
            <div className="reference-label flex items-center justify-between">
              <span>{String(index + 1).padStart(2, '0')}{t.badge && (big ? <small className="mt-1 block text-[var(--crest-coral)]">{t.badge}</small> : ' · ' + t.badge)}</span>
              <ArrowRight aria-hidden className="size-4" />
            </div>
            <ItemHeading className="font-serif text-xl font-semibold">
              <Link href={t.href} className="inline-flex min-h-11 items-center py-1 text-ink after:absolute after:inset-0 group-hover:text-accent focus-visible:after:outline-2 focus-visible:after:outline-accent">
                {t.name}
              </Link>
            </ItemHeading>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{t.desc}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
