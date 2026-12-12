import HplcCutSimulator from './HplcCutSimulator'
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
            <svg viewBox="0 0 36 32" aria-hidden="true" focusable="false" className="h-7 w-9 text-accent">
              <path d={marks[i]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
            <span className="text-xs font-semibold leading-snug">{i + 1}. {title}</span>
            <span className="font-scientific text-[10px] leading-snug text-ink-muted">{detail}</span>
          </li>
        ))}
      </ol>
      {!alternative && chain && <HplcCutSimulator residues={chain.residues.length} />}
    </figure>
  )
}
