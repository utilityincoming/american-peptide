import { researchShareCard } from '@/lib/research-share'
import { mapSlugs } from '@/lib/map-comparison'
import { OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const alt = 'Compare peptide molecular maps — AmericanPeptide.com'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return researchShareCard(
    'Molecular Maps',
    'Compare structures, molecular mass and study records side by side.',
    `${mapSlugs.size} ILLUSTRATED COMPOUNDS`,
  )
}
