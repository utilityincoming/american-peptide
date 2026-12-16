import type { Peptide } from './peptides'

/**
 * The few fields the calculator, tracker and COA tools need to label a
 * compound and fill in its mass. Their server pages map PEPTIDES to these so
 * the client bundle never carries the full monographs in @/lib/peptides.
 */
export type PeptideRef = Pick<Peptide, 'slug' | 'name' | 'pubchemCid' | 'molecularWeight' | 'molecularFormula' | 'sequence'>

export function toPeptideRef(p: Peptide): PeptideRef {
  const ref: PeptideRef = { slug: p.slug, name: p.name }
  if (p.pubchemCid !== undefined) ref.pubchemCid = p.pubchemCid
  if (p.molecularWeight !== undefined) ref.molecularWeight = p.molecularWeight
  if (p.molecularFormula !== undefined) ref.molecularFormula = p.molecularFormula
  if (p.sequence !== undefined) ref.sequence = p.sequence
  return ref
}

export function refLookup(refs: readonly PeptideRef[]): (slug: string) => PeptideRef | undefined {
  const bySlug = new Map(refs.map((r) => [r.slug, r]))
  return (slug) => bySlug.get(slug)
}
