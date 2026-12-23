'use client'

import { discoveryEvent } from '@/lib/discovery-events'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { comparisonHref, pairKey } from '@/lib/comparison-ids'

export default function PairPicker({ choices, initial, discovery, guides }: {
  guides: Record<string, string>
  choices: { slug: string; name: string }[]
  initial?: string
  discovery: string
}) {
  const router = useRouter()
  const [first, setFirst] = useState(initial ?? 'semaglutide')
  const [second, setSecond] = useState(initial === 'tirzepatide' ? 'semaglutide' : 'tirzepatide')
  const duplicate = first === second
  const guide = guides[pairKey(first, second)]
  const options = choices.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)
  const field = 'mt-2 block h-13 w-full rounded-md border border-ink-subtle bg-panel px-3 font-serif text-xl text-ink'

  return (
    <form action="/catalog/compare" className="mt-5 text-sm text-ink-muted" onSubmit={event => {
      event.preventDefault()
      if (duplicate) return
      discoveryEvent('comparison_started')
      router.push(comparisonHref([first, second]) + (discovery ? '&' + discovery : ''))
    }}>
      {Array.from(new URLSearchParams(discovery), ([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      <div className="grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
        <label className="min-w-0">First compound
          <select className={field} name="ids" value={first} onChange={e => setFirst(e.target.value)}>{options}</select>
        </label>
        <label className="min-w-0">Second compound
          <select className={field} name="ids" value={second} onChange={e => setSecond(e.target.value)}>{options}</select>
        </label>
        <button disabled={duplicate} className="h-13 rounded-md bg-[var(--crest-wave)] px-8 text-base font-semibold text-surface disabled:opacity-50">
          Compare →
        </button>
      </div>
      <p role="status">{duplicate && 'Choose two different compounds.'}</p>
      {guide && <Link className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline" href={guide}>Read the evidence guide →</Link>}
    </form>
  )
}
