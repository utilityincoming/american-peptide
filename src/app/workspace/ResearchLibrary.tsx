'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  entryHref, libraryJson, mergeLibrary, parseLibrary, snapshot, subscribe, updateLibrary,
  type LibraryEntry,
} from '@/lib/research-library'

const action = 'min-h-10 text-sm font-medium text-accent hover:underline'
const field = 'w-full rounded-lg border border-hairline-strong bg-surface p-3 text-sm text-ink'

function readEntries(raw: string) {
  try {
    return raw ? parseLibrary(raw) : []
  } catch {
    return null
  }
}

export default function ResearchLibrary() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '')
  const entries = readEntries(raw)
  const [message, setMessage] = useState('')
  if (!entries) return <p role="alert">Unable to read the library. Your stored data is unchanged.</p>

  function apply(change: (list: LibraryEntry[]) => LibraryEntry[], success: string) {
    try {
      updateLibrary(change)
      setMessage(success)
      return true
    } catch {
      setMessage('Could not save changes. Check browser storage and library limits.')
      return false
    }
  }

  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([libraryJson(entries ?? [])], { type: 'application/json' }))
    link.download = 'research-library.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <section id="library" className="space-y-4 rounded-2xl border border-hairline bg-fill p-5">
      <h2 className="text-xl font-semibold">Research library · {entries.length}</h2>
      <p className="text-sm text-ink-subtle">
        Save comparisons, watchlist papers, trials and decoded reports here. Backups include this
        library and its notes only. Import merges distinct entries. Library limit of 500 items and 2 MB.
      </p>
      <div className="flex flex-wrap items-center gap-x-5">
        <button type="button" className={action} onClick={download}>Download JSON backup</button>
        <label className="min-w-0 text-sm">
          Import JSON
          <input type="file" accept=".json" className="block w-full max-w-60 text-xs" onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            try {
              if (file.size > 2000000) throw new Error('Too large')
              const incoming = parseLibrary(await file.text())
              apply((list) => mergeLibrary(list, incoming), 'Library merged.')
            } catch {
              setMessage('Invalid or oversized backup. No changes made.')
            }
          }} />
        </label>
      </div>
      <form onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const title = String(new FormData(form).get('title')).trim()
        if (title && apply((list) => [{ kind: 'note', title, value: '', note: '' }, ...list], 'Note created.')) form.reset()
      }}>
        <input className={field} name="title" placeholder="Research note title" aria-label="Research note title" maxLength={200} required />
        <button className={action}>Create note</button>
      </form>
      <p role="status" className="text-sm text-ink-subtle">{message}</p>
      {entries.map((entry, index) => {
        const href = entryHref(entry)
        const key = JSON.stringify(entry)
        return (
          <details key={key + index} className="border-t border-hairline pt-3 [overflow-wrap:anywhere]">
            <summary className="cursor-pointer text-sm font-medium">{entry.kind} · {entry.title}</summary>
            {href && <Link className={action} href={href}>Open {entry.kind}</Link>}
            {entry.kind === 'report' && <pre className="my-3 whitespace-pre-wrap text-xs">{entry.value}</pre>}
            <form className="mt-3" onSubmit={(event) => {
              event.preventDefault()
              const note = String(new FormData(event.currentTarget).get('note'))
              apply((list) => {
                if (JSON.stringify(list[index]) !== key) throw new Error('Changed entry')
                list[index] = { ...entry, note }
                return list
              }, 'Notes saved.')
            }}>
              <label className="text-sm">Research or verification notes
                <textarea name="note" className={field} maxLength={10000} defaultValue={entry.note} />
              </label>
              <div className="flex justify-between">
                <button className={action}>Save notes</button>
                <button type="button" className={action} onClick={() => {
                  if (window.confirm('Remove this entry and its notes?')) {
                    apply((list) => list.filter((e, i) => i !== index || JSON.stringify(e) !== key), 'Entry removed.')
                  }
                }}>Remove</button>
              </div>
            </form>
          </details>
        )
      })}
    </section>
  )
}
