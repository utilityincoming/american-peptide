'use client'

import { useState } from 'react'
import Link from 'next/link'
import { updateLibrary, type LibraryEntry } from '@/lib/research-library'

export default function SaveResearch(item: Omit<LibraryEntry, 'note'>) {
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
        Save {item.kind} to workspace
      </button>
      <span role="status" className="text-ink-subtle">{message}</span>
      {message === 'Saved' && <Link href="/workspace#library" className="underline">View library</Link>}
    </span>
  )
}
