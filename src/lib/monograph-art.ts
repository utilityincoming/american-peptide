import { isFeaturedMonograph } from './page-meta'
import { BROWSE_SPOTLIGHT } from './peptide-taxonomy'
import type { Peptide } from './peptides'
import { inspectSequence } from './sequence-visualizer'

const spotlight = new Set<string>(BROWSE_SPOTLIGHT)

// Use the same residue parser as the monograph length, including named and
// modified residues. The seed is decorative and never printed as a sequence.
export function monographArt({ slug, sequence }: Pick<Peptide, 'slug' | 'sequence'>) {
  if (!isFeaturedMonograph(slug) && !spotlight.has(slug)) return
  const chain = inspectSequence(sequence, false)
  if (!chain?.residues.length) return
  return {
    seed: chain.residues.map(residue => residue.label).join(''),
    count: chain.residues.length,
  }
}
