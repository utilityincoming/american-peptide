'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import HomeSearch from '@/components/HomeSearch'
import { discoveryEvent } from '@/lib/discovery-events'

const CompoundResults = dynamic(() => import('./CompoundResults'), {
  loading: () => <p role="status">Loading PubChem lookup…</p>,
})

export default function CompoundLookup({ children }: { children: React.ReactNode }) {
  const [name, setName] = useState('')
  const [external, setExternal] = useState(false)
  const [request, setRequest] = useState(0)

  function change(value: string) {
    setName(value)
    setRequest(0)
  }

  function submit() {
    if (!name.trim() || name.trim().length > 200) return
    discoveryEvent('pubchem_lookup')
    setRequest(n => n + 1)
  }

  return (
    <div id="pubchem-search" className="mt-5 scroll-mt-32">
      <div role="group" aria-label="Search source" className="inline-flex rounded-xl border border-hairline-strong bg-panel p-1">
        {['Catalog', 'PubChem'].map(source => (
          <button type="button" key={source} aria-pressed={external === (source === 'PubChem')}
            className="min-h-11 rounded-lg px-5 text-sm font-semibold text-ink aria-pressed:bg-[#10545a] aria-pressed:text-white"
            onClick={() => { setExternal(source === 'PubChem'); setRequest(0) }}>
            {source}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        {external ? 'Select “Look up” to send the compound name to PubChem (NIH). Check the CID to distinguish similar records.'
          : 'Search profiles, aliases, sequences and research tools.'}
      </p>
      <HomeSearch lookup={{ name, change, external, submit }}>{children}</HomeSearch>
      {external && name.trim().length > 200 && <p role="alert">Enter a compound name up to 200 characters long.</p>}
      {external && request > 0 && <CompoundResults key={request} name={name.trim()} />}
    </div>
  )
}
