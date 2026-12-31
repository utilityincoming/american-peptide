import { mapSlugs } from '@/lib/map-comparison'
import { mapEntry } from '@/lib/map-entries'
import { ImageResponse } from 'next/og'
import { ogImage, loadOgFonts, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'
import { PEPTIDES, getPeptideBySlug } from '@/lib/peptides'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

// Pre-render one share image per catalog molecule, matching the detail page.
export function generateStaticParams() {
  return PEPTIDES.map((p) => ({ slug: p.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = getPeptideBySlug(slug)
  const entry = mapSlugs.has(slug) ? mapEntry(slug) : undefined
  return new ImageResponse(
    ogImage({
      eyebrow: 'Peptide profile',
      title: p?.name ?? 'Peptide',
      entry,
      footer: entry ? 'PubChem CID ' + entry.cid : 'Research reference',
    }),
    { ...size, fonts: await loadOgFonts() },
  )
}
