'use client'

import Link from 'next/link'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useProfileOrigin } from '@/lib/profile-origin'
import { catalogReturnHref } from '@/lib/catalog-return'
import { comparisonHref, MAX_COMPARE } from '@/lib/comparison-ids'
import { useComparisonSelection } from '@/lib/use-comparison-selection'

function CatalogReturnLink({ href }: { href: string }) {
  return <Link href={href} className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">{href === '/catalog' ? 'Browse catalog' : 'Back to results'}</Link>
}

function FilteredReturnLink({ slug }: { slug: string }) {
  const search = useSearchParams()
  const origin = useProfileOrigin()
  return <CatalogReturnLink href={catalogReturnHref(slug, search.toString(), origin)} />
}

export default function MonographCatalogActions({ slug }: { slug: string }) {
  const { selected, setSelected } = useComparisonSelection()
  const included = selected.includes(slug)
  const full = !included && selected.length >= MAX_COMPARE
  return <nav aria-label="Catalog and comparison" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-small tabular-nums">
    <Suspense fallback={<CatalogReturnLink href="/catalog" />}>
      <FilteredReturnLink slug={slug} />
    </Suspense>
    <button type="button" aria-pressed={included} disabled={full}
      className="min-h-11 rounded-md border border-hairline-strong px-3 py-1.5 text-ink aria-pressed:border-accent disabled:text-ink-muted"
      onClick={() => setSelected(included ? selected.filter(id => id !== slug) : [...selected, slug])}>
      {included ? 'Remove from comparison' : full ? 'Comparison full (4)' : 'Add to comparison'}
    </button>
    {selected.length >= 2 && <Link className="inline-flex min-h-11 items-center font-medium text-accent underline" href={comparisonHref(selected)}>Compare {selected.length} compounds</Link>}
  </nav>
}
