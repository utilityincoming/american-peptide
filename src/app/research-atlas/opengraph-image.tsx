import { researchShareCard } from '@/lib/research-share'
import { homeAtlas } from '@/lib/home-atlas'
import { OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const alt = 'Peptide Research Atlas — AmericanPeptide.com'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return researchShareCard(
    'Research Atlas',
    'Explore receptors, mechanisms and the studies behind each connection.',
    `${homeAtlas.length} ILLUSTRATED COMPOUNDS`,
  )
}
