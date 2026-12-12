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
      <Heading className={big ? 'text-3xl font-semibold tracking-tight sm:text-4xl' : 'text-2xl font-semibold tracking-tight'}>{title}</Heading>
      {subtitle && <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted sm:text-base">{subtitle}</p>}
      <ul className="mt-6 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => (
          <li key={t.href} className="border-t border-hairline py-5">
            <ItemHeading className="font-sans text-lg font-semibold">
              <Link href={t.href} className="group inline-flex min-h-11 items-center gap-2 text-ink hover:text-accent">
                {t.name}
                <ArrowRight aria-hidden="true" className="size-4 text-accent transition-transform group-hover:translate-x-0.5" />
              </Link>
            </ItemHeading>
            {t.badge && (
              <p className="font-scientific text-xs uppercase tracking-widest text-ink-muted">{t.badge}</p>
            )}
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{t.desc}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
