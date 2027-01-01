import { ImageResponse } from 'next/og'
import { loadOgFonts, OG_SIZE, ogImage } from '@/lib/og'

export async function researchShareCard(title: string, description: string, count: string) {
  return new ImageResponse(
    ogImage({ title, eyebrow: count, subtitle: description, footer: 'Research use only' }),
    { ...OG_SIZE, fonts: await loadOgFonts() },
  )
}
