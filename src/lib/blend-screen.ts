import { PEPTIDES } from './peptides'
import { screenBlendWith, toBlendPeptide, type BlendMember, type BlendScreen } from './blend-screen-core'

export * from './blend-screen-core'

const BLEND_CATALOG = PEPTIDES.map(toBlendPeptide)

/** Screens a blend against the full peptide catalog. */
export function screenBlend(members: BlendMember[], pH: number): BlendScreen {
  return screenBlendWith(members, pH, BLEND_CATALOG)
}
