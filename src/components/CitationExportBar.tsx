'use client'
import { useState } from 'react'
import { citationFormats, type CitationSnapshot } from '@/lib/citation-export'

export default function CitationExportBar({ snapshot }: { snapshot: CitationSnapshot }) {
  const [status,setStatus] = useState('')
  const [fallback,setFallback] = useState('')
  async function copy(key: 'url' | 'json' | 'bib', label: string) {
    const text = citationFormats(snapshot)[key]
    try {
      await navigator.clipboard.writeText(text)
      setFallback('')
      setStatus(label + ' copied.')
    } catch { setFallback(text); setStatus('Select and copy the export below.') }
  }
  return <section aria-label="Citation and snapshot exports" className="bench-well my-4 flex flex-wrap items-center gap-3 p-3 text-sm text-ink tabular-nums">
    {([['bib','BibTeX'],['json','JSON Summary'],['url','Shareable Link']] as const).map(([key,label]) =>
      <button key={key} className="min-h-11 underline" onClick={() => copy(key,label)}>Copy {label}</button>)}
    <span role="status">{status}</span>
    {fallback && <textarea aria-label="Export text" className="w-full bg-panel" readOnly value={fallback} onFocus={e => e.target.select()} />}
  </section>
}
