import type { Metadata } from 'next'
import StatusApp from './StatusApp'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'
import { fitTitle } from '@/lib/page-meta'

const SITE = 'https://americanpeptide.com'
const PATH = '/status'
const title = 'U.S. Peptide Rules & Pharmacy Shipping Tracker'
const description =
  'Look up federal peptide pathways, state pharmacy licensing, and shipping notes. Informational tracking of compounding status — not legal or medical advice.'

export const metadata: Metadata = {
  title: fitTitle(title),
  description,
  alternates: { canonical: `${SITE}${PATH}` },
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title,
    description,
    url: `${SITE}${PATH}`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
}

export default function StatusPage() {
  return <StatusApp />
}
