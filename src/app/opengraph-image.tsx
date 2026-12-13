import { ImageResponse } from 'next/og'
import { glassBackground, ogImage, loadOgFonts, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const alt = 'AmericanPeptide.com — Cited peptide research'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  const fonts = await loadOgFonts()
  return new ImageResponse(
    ogImage({
      glass: await glassBackground(),
      eyebrow: 'Research reference',
      title: 'Peptide research',
      subtitle: 'Ask a peptide question. Get the sources.',
    }),
    { ...size, fonts },
  )
}
