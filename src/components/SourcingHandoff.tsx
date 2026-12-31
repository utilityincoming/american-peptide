import Link from 'next/link'
import { getPeptideBySlug } from '@/lib/peptides'
import { getVendorsForPeptide, hasSourcingPage, vendorsRanked } from '@/lib/vendors'
import type { ThemePage } from '@/lib/theme-editorial'

// Server-only (reads the vendor directory and the catalog). The client
// /melanocortin page receives it as a rendered slot.

/** Compounds whose /sources page a theme page may hand off to. */
export const HANDOFF_SOURCE_SLUGS = [
  'bpc-157', 'tb-500', 'ghk-cu', 'ipamorelin', 'tesamorelin', 'mots-c', 'epitalon',
] as const

/**
 * The single compound a theme page is about, where that compound has a
 * /sources page. Class pages (GLP-1, GH axis, longevity, …) cover several
 * compounds and take the /sources index instead.
 */
export const HANDOFF_COMPOUND: Partial<Record<ThemePage, (typeof HANDOFF_SOURCE_SLUGS)[number]>> = {
  'bpc-157': 'bpc-157',
  // The page's sourcing card is TB-500 (residues 17–23), the form vendors sell.
  'thymosin-beta-4': 'tb-500',
}

const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const countWord = (n: number) => NUMBER_WORDS[n] ?? String(n)

export type Handoff =
  | { kind: 'compound'; slug: string; name: string; vendors: number }
  | { kind: 'index' }
  | { kind: 'standard' }

export function handoffFor(page: ThemePage): Handoff {
  // /glp-1 names no suppliers and links to none: only the scoring standard.
  if (page === 'glp-1') return { kind: 'standard' }
  const slug = HANDOFF_COMPOUND[page]
  if (slug && hasSourcingPage(slug)) {
    const peptide = getPeptideBySlug(slug)
    if (peptide) return { kind: 'compound', slug, name: peptide.name, vendors: getVendorsForPeptide(slug).length }
  }
  return { kind: 'index' }
}

const linkClass = 'text-sm font-medium text-accent underline-offset-2 hover:underline'

/** "Where this sits in the sourcing picture": one bordered block, rendered once per theme page. */
export default function SourcingHandoff({ page, className = '' }: { page: ThemePage; className?: string }) {
  const handoff = handoffFor(page)
  const suppliers = vendorsRanked().length

  return (
    <section
      data-sourcing-handoff={handoff.kind}
      aria-labelledby={`sourcing-handoff-${page}`}
      className={`rounded-xl border border-hairline px-5 py-4 ${className}`}
    >
      <h2 id={`sourcing-handoff-${page}`} className="mb-1.5 text-sm font-semibold text-ink">
        Where this sits in the sourcing picture
      </h2>
      <p className="text-sm leading-relaxed text-ink-subtle">
        {countWord(suppliers)} US supplier{suppliers === 1 ? ' is' : 's are'} scored against a public
        100-point standard, on the testing evidence and buyer-protection policies they publish. Scores
        ignore commission. Some outbound links are affiliate links. No paid placement.
      </p>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {handoff.kind === 'compound' ? (
          <Link href={`/sources/${handoff.slug}`} className={linkClass}>
            {handoff.vendors} {handoff.vendors === 1 ? 'supplier carries' : 'suppliers carry'} {handoff.name} →
          </Link>
        ) : handoff.kind === 'index' ? (
          <Link href="/sources" className={linkClass}>
            See every ranked source →
          </Link>
        ) : null}
        <Link href="/methodology" className="text-sm text-ink-subtle underline-offset-2 hover:text-ink hover:underline">
          The 100-point standard →
        </Link>
      </p>
    </section>
  )
}
