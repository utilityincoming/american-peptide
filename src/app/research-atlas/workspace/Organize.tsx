import { useState } from 'react'
import { identity, importRecords, mergeRecords, parseTags, type Saved } from './collection'
import { update } from './Save'

const field = 'mt-1 min-h-11 w-full rounded-md border border-hairline-strong bg-surface px-3 text-base'
const action = 'inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline'

export function Annotation({ item, onSave }: { item: Saved; onSave: () => void }) {
  const [editing, setEditing] = useState<Saved | null>(null)
  const [error, setError] = useState(false)
  if (!editing) return (
    <div className="mt-3 border-t border-hairline pt-2 text-sm">
      {item.collection && <p className="font-semibold">{item.collection}</p>}
      {!!item.tags?.length && <ul className="my-2 flex flex-wrap gap-2">
        {item.tags.map(tag => <li key={tag} className="max-w-full rounded-md bg-fill px-2 py-1">{tag}</li>)}
      </ul>}
      {item.note && <div className="mt-3">
        <p className="text-xs font-semibold text-ink-muted">Personal note</p>
        <p className="mt-1 whitespace-pre-wrap">{item.note}</p>
      </div>}
      <button className={action} onClick={() => setEditing(item)}>Edit collection, tags and note</button>
    </div>
  )
  return (
    <form className="mt-3 grid gap-3 border-t border-hairline pt-4 text-sm" onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const value = (name: string) => String(data.get(name) ?? '').trim()
      const next = { ...item, collection: value('collection'), tags: parseTags(value('tags')), note: value('note') }
      const success = update(list => {
        const index = list.findIndex(record => identity(record) === identity(item))
        if (index < 0 || JSON.stringify(list[index]) !== JSON.stringify(editing)) throw new Error('Record changed')
        return list.map((r, i) => i === index ? next : r)
      })
      setError(!success)
      if (success) {
        setEditing(null)
        onSave()
      }
    }}>
      <label>Collection name
        <input name="collection" list="collection-names" className={field} placeholder="Choose or type a new name"
          defaultValue={item.collection} maxLength={80} />
      </label>
      <label>Tags separated by commas
        <input name="tags" className={field} defaultValue={item.tags?.join(',')} maxLength={500} />
      </label>
      <label>Personal note
        <textarea name="note" rows={4} maxLength={4000} defaultValue={item.note} className={field + ' py-2'} />
      </label>
      {error && <p role="alert">Changes could not be saved. Check storage or reopen the editor if this record changed in another tab.</p>}
      <div className="flex gap-5">
        <button className="reference-button min-h-11">Save changes</button>
        <button className={action} type="button" onClick={() => { setEditing(null); setError(false) }}>Cancel</button>
      </div>
    </form>
  )
}

export function Restore({ onRestore }: { onRestore: () => void }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<Saved[] | null>(null)
  return (
    <div className="mb-4 text-sm">
      <label className={action + ' relative cursor-pointer rounded-sm focus-within:outline-2'}>
        Import JSON
        <input type="file" accept=".json,application/json" className="absolute inset-0 w-full cursor-pointer opacity-0"
          onChange={async e => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setPending(null)
            setMessage('')
            if (file.size > 16 * 1024 * 1024) return setMessage('Choose a backup smaller than 16 MB.')
            try {
              setPending(importRecords(await file.text()))
            } catch {
              setMessage('Invalid workspace backup. No records were imported.')
            }
          }} />
      </label>
      {pending && (
        <div className="rounded-lg border border-hairline bg-panel px-4 pt-4">
          <p>{pending.length} records in this backup. Only new records will be added. Existing notes and tags take priority.</p>
          <div className="flex gap-5">
            <button className={action} onClick={() => {
              let added = 0
              const ok = update(current => {
                const next = mergeRecords(current, pending)
                added = next.length - current.length
                return next
              })
              setMessage(ok ? added + ' added · ' + (pending.length - added) + ' duplicates skipped'
                : 'Import failed. Check available browser storage.')
              if (ok) onRestore()
              setPending(null)
            }}>Import new records</button>
            <button className={action} onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
      <p role="status">{message}</p>
    </div>
  )
}
