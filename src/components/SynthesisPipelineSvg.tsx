import type { Peptide } from '@/lib/peptides'
import { synthesisSchematic } from '@/lib/peptide-visuals'
import { inspectSequence } from '@/lib/sequence-visualizer'

const marks = [
  'M8 6h16v20H8zM12 11h8M12 16h8M12 21h5',
  'M8 16h16M20 12l4 4-4 4M8 8h6',
  'M6 24V6M6 24h22M10 24c2 0 2-8 4-8s2 8 4 8 3-16 6-16 2 16 5 16',
  'M8 6h12l4 4v16H8zM14 6v5h6M12 16h8M12 20h6',
]

export default function SynthesisPipelineSvg({ peptide }: { peptide: Peptide }) {
  const steps = synthesisSchematic(peptide)
  const chain = inspectSequence(peptide.sequence, false)
  const alternative = Boolean(peptide.components?.length) || peptide.syntheticFeatures?.some((feature) =>
    /recombinant|monoclonal|tissue extract|small molecule/i.test(feature),
  )

  return (
    <figure className="bench-well mb-6 p-3 tabular-nums">
      <figcaption className="mb-3 text-xs font-medium text-ink-muted">Production and verification overview</figcaption>
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map(({ title, detail }, i) => (
          <li key={title} className="grid min-w-0 content-start gap-1 rounded-lg border border-hairline bg-panel p-2.5">
            <svg viewBox="0 0 120 36" role="img" aria-label={`Stage ${i + 1}: ${title}. ${detail}`} className="h-9 w-full text-accent">
              <title>{`${i + 1}. ${title}`}</title>
              <desc>{detail}</desc>
              <circle cx="16" cy="18" r="11" fill="none" stroke="currentColor" />
              <text x="16" y="22" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" className="font-scientific">{i + 1}</text>
              <path d={marks[i]} transform="translate(36 4)" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
            <span className="text-xs font-semibold leading-snug">{i + 1}. {title}</span>
            <span className="font-scientific text-[10px] leading-snug text-ink-muted">{detail}</span>
          </li>
        ))}
      </ol>
      {!alternative && chain && <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-hairline pt-3 text-xs text-ink">
        <svg viewBox="0 0 190 60" role="img" aria-label="Illustrative analytical HPLC trace with a minor impurity peak and a main peak" className="h-16 w-48 max-w-full">
          <title>Analytical HPLC peak identification example</title>
          <desc>A schematic minor peak precedes a larger main peak. No batch measurements are shown.</desc>
          <path d="M4 4v51h180" stroke="var(--gfx-muted)" fill="none" />
          <path d="M5 51h39c5 0 6-11 9-11s4 11 9 11h43c9 0 11-44 16-44s7 44 17 44h44" stroke="var(--gfx-accent)" fill="none" strokeWidth="2"/>
          <path d="M52 36l-6-11H24M125 7h39" fill="none" stroke="var(--gfx-muted)" />
          <text x="8" y="22" fontSize="11" fill="var(--gfx-ink)">Minor</text>
          <text x="140" y="22" fontSize="11" fill="var(--gfx-ink)">Main</text>
        </svg>
        <p className="max-w-xs">Illustrative trace. A deletion impurity can produce a minor peak. Mass spectrometry helps confirm peak identity.</p>
      </div>}
    </figure>
  )
}
