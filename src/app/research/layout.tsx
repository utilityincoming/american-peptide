import type { Metadata } from 'next'

const SITE = 'https://americanpeptide.com'

// Rendered per request so the middleware's nonce CSP (src/lib/csp.ts) can
// cover this page and /research/pass: they render model output and start
// payment, so script-src here carries no 'unsafe-inline'.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Peptide Agent — AI Peptide Research',
  description:
    'Ask the Peptide Agent about peptide mechanisms, synthesis, clinical evidence, and compound profiles — citation-backed answers sourced from PubMed, PubChem, and ClinicalTrials.gov.',
  alternates: { canonical: `${SITE}/research` },
  openGraph: {
    title: 'Peptide Agent — AI-Powered Peptide Research',
    description:
      'AI-powered peptide research with citation-backed answers — mechanisms, synthesis, clinical evidence, compound profiles.',
    url: `${SITE}/research`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Peptide Agent | AmericanPeptide.com',
    description:
      'AI-powered Peptide Agent for peptide mechanisms, clinical evidence, and synthesis — citation-backed answers.',
  },
}

export default function ResearchLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
