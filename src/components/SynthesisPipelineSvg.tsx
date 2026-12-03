import { ClipboardList, Layers3, Filter, FileCheck2 } from 'lucide-react'
import type { Peptide } from '@/lib/peptides'
import { inspectSequence } from '@/lib/sequence-visualizer'

export default function SynthesisPipelineSvg({ peptide }: { peptide: Peptide }) {
  const chain = inspectSequence(peptide.sequence, false)
  const count = chain?.residues.length
  const alternative = peptide.components?.length || peptide.syntheticFeatures?.some((feature) =>
    /recombinant|monoclonal|tissue extract|small molecule/i.test(feature),
  )
  const stages = [
    { icon: ClipboardList, label: alternative ? 'Molecular spec' : 'Target spec & salt form', detail: count ? `${count} listed residues` : 'See catalog identity' },
    { icon: Layers3, label: alternative ? 'Production route' : 'SPPS cycles', detail: alternative ? 'See route notes' : count ? `${count} residues in target` : 'Assembly stage' },
    { icon: Filter, label: alternative ? 'Route-specific purification' : 'Prep-HPLC cut', detail: 'Purification check' },
    { icon: FileCheck2, label: alternative ? 'Identity and purity QC' : 'MS + analytical HPLC COA', detail: peptide.molecularWeight ? `${peptide.molecularWeight} Da reference` : 'Identity and purity' },
  ]

  return (
    <figure className="bench-well mb-6 p-3 tabular-nums">
      <figcaption className="mb-3 text-xs font-medium text-ink-muted">Production and verification overview</figcaption>
      <ol className="grid gap-2 md:grid-cols-4">
        {stages.map(({ icon: Icon, label, detail }, i) => (
          <li key={label} className="grid min-w-0 content-start gap-1 rounded-lg border border-hairline bg-panel p-2.5">
            <svg viewBox="0 0 120 32" role="img" aria-label={`Stage ${i + 1}: ${label}`} className="h-8 w-full text-accent">
              <title>{`Stage ${i + 1}: ${label}`}</title>
              <desc>{detail}</desc>
              <circle cx="16" cy="16" r="14" fill="var(--panel)" stroke="currentColor" />
              <Icon x="8" y="8" width="16" height="16" aria-hidden="true" strokeWidth={1.75} />
              {i < stages.length - 1 && <path d="M32 16h79m-5-5 5 5-5 5" fill="none" stroke="currentColor" />}
            </svg>
            <span className="text-xs font-semibold leading-snug">{i + 1}. {label}</span>
            <span className="font-scientific text-[10px] leading-snug text-ink-muted">{detail}</span>
          </li>
        ))}
      </ol>
      {!alternative && <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-hairline pt-3 text-xs text-ink">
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
