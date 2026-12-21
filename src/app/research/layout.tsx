import type { Metadata } from 'next'

const SITE = 'https://americanpeptide.com'

// Rendered per request so the middleware's nonce CSP (src/lib/csp.ts) can
// cover this page and /research/pass: they render model output and start
// payment, so script-src here carries no 'unsafe-inline'.
export const dynamic = 'force-dynamic'

const title = 'AI Peptide Research Assistant | American Peptide'
const description =
  'Ask peptide research questions and explore scientific evidence with AI-powered answers and citations from PubMed, PubChem and ClinicalTrials.gov.'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${SITE}/research` },
  openGraph: {
    title,
    description,
    url: `${SITE}/research`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
}

export default function ResearchLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
