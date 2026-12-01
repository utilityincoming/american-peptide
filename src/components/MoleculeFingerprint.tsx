import type { Peptide } from '@/lib/peptides'
import { inspectSequence } from '@/lib/sequence-visualizer'

type Specimen = Pick<Peptide, 'sequence' | 'syntheticFeatures'>

export default function MoleculeFingerprint({ sequence, syntheticFeatures = [] }: Specimen) {
  const chain = inspectSequence(sequence, false)
  const count = chain?.residues.length
  const small = syntheticFeatures.includes('Small molecule')
  const protein = syntheticFeatures.includes('Recombinant protein') || syntheticFeatures.includes('Monoclonal antibody')
  const bridged = Boolean(chain?.nonlinear) || syntheticFeatures.some((feature) => /disulfide|cyclic/i.test(feature))
  const conjugated = syntheticFeatures.some((feature) => /acylation|linker|glycosylated/i.test(feature))
  const scale = small ? 'Small molecule' : protein ? 'Protein' : !count ? 'Length unavailable'
    : count < 15 ? 'Short peptide' : count <= 50 ? 'Medium peptide' : 'Long peptide'
  const topology = [
    bridged && 'Cyclic / bridged',
    conjugated && 'Conjugated',
    !bridged && !conjugated && chain && !chain.annotation && !small && !protein && 'Linear',
  ].filter(Boolean).join(' · ')
  const shade = small ? 'var(--accent-amber)' : protein ? 'var(--accent-purple)' : 'var(--accent-primary)'
  const length = count ? Math.min(count, 50) * 2 : 0

  return (
    <figure className="bench-well mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-1.5">
      <svg viewBox="0 0 132 26" className="h-6 w-32 max-w-full shrink-0" aria-hidden="true">
        {!small && <path d="M4 19h100M34 16v6m70-6v6" fill="none" stroke="var(--ink-secondary)" strokeWidth=".8" />}
        {count != null && <rect x="4" y="16" width={length} height="6" rx="2" fill={shade} />}
        {protein && <path d="M114 17V8h13v9m-10-4h7" fill="none" stroke={shade} strokeWidth="1.6" />}
        {small && <path d="m116 10 5-3 5 3v6l-5 3-5-3z" fill="none" stroke={shade} strokeWidth="1.6" />}
        {bridged && <path d="M30 13Q50-5 70 13" fill="none" stroke="var(--accent-blue)" strokeWidth="1.6" />}
        {conjugated && <path d="M84 16V7h14l5-4" fill="none" stroke="var(--accent-purple)" strokeWidth="1.6" />}
      </svg>
      <figcaption className="min-w-0 text-[11px] leading-snug text-ink-muted">
        <span className="font-medium text-ink">{scale}</span>
        {count != null && <span className="font-scientific"> · {count} aa</span>}
        {topology && <span className="block">{topology}</span>}
      </figcaption>
    </figure>
  )
}
