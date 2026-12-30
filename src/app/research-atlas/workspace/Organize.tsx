import { useState } from 'react'
import { identity, importRecords, mergeRecords, reviewBackup, parseTags, type Saved } from './collection'
import { update } from './Save'

const field = 'mt-1 min-h-11 w-full rounded-md border border-hairline-strong bg-surface px-3 text-base'
const action = 'inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline'

function Details({ item, label }: { item: Saved; label: string }) {
  return (
    <div className="min-w-0 rounded-md bg-surface p-3 wrap-anywhere">
      <p className="font-semibold">{label}</p>
      <p>{item.collection || 'No collection'} · {item.tags?.join(', ') || 'No tags'}</p>
      <p className="mt-2 whitespace-pre-wrap">{item.note || 'No note'}</p>
    </div>
  )
}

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
  const changed = JSON.stringify(item) !== JSON.stringify(editing)
  return (
    <form className="mt-3 grid gap-3 border-t border-hairline pt-4 text-sm" onSubmit={event => {
      event.preventDefault()
      if (changed) return
      const data = new FormData(event.currentTarget)
      const value = (name: string) => String(data.get(name) ?? '').trim()
      const next = { ...item, collection: value('collection'), tags: parseTags(value('tags')), note: value('note') }
      const success = update(list => {
        const index = list.findIndex(record => identity(record) === identity(item))
        if (index < 0 || JSON.stringify(list[index]) !== JSON.stringify(item)) throw new Error('Record changed')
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
          defaultValue={editing.collection} maxLength={80} />
      </label>
      <label>Tags separated by commas
        <input name="tags" className={field} defaultValue={editing.tags?.join(',')} maxLength={500} />
      </label>
      <label>Personal note
        <textarea name="note" rows={4} maxLength={4000} defaultValue={editing.note} className={field + ' py-2'} />
      </label>
      {changed && (
        <div role="alert">
          <p className="mb-2">This record changed in another tab. Review the latest version before replacing it. Cancel to keep the latest version.</p>
          <Details item={item} label="Latest saved version" />
        </div>
      )}
      {error && <p role="alert">Changes could not be saved. Check storage or reopen the editor if this record changed in another tab.</p>}
      <div className="flex gap-5">
        {changed
          ? <button type="button" className="reference-button min-h-11" onClick={() => { setEditing(item); setError(false) }}>Review my draft before saving</button>
          : <button className="reference-button min-h-11">Save changes</button>}
        <button className={action} type="button" onClick={() => { setEditing(null); setError(false) }}>Cancel</button>
      </div>
    </form>
  )
}

export function Restore({ items }: { items: Saved[] }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<{ before: Saved[]; records: Saved[] } | null>(null)
  const [replace, setReplace] = useState(new Set<string>())
  function preview(records: Saved[]) {
    setReplace(new Set())
    setPending({ before: items, records })
  }
  const review = pending && reviewBackup(pending.before, pending.records)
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
              preview(importRecords(await file.text()))
            } catch {
              setMessage('Invalid workspace backup. No records were imported.')
            }
          }} />
      </label>
      {pending && review && (
        <div className="rounded-lg border border-hairline bg-panel px-4 pt-4">
          {pending.before !== items ? (
            <div role="alert">
              <p>The workspace changed. Review the backup again before importing.</p>
              <button className={action} onClick={() => preview(pending.records)}>Review again</button>
            </div>
          ) : (
            <>
              <p>{review.additions.length} new · {pending.records.length - review.additions.length} duplicates</p>
              {review.conflicts.length > 0 && <p className="mt-2">Local annotations stay unless you select a replacement. Each replacement includes the collection, tags and note.</p>}
              {review.conflicts.map(({ local, backup }) => {
                const key = identity(local)
                return (
                  <fieldset key={key} className="mt-4 min-w-0 border-t border-hairline pt-2">
                    <legend className="max-w-full font-medium wrap-anywhere">{local.title}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Details item={local} label="On this device" />
                      <Details item={backup} label="In backup" />
                    </div>
                    <label className="flex min-h-11 items-center gap-2">
                      <input type="checkbox" checked={replace.has(key)} onChange={event => {
                        const next = new Set(replace)
                        if (event.target.checked) next.add(key)
                        else next.delete(key)
                        setReplace(next)
                      }} />
                      Use backup annotations
                    </label>
                  </fieldset>
                )
              })}
            </>
          )}
          <div className="flex flex-wrap gap-x-5">
            {pending.before === items && <button className={action} onClick={() => {
              const ok = update(current => {
                if (current !== pending.before) throw new Error('Workspace changed')
                return mergeRecords(current, pending.records, replace)
              })
              const added = review.additions.length
              const skipped = pending.records.length - added - replace.size
              setMessage(ok ? added + ' added · ' + skipped + ' duplicates skipped' +
                (replace.size ? ' · ' + replace.size + ' updated' : '')
                : 'Import failed. Check browser storage and review the backup again.')
              if (ok) setPending(null)
            }}>{replace.size ? 'Import and update ' + replace.size + ' saved' : 'Import new records'}</button>}
            <button className={action} onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
      <p role="status">{message}</p>
    </div>
  )
}
