import { PEPTIDES } from '@/lib/peptides'
import { toPeptideRef } from '@/lib/peptide-ref'
import { toBlendPeptide } from '@/lib/blend-screen-core'
import CalculatorBeta from './CalculatorBeta'

// Server wrapper: hands the client tool slim catalog refs so the full
// monographs in @/lib/peptides stay out of the browser bundle.
const PEPTIDE_REFS = PEPTIDES.map(toPeptideRef)
const BLEND_CATALOG = PEPTIDES.map(toBlendPeptide)

export default function Page() {
  return <CalculatorBeta peptides={PEPTIDE_REFS} blendCatalog={BLEND_CATALOG} />
}
