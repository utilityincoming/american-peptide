import BlendCalculator from './BlendCalculator'
import { readBlendState } from '@/lib/blend-math'

export default async function BlendPage({ searchParams }: { searchParams: Promise<{ blend?: string | string[] }> }) {
  const { blend } = await searchParams
  const initial = typeof blend === 'string' ? readBlendState(new URLSearchParams({ blend }).toString()) : null
  return <BlendCalculator key={JSON.stringify(initial)} initial={initial} />
}
