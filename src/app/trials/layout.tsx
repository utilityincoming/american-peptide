import type { Metadata } from 'next'

const SITE = 'https://americanpeptide.com'
const url = `${SITE}/trials`

const title = 'Peptide Clinical Trials | Search and Read Study Records'
const description =
  'Search ClinicalTrials.gov by peptide, condition or NCT number. Use the STEP 1 example to interpret trial phases, recruitment status and primary endpoints.'

const pageLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: title,
  description,
  url,
  audience: { '@type': 'Audience', audienceType: 'Researcher' },
  isBasedOn: 'https://clinicaltrials.gov/',
  citation: ['https://clinicaltrials.gov/study/NCT03548935', 'https://pubmed.ncbi.nlm.nih.gov/33567185/'],
}

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
    { '@type': 'ListItem', position: 2, name: 'Clinical Trials', item: url },
  ],
}

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${SITE}/trials` },
  openGraph: {
    title,
    description,
    url: `${SITE}/trials`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
}

export default function TrialsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      {children}
    </>
  )
}
