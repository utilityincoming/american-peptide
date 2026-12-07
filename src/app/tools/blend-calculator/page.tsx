import BlendCalculator from './BlendCalculator'
import { readBlendState } from '@/lib/blend-math'
import { toBlendPeptide } from '@/lib/blend-screen-core'
import { PEPTIDES } from '@/lib/peptides'

// Slim records for the compatibility screen; full monographs stay server-side.
const BLEND_CATALOG = PEPTIDES.map(toBlendPeptide)

export default async function BlendPage({ searchParams }: { searchParams: Promise<{ blend?: string | string[] }> }) {
  const { blend } = await searchParams
  const initial = typeof blend === 'string' ? readBlendState(new URLSearchParams({ blend }).toString()) : null
  return <BlendCalculator key={JSON.stringify(initial)} initial={initial} catalog={BLEND_CATALOG} />
}
