import type { CatalogCard } from '@/lib/catalog-card'
import { catalogStructure, massPosition, massScaleLabel, structureGlyph } from '@/lib/peptide-visuals'
import StructureMotifIcon from './StructureMotifIcon'

export const MASS_SCALE_LEGEND = 'Equally spaced ticks represent tenfold increases in molecular weight.'

export default function CatalogTelemetryBar({ peptide }: { peptide: CatalogCard }) {
  const { classification, motif, count } = catalogStructure(peptide)
  const glyph = structureGlyph(peptide)
  const tags = [motif === 'antibody' && classification !== 'conjugate' ? 'Antibody' : classification?.replace('-', ' '),
    count && `${count} aa`].filter(Boolean)
  const tag = tags.join(' · ') || 'Length unavailable'
  const mass = peptide.molecularWeight
  const fraction = massPosition(mass)
  const position = fraction === null ? null : 5 + 210 * fraction
  const weight = mass && fraction !== null ? `${mass.toLocaleString('en-US', { maximumFractionDigits: 10 })} Da` : 'Mass unavailable'
  return <figure className="bench-well p-3 text-ink tabular-nums">
    <figcaption className="flex flex-wrap items-center justify-between gap-1 text-xs">
      <span className="font-scientific">{weight}</span>
      <span className="inline-flex items-center gap-1 rounded-full border border-hairline px-2">
        {glyph && <StructureMotifIcon glyph={glyph} />}
        {tag.charAt(0).toUpperCase() + tag.slice(1)}
      </span>
    </figcaption>
    <svg viewBox="0 0 220 16" className="h-5 w-full" preserveAspectRatio="none" role="img"
      aria-label={massScaleLabel(mass)} aria-describedby="catalog-mass-legend">
      <title>{`${peptide.name} molecular weight`}</title>
      <path vectorEffect="non-scaling-stroke" aria-hidden="true" d="M5.5 10.5H215.5M5 6v8m70-8v8m70-8v8m70-8v8" fill="none" stroke="var(--gfx-muted)" />
      {position !== null && <path transform={`translate(${position} 0)`} d="M-4 2h8l-4 9z" fill="var(--gfx-accent)" />}
    </svg>
    <div className="flex justify-between font-scientific text-[10px] text-ink-muted"><span>150 Da</span><span>150,000 Da</span></div>
  </figure>
}
