import { PEPTIDES } from '@/lib/peptides'
import { toPeptideRef } from '@/lib/peptide-ref'
import Tracker from './Tracker'

// Server wrapper: hands the client tool slim catalog refs so the full
// monographs in @/lib/peptides stay out of the browser bundle.
const PEPTIDE_REFS = PEPTIDES.map(toPeptideRef)

export default function Page() {
  return <Tracker peptides={PEPTIDE_REFS} />
}
