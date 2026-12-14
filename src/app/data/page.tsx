import { Dataset } from './Dataset'
import { base, current } from './releases'

export const metadata = {
  title: 'Peptide catalog dataset and downloads',
  description: 'Download dated JSON, CSV and NDJSON snapshots with field definitions, licence and citation formats.',
  alternates: { canonical: base },
}

export default function DataPage() {
  return <Dataset release={current} />
}
