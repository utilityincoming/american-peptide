import type { Metadata } from 'next'
import Toolkit from '@/components/Toolkit'

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Browse the peptide sequence, catalog comparison, clinical trial, and lab tools.',
  alternates: { canonical: '/tools' },
}

export default function ToolsPage() {
  return (
    <div className="pb-10">
      <Toolkit title="Tools" subtitle="Calculators, sequence tools, trial search, and lab utilities." heading="h1" exclude={['/research', '/compounds']} />
    </div>
  )
}
