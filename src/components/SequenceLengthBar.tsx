import { ModificationStrip } from './graphics/StructureDiagram'
import type { Peptide } from '@/lib/peptides'
import { inspectSequence } from '@/lib/sequence-visualizer'

export type Specimen = Pick<Peptide, 'name' | 'sequence' | 'syntheticFeatures' | 'molecularWeight' | 'components'>

export default function SequenceLengthBar({ peptide }: { peptide: Specimen }) {
  if (peptide.name === 'Retatrutide') return <ModificationStrip />
  const chain = inspectSequence(peptide.sequence, false)
  const count = chain?.residues.length
  const features = peptide.syntheticFeatures ?? []
  const tags = [
    ...(peptide.components?.length ? ['Blend'] : []),
    ...features.filter(f => /disulfide|cyclic|acylation|linker|small molecule|complex|recombinant|tissue extract|glycosylated|antibody/i.test(f)),
  ]
  if (!tags.length && chain && !chain.annotation) tags.push('Linear backbone')
  const label = [count && `${count} aa`, peptide.molecularWeight && `${peptide.molecularWeight} Da`, ...tags].filter(Boolean).join(' · ') || 'Sequence and mass unavailable'
  return <figure className="min-w-0 rounded-lg border border-hairline bg-panel px-3 py-2 text-ink">
    <svg viewBox="0 0 256 12" className="mb-1 h-3 w-full text-accent" preserveAspectRatio="none" role="img" aria-label={label}>
      <title>{`${peptide.name} backbone`}</title><desc>{count ? 'Each mark represents one listed residue, up to 64.' : 'No parsed sequence available.'}</desc>
      <path d="M1 6H255" stroke="currentColor" strokeOpacity="1" strokeDasharray={count ? undefined : '2 4'} />
      {count ? <path aria-hidden="true" fill="currentColor" d={Array.from({ length: Math.min(count, 64) }, (_, i) => `M${i * 4} 2h3v8h-3z`).join(' ')} /> : null}
    </svg>
    <figcaption className="font-scientific text-xs">{label}</figcaption>
  </figure>
}
