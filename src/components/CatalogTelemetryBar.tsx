import type { Peptide } from '@/lib/peptides'
import { catalogStructure, massPosition } from '@/lib/peptide-visuals'

const motifs = {
  chain: 'M2 14l6-6 6 6 6-6',
  loop: 'M2 17l5-5a6 6 0 1 1 9 0l5 5M8 10h7',
  tail: 'M2 7l4 4 4-4 4 4 4-4 4 4M10 7v10l4 3',
  ring: 'M4 7l7-4 7 4v9l-7 4-7-4z',
  antibody: 'M4 3l7 8 7-8M6 3l5 6 5-6M11 10v11',
}

export default function CatalogTelemetryBar({ peptide }: { peptide: Peptide }) {
  const { classification, motif, count } = catalogStructure(peptide)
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
        {motif && <svg viewBox="0 0 24 24" className="size-5 text-accent" role="img" aria-label={motif + ' motif'}><title>{`${motif} motif`}</title><path d={motifs[motif]} fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>}
        {tag.charAt(0).toUpperCase() + tag.slice(1)}
      </span>
    </figcaption>
    <svg viewBox="0 0 220 16" className="h-5 w-full" preserveAspectRatio="none" role="img" aria-label={`Logarithmic mass scale, 150 to 150,000 Da. ${weight}`}>
      <title>{`${peptide.name} molecular weight`}</title>
      <desc>Equally spaced ticks represent tenfold increases in molecular weight.</desc>
      <path vectorEffect="non-scaling-stroke" aria-hidden="true" d="M5.5 10.5H215.5M5 6v8m70-8v8m70-8v8m70-8v8" fill="none" stroke="var(--gfx-muted)" />
      {position !== null && <path transform={`translate(${position} 0)`} d="M-4 2h8l-4 9z" fill="var(--gfx-accent)" />}
    </svg>
    <div className="flex justify-between font-scientific text-[10px] text-ink-muted"><span>150 Da</span><span>150,000 Da</span></div>
  </figure>
}
