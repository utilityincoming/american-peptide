'use client'

import { useState } from 'react'
import Link from 'next/link'
import { updateLibrary, type LibraryEntry } from '@/lib/research-library'

export default function SaveResearch({ studyName, ...item }: Omit<LibraryEntry, 'note'> & { studyName?: string }) {
  const [message, setMessage] = useState('')
  function save() {
    try {
      updateLibrary((entries) => entries.some((e) => e.kind === item.kind && e.value === item.value)
        ? entries
        : [{ ...item, note: '' }, ...entries])
      setMessage('Saved')
    } catch {
      setMessage('Unable to save. Check browser storage and library limits.')
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      <button type="button" onClick={save} className="min-h-9 text-accent hover:underline">
        {studyName ? <>Save study<span className="sr-only"> · {studyName}</span></> : <>Save {item.kind} to workspace</>}
      </button>
      <span role="status" className="text-ink-subtle">{message}</span>
      {message === 'Saved' && !studyName && <Link href="/workspace#library" className="underline">View library</Link>}
    </span>
  )
}
