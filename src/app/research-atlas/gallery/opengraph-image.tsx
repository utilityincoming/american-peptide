import { researchShareCard } from '@/lib/research-share'
import { mapSlugs } from '@/lib/map-comparison'
import { OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const alt = 'Molecular gallery — AmericanPeptide.com'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return researchShareCard(
    'Molecular Gallery',
    'Explore peptide structures by formula, mass or PubChem ID.',
    `${mapSlugs.size} ILLUSTRATED COMPOUNDS`,
  )
}
