import type { TierHue } from '@/lib/evidence/types'

// Presentational only: maps the §6 hue grouping to AmericanPeptide's Tailwind v4
// tokens. Theme-aware — ink and accent flip between light and dark, so the badges
// stay legible in both. Kept out of lib/evidence so the schema stays styling-free.
export interface HueClasses {
  text: string
  fill: string
  border: string
  dot: string
}

export const HUE_CLASSES: Record<TierHue, HueClasses> = {
  teal: {
    text: 'text-[color:var(--tier-verified)]',
    fill: 'bg-accent/12',
    border: 'border-accent/30',
    dot: 'bg-accent',
  },
  slate: {
    text: 'text-[color:var(--tier-reference)]',
    fill: 'bg-fill-strong',
    border: 'border-ink/20',
    dot: 'bg-ink/55',
  },
  amber: {
    text: 'text-[color:var(--tier-provisional)]',
    fill: 'bg-accent-amber/12',
    border: 'border-accent-amber/30',
    dot: 'bg-accent-amber',
  },
}

/** Short "Mon YYYY" for the `retrieved_at` stamp (§6). */
export function formatRetrieved(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
}
