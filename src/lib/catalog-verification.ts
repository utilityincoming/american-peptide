import type { Peptide } from './peptides'
import { getPubchemVerification } from './verification'

// A name lookup can find a related deposit. Only the catalog CID and a
// compatible formula support verification of the form shown to the reader.
export function catalogVerification(peptide?: Pick<Peptide, 'slug' | 'pubchemCid' | 'molecularFormula'>) {
  if (!peptide?.pubchemCid) return undefined
  const record = getPubchemVerification(peptide.slug)
  if (record?.cid !== peptide.pubchemCid) return undefined
  if (peptide.molecularFormula && record.molecularFormula !== peptide.molecularFormula) return undefined
  return record
}
