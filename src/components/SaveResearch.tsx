'use client'

import { useState } from 'react'
import Link from 'next/link'
import { discoveryEvent } from '@/lib/discovery-events'
import { updateLibrary, type LibraryEntry } from '@/lib/research-library'

export default function SaveResearch({ studyName, ...item }: Omit<LibraryEntry, 'note'> & { studyName?: string }) {
  const [message, setMessage] = useState('')
  function save() {
    try {
      let added = false
      updateLibrary(entries => {
        if (entries.some(e => e.kind === item.kind && e.value === item.value)) return entries
        added = true
        return [{ ...item, note: '' }, ...entries]
      })
      if (added) discoveryEvent('research_saved')
      setMessage('Saved')
    } catch {
      setMessage('Unable to save. Check browser storage and library limits.')
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      <button type="button" onClick={save} className="min-h-11 text-accent hover:underline">
        {studyName ? <>Save study<span className="sr-only"> · {studyName}</span></> : <>Save {item.kind} to workspace</>}
      </button>
      <span role="status" className="text-ink-muted">{message}</span>
      {message === 'Saved' && !studyName && <Link href="/workspace#library" className="underline">View library</Link>}
    </span>
  )
}
