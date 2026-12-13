import { analyses } from '@/lib/estimands'
import { catalogClaims, isLoadBearing } from '@/lib/evidence/from-catalog'
import { TIERS, computeEvidenceFloor } from '@/lib/evidence/types'
import { ImageResponse } from 'next/og'
import { glassBackground, ogImage, loadOgFonts, categoryAccent, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'
import { PEPTIDES, getPeptideBySlug } from '@/lib/peptides'
import { catalogCodes } from '@/lib/peptide-properties'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

// Pre-render one share image per catalog molecule, matching the detail page.
export function generateStaticParams() {
  return PEPTIDES.map((p) => ({ slug: p.slug }))
}

const label = (s: string) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = getPeptideBySlug(slug)
  const category = p?.categories?.[0]
  const fonts = await loadOgFonts()

  const sequence = p?.sequence ? catalogCodes(p.sequence).join('') : undefined
  const analysis = analyses[slug]
  const chips = [p?.fdaApproved ? 'FDA-approved' : 'Research reference']
  const floor = p && computeEvidenceFloor(catalogClaims(p), isLoadBearing)
  if (floor) chips.push(`Evidence floor · ${TIERS[floor.floor].short}`)
  if (p?.molecularWeight) chips.push(`${p.molecularWeight.toLocaleString('en-US')} Da`)
  if (sequence) chips.push(`${sequence.length} residues`)

  return new ImageResponse(
    ogImage({
      eyebrow: category ? label(category) : 'Research peptide',
      title: p?.name ?? 'Peptide',
      glass: analysis ? await glassBackground() : undefined,
      subtitle: analysis ? `${analysis.trial} trial data · ${analysis.weeks} weeks` : p?.shortDescription,
      accent: categoryAccent(category),
      sequence,
      residues: sequence?.length,
      chips,
    }),
    { ...size, fonts },
  )
}
