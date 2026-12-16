'use client'

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { ArrowLeftRight, BookOpen, FileText, FlaskRound, NotebookPen } from 'lucide-react'
import { entryHref, updateLibrary, type LibraryEntry } from '@/lib/research-library'
import { readWorkspace, subscribeWorkspace, workspaceSnapshot } from '@/lib/workspace-backup'
import CompoundRow from './CompoundRow'
import { connectedStudy, type Study } from '@/lib/connected-citations'
import EvidenceMap from './EvidenceMap'
import CitationReader from './CitationReader'
import Backup from './Backup'

const tabs = ['All', 'Compounds', 'Comparisons', 'Citations', 'Notes', 'Reports', 'Designs'] as const
const kinds = {
  article: ['Citations', 'PubMed', BookOpen],
  trial: ['Citations', 'Trial', BookOpen],
  comparison: ['Comparisons', 'Comparison', ArrowLeftRight],
  report: ['Reports', 'Report', FileText],
  note: ['Notes', 'Note', NotebookPen],
} as const
const field = 'w-full rounded-lg border border-hairline-strong bg-surface p-3 text-base text-ink'

interface Props {
  names: Record<string, string>
  thumbnails: Record<string, string>
}

export default function ResearchLibrary({ names, thumbnails }: Props) {
  const reader = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<Study | null>(null)
  useLayoutEffect(() => {
    if (!selected) return
    const dialog = reader.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('button')?.focus()
    dialog.scrollTop = 0
  }, [selected])

  const raw = useSyncExternalStore(subscribeWorkspace, workspaceSnapshot, () => '')
  const [tab, setTab] = useState<typeof tabs[number] | 'Evidence map'>('All')
  const ready = Boolean(raw)
  useLayoutEffect(() => {
    function openMap() {
      if (location.hash === '#evidence-map') {
        setTab('Evidence map')
        document.getElementById('library')?.scrollIntoView()
      }
    }
    openMap()
    window.addEventListener('hashchange', openMap)
    return () => window.removeEventListener('hashchange', openMap)
  }, [ready])
  const [message, setMessage] = useState('')
  if (raw === '') return <p className="directory-inset py-8" role="status">Loading library…</p>
  if (raw === null) return <p className="directory-inset py-8" role="alert">Browser storage is unavailable. Enable local storage to access your workspace.</p>

  let data
  try {
    data = readWorkspace(raw)
  } catch {
    return <p className="directory-inset py-8" role="alert">Unable to read the workspace. Your stored data is unchanged.</p>
  }
  const { entries, designs, watchlist, seen } = data
  const counts = {
    All: entries.length + watchlist.length + designs.length,
    Compounds: watchlist.length, Designs: designs.length, Comparisons: 0, Citations: 0, Notes: 0, Reports: 0,
  }
  for (const entry of entries) counts[kinds[entry.kind][0]]++
  const active = tab === 'Evidence map' || counts[tab] ? tab : 'All'

  // Keep unsaved textarea drafts mounted when another item is added or filtered.
  const occurrences = new Map<string, number>()
  const keys = entries.map(entry => {
    const key = JSON.stringify(entry)
    const occurrence = occurrences.get(key) ?? 0
    occurrences.set(key, occurrence + 1)
    return key + occurrence
  })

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

  return (
    <section id="library" className="directory-inset py-6">
      <div className="flex flex-wrap items-center gap-x-6">
        <h2 className="mr-auto w-full font-serif text-3xl tracking-tight sm:w-auto">Research library</h2>
        <details className="library-control">
          <summary>New note</summary>
          <form onSubmit={event => {
            event.preventDefault()
            const form = event.currentTarget
            const fields = new FormData(form)
            const title = String(fields.get('title')).trim()
            const note = String(fields.get('note'))
            if (title && apply(list => [{ kind: 'note', title, value: '', note }, ...list], 'Note created.')) {
              form.reset()
              setTab('Notes')
              form.closest('details')?.removeAttribute('open')
            }
          }}>
            <input className={field} name="title" placeholder="Research note title" aria-label="Research note title" maxLength={200} required pattern=".*\S.*" />
            <textarea className={field + ' mt-2'} name="note" aria-label="Note text" placeholder="Add research notes" maxLength={10000} />
            <button>Create note</button>
          </form>
        </details>
        <Backup data={data} snapshot={raw} />
      </div>
      <nav aria-label="Filter library" className="library-filters">
        {tabs.map(label => label === 'All' || counts[label] > 0 ? (
          <button key={label} aria-pressed={label === active} onClick={() => setTab(label)}>
            {label} <small>{counts[label]}</small>
          </button>
        ) : null)}
        <button id="evidence-map" className="scroll-mt-24 sm:ml-auto" aria-pressed={active === 'Evidence map'} onClick={() => setTab('Evidence map')}>
          Evidence map
        </button>
      </nav>
      <p role="status" className="text-sm text-ink-muted">{message}</p>
      {active === 'Evidence map' && (
        <EvidenceMap entries={entries} names={names} thumbnails={thumbnails} explore={setSelected}
          save={study => apply(list => list.some(item => connectedStudy(item) === study) ? list : [
            { kind: 'article', title: study.title, value: study.pmid, note: '' }, ...list,
          ], study.name + ' saved in your library.')} />
      )}
      {counts.All === 0 && active === 'All' && (
        <div className="py-8">
          <h3 className="font-serif text-2xl">Start with a compound</h3>
          <p className="my-3 max-w-xl text-ink-muted">Use the star in the catalog to follow a compound, or save a pair from the comparison page.</p>
          <div className="flex flex-wrap gap-x-6">
            <Link href="/catalog" className="library-action">Browse the catalog →</Link>
            <Link href="/catalog/compare" className="library-action">Compare peptides →</Link>
            <Link href="/research-workspace" className="library-action">Research Workspace →</Link>
          </div>
        </div>
      )}
      <div hidden={active !== 'All' && active !== 'Compounds'}>
        {watchlist.map(slug => (
          <CompoundRow key={slug} slug={slug} name={Object.hasOwn(names, slug) ? names[slug] : slug}
            seen={Object.hasOwn(seen, slug) ? seen[slug] : []} />
        ))}
      </div>
      {entries.map((entry, index) => {
        const study = connectedStudy(entry)
        const href = entryHref(entry)
        const key = JSON.stringify(entry)
        const [group, label, Icon] = kinds[entry.kind]
        return (
          <div key={keys[index]} className="library-row" hidden={active !== 'All' && active !== group}>
            <Icon className="library-icon" aria-hidden="true" />
            {href ? <a className="library-title" href={href} rel="noreferrer">{entry.title}</a>
              : <span className="library-title">{entry.title}</span>}
            {study ? <button className="text-left" aria-haspopup="dialog" aria-label={`Explore ${study.name}`} onClick={() => setSelected(study)}>Explore →</button>
              : <span className="library-type">{label}</span>}
            <details>
              <summary>{entry.kind === 'report' ? 'View report' : 'Notes'}</summary>
              {entry.kind === 'report' && <pre className="my-3 whitespace-pre-wrap">{entry.value}</pre>}
              <form onSubmit={event => {
                event.preventDefault()
                const note = String(new FormData(event.currentTarget).get('note'))
                apply(list => {
                  if (JSON.stringify(list[index]) !== key) throw new Error('Changed entry')
                  list[index] = { ...entry, note }
                  return list
                }, 'Notes saved.')
              }}>
                <label>Research or verification notes
                  <textarea name="note" className={field} maxLength={10000} defaultValue={entry.note} />
                </label>
                <div className="flex justify-between">
                  <button>Save notes</button>
                  <button type="button" onClick={() => {
                    if (window.confirm('Remove this entry and its notes?')) {
                      apply(list => list.filter((e, i) => i !== index || JSON.stringify(e) !== key), 'Entry removed.')
                    }
                  }}>Remove</button>
                </div>
              </form>
            </details>
          </div>
        )
      })}
      {(active === 'All' || active === 'Designs') && designs.map(d => (
        <div key={d.seq} className="library-row">
          <FlaskRound className="library-icon" aria-hidden="true" />
          <code className="min-w-0 truncate">{d.seq}</code>
          <span className="library-type">Design</span>
          <Link prefetch={false} className="library-action" href={`/tools/design-lab?s=${encodeURIComponent(d.seq)}`}>Open</Link>
        </div>
      ))}
      <dialog ref={reader} className="citation-reader" aria-labelledby="citation-title" onClose={() => setSelected(null)}>
        {selected && <CitationReader study={selected} entries={entries} names={names} select={setSelected} fromMap={active === 'Evidence map'} />}
      </dialog>
    </section>
  )
}
