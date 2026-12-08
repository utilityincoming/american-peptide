import type { Metadata } from 'next'
import Toolkit from '@/components/Toolkit'

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Browse the peptide sequence, catalog comparison, clinical trial, and lab tools.',
  alternates: { canonical: '/tools' },
}

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <Toolkit title="Tools" subtitle="Calculators, sequence tools, trial search, and lab utilities." heading="h1" exclude={['/research', '/compounds']} />
    </div>
  )
}
