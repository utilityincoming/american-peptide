'use client'

import { useEffect, useState } from 'react'
import { exportCollection, identity, importNotice, kinds } from './collection'
import { Annotation, Restore } from './Organize'
import { emptyView } from './view'
import { setView, useView } from './use-view'
import { useScrollMemory } from '../use-atlas-search'
import { update, useCollection } from './Save'

const button = 'min-h-11 rounded-md border border-hairline-strong px-3 text-sm font-medium text-accent hover:border-accent'

export default function Collection() {
  const items = useCollection()
  const view = useView()
  const { query, kind, group } = view ?? emptyView
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  useScrollMemory(!!view && !!items?.length)
  // A collection disappears if its last record moves or is removed.
  useEffect(() => {
    if (view && items && group && !items.some(item => item.collection === group)) {
      setView({ ...view, group: '' })
    }
  }, [view, items, group])
  function clear() {
    setView(emptyView)
    setMessage('')
    setError('')
  }
  if (!items) return <p role="alert">Unable to read the workspace. Check browser storage. Existing data has been left untouched.</p>
  const restore = <Restore items={items} />
  if (!items.length) return (
    <>
    {restore}
    <section className="rounded-xl border border-hairline bg-panel p-6">
      <h2 className="font-serif text-2xl">Start a collection</h2>
      <p className="mt-2 text-ink-muted">Save a structure or a pair from the atlas. In Peptide Agent, save a cited answer or a single source passage.</p>
    </section>
    </>
  )

  const term = query.trim().toLowerCase()
  const names = [...new Set(items.map(s => s.collection || '').filter(Boolean))].sort()
  const selected = names.includes(group) ? group : ''
  const scoped = selected ? items.filter(s => s.collection === selected) : items
  const visible = scoped.filter(item => (!kind || item.kind === kind) &&
    [item.title, item.text, item.collection ?? '', item.note ?? '', ...(item.tags ?? []), ...item.links.flatMap(l => [l.title, l.url])].some(s => s.toLowerCase().includes(term)))

  function filter(change: Partial<typeof emptyView>) {
    setView({ query, kind, group: selected, ...change })
    setMessage('')
  }

  function download(format: 'txt' | 'json') {
    if (!items) return
    try {
      const type = format === 'txt' ? 'text/plain' : 'application/json'
      const href = URL.createObjectURL(new Blob([exportCollection(scoped, format)], { type: type + ';charset=utf-8' }))
      const link = document.createElement('a')
      link.href = href
      link.download = (selected ? 'american-peptide-collection.' : 'american-peptide-workspace.') + format
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(href), 30000)
      setError('')
    } catch {
      setError('Could not prepare this export.')
    }
  }

  return (
    <>
      {restore}
      <datalist id="collection-names">{names.map(name => <option key={name} value={name} />)}</datalist>
      <div className="flex flex-wrap items-center gap-2 border-y border-hairline py-4">
        <input type="search" aria-label="Search workspace" placeholder="Search records, notes and tags"
          value={query} onChange={e => filter({ query: e.target.value })}
          className="min-h-11 min-w-0 flex-[1_1_16rem] rounded-md border border-hairline-strong bg-panel px-3" />
        <select aria-label="Collection filter" value={selected} onChange={e => filter({ group: e.target.value })}
          className="min-h-11 max-w-full rounded-md border border-hairline-strong bg-panel px-2">
          <option value="">All collections</option>
          {names.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
        <select aria-label="Record type" value={kind} onChange={e => filter({ kind: e.target.value })}
          className="min-h-11 rounded-md border border-hairline-strong bg-panel px-2">
          <option value="">All types</option>
          {kinds.map(k => <option key={k}>{k}</option>)}
        </select>
        <button className={button} onClick={() => download('txt')}>Export {selected ? 'collection' : 'all'} TXT</button>
        <button className={button} onClick={() => download('json')}>Export {selected ? 'collection' : 'all'} JSON</button>
      </div>
      <p className="mt-3 text-xs text-ink-muted">Exports include notes and tags for the entire selected collection, regardless of search or type filters.</p>
      {error && <p role="alert">{error}</p>}
      <div className="my-3 flex flex-wrap items-center justify-between gap-x-4 text-sm">
        <p role="status" className="text-ink-muted">{visible.length} of {scoped.length} saved</p>
        {(query || kind || selected) && <button className={button} onClick={clear}>Clear filters</button>}
      </div>
      <p role="status" className="text-sm text-ink-muted">{message}</p>
      {!visible.length && <p className="my-4">No saved records match these filters.</p>}
      {visible.map(item => (
        <article key={identity(item)} className="mb-4 rounded-xl border border-hairline bg-panel p-4 wrap-anywhere sm:px-6">
          <div className="flex items-center justify-between gap-2 text-sm text-ink-muted">
            <span>{item.kind} · <time dateTime={item.saved}>{item.saved.slice(0, 10)}</time></span>
            <button className="min-h-11 hover:underline" aria-label={'Remove ' + item.title} onClick={() => {
              if (!window.confirm('Remove this saved ' + item.kind.toLowerCase() + '?')) return
              if (update(list => list.filter(s => s.saved !== item.saved || identity(s) !== identity(item)))) {
                setError('')
                setMessage('Record removed.')
              } else setError('Could not remove this record.')
            }}>Remove</button>
          </div>
          {item.imported && <p className="mb-2 text-sm font-medium">{importNotice}</p>}
          <h2 className="font-serif text-2xl leading-tight">{item.title}</h2>
          {item.text && <p className="my-3 text-sm leading-relaxed whitespace-pre-wrap">{item.text}</p>}
          <div className="flex flex-wrap gap-x-5 text-sm font-medium text-accent">
            {item.links.map(link => (
              <a className="inline-flex min-h-11 min-w-0 max-w-full items-center [overflow-wrap:anywhere] hover:underline" key={link.url} href={link.url}
                target="_blank" rel="noopener noreferrer">{link.title} ↗</a>
            ))}
          </div>
          <Annotation item={item} onSave={() => setMessage('Changes saved.')} />
        </article>
      ))}
    </>
  )
}
