import { researchShareCard } from '@/lib/research-share'
import { RESEARCH_AREAS } from '@/lib/research-areas'
import { OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const alt = 'Peptide Research Areas — AmericanPeptide.com'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return researchShareCard(
    'Research Areas',
    'Browse research guides, cited monographs and comparisons.',
    `${RESEARCH_AREAS.length} RESEARCH GUIDES`,
  )
}
