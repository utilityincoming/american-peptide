import { ArrowRight, ClipboardList, Layers3, Filter, FileCheck2 } from 'lucide-react'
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
    { icon: Layers3, label: alternative ? 'Production route' : 'SPPS coupling cycles', detail: alternative ? 'See route notes' : count ? `${count} residues in spec` : 'Assembly stage' },
    { icon: Filter, label: alternative ? 'Route-specific purification' : 'Prep-HPLC purification', detail: 'Purification check' },
    { icon: FileCheck2, label: alternative ? 'Identity and purity QC' : 'MS + analytical HPLC COA', detail: peptide.molecularWeight ? `${peptide.molecularWeight} Da reference` : 'Identity and purity' },
  ]

  return (
    <figure className="bench-well mb-6 p-3">
      <figcaption className="mb-3 text-xs font-medium text-ink-muted">Production and verification overview</figcaption>
      <ol className="grid gap-2 md:grid-cols-4">
        {stages.map(({ icon: Icon, label, detail }, i) => (
          <li key={label} className="grid min-w-0 content-start gap-1 rounded-lg border border-hairline bg-panel p-2.5">
            <span className="flex items-center justify-between gap-2 text-accent">
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
              <span className="flex items-center gap-1">
                <span className="font-scientific text-[10px] text-ink-muted">{String(i + 1).padStart(2, '0')}</span>
                {i < stages.length - 1 && <ArrowRight aria-hidden="true" className="h-3 w-3 rotate-90 md:rotate-0" />}
              </span>
            </span>
            <span className="text-xs font-semibold leading-snug">{label}</span>
            <span className="font-scientific text-[10px] leading-snug text-ink-muted">{detail}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
