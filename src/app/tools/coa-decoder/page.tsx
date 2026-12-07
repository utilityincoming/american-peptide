import { LISTED_PEPTIDES, PEPTIDES } from '@/lib/peptides'
import { toPeptideRef } from '@/lib/peptide-ref'
import { toCoaPeptide } from '@/lib/coa-core'
import CoaDecoder from './CoaDecoder'

// Server wrapper: hands the client tool slim catalog records (listed names for
// the picker, detection fields for grading) so the full monographs in
// @/lib/peptides stay out of the browser bundle.
const PEPTIDE_REFS = LISTED_PEPTIDES.map(toPeptideRef)
const COA_CATALOG = PEPTIDES.map(toCoaPeptide)

export default function Page() {
  return <CoaDecoder peptides={PEPTIDE_REFS} coaCatalog={COA_CATALOG} />
}
