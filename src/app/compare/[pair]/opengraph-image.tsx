import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { COMPARISONS, getComparison } from '@/lib/comparisons'
import { ogImage, loadOgFonts, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export function generateStaticParams() {
  return COMPARISONS.map(c => ({ pair: c.slug }))
}

export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const comparison = getComparison((await params).pair)
  if (!comparison) notFound()
  return new ImageResponse(ogImage({
    eyebrow: 'Research comparison',
    title: `${comparison.aName} vs ${comparison.bName}`,
    subtitle: comparison.metaDescription,
    chips: [comparison.aPill, comparison.bPill],
  }), { ...size, fonts: await loadOgFonts() })
}
