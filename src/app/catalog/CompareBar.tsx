import { discoveryEvent } from '@/lib/discovery-events'
import { ArrowRight, GitCompareArrows, X } from 'lucide-react'
import { comparisonHref, MAX_COMPARE } from '@/lib/comparison-ids'
import ComparisonProfiles from '@/components/ComparisonProfiles'
import Link from '@/components/HoverPrefetchLink'
import type { CatalogCard } from './CatalogBrowser'

export default function CompareBar({
  discovery,
  selected,
  bySlug,
  onRemove,
  onClear,
}: {
  discovery: string
  selected: string[]
  bySlug: Map<string, CatalogCard>
  onRemove: (slug: string) => void
  onClear: () => void
}) {
  const canCompare = selected.length >= 2
  const peptides = selected
    .map((s) => bySlug.get(s))
    .filter((p): p is CatalogCard => Boolean(p))

  return (
    <section
      aria-label="Comparison"
      className="fixed inset-x-0 bottom-[var(--research-banner-height,0px)] z-40 max-h-[calc(100dvh-var(--research-banner-height,0px))] overflow-y-auto border-t-2 border-accent bg-surface shadow-[0_-12px_32px_#102c431a]">
      {canCompare && <details className="mx-auto max-h-[56dvh] max-w-6xl overflow-auto px-4 md:px-10">
        <summary className="w-fit cursor-pointer py-3 text-sm font-medium text-accent">Preview selected profiles</summary>
        <ComparisonProfiles peptides={peptides} />
      </details>}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 md:px-10">
        <div className="flex items-center gap-2 text-xs text-ink-subtle">
          <GitCompareArrows className="h-4 w-4 text-accent" />
          <span className="font-medium text-ink">
            Compare ({selected.length}/{MAX_COMPARE})
            {!canCompare && <span className="block text-ink-muted">Select one more</span>}
          </span>
        </div>

        <div className="flex min-w-0 flex-auto flex-wrap items-center gap-1.5 sm:flex-1">
          {peptides.map((p) => (
            <span
              key={p.slug}
              className="inline-flex items-center gap-1 rounded-full border border-hairline py-0.5 pl-3 pr-1 text-xs text-ink"
            >
              {p.name}
              <button
                type="button"
                onClick={() => onRemove(p.slug)}
                aria-label={`Remove ${p.name}`}
                className="inline-flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink"
              >
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-11 items-center px-3 text-sm text-ink-muted transition-colors hover:text-ink"
          >
            Clear
          </button>
          {canCompare ? (
            <Link
              onClick={() => discoveryEvent('comparison_started')}
              href={comparisonHref(selected) + (discovery ? '&' + discovery : '')}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-5 text-sm font-semibold text-surface transition-opacity hover:opacity-90"
            >
              Compare {selected.length} compounds
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span
              aria-disabled
              className="inline-flex min-h-11 cursor-not-allowed items-center rounded-full border border-hairline px-5 text-sm font-medium text-ink-muted"
              title="Select at least 2 peptides to compare"
            >
              Compare
            </span>
          )}
        </div>
      </div>
    </section>
  )
}
