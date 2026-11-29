import { ImageResponse } from 'next/og'
import { getPeptideBySlug } from '@/lib/peptides'
import { ogImage, loadOgFonts, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const alt = 'AmericanPeptide.com — Cited peptide research'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  const fonts = await loadOgFonts()
  const peptide = getPeptideBySlug('bpc-157')
  const chips = ['Research reference']
  if (peptide?.molecularWeight) chips.push(`${peptide.molecularWeight.toLocaleString('en-US')} Da`)
  if (peptide?.sequence) chips.push(`${peptide.sequence.length} residues`)
  return new ImageResponse(
    ogImage({
      eyebrow: 'Cited peptide research · BPC-157 sequence',
      title: 'American Peptide',
      sequence: peptide?.sequence,
      residues: peptide?.sequence?.length,
      chips,
    }),
    { ...size, fonts },
  )
}
