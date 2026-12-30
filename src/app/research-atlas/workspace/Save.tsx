'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { add, decode, identity, workspace, type Item, type Saved } from './collection'

const key = 'american-peptide.workspace.v1'
const changed = 'research-workspace-change'
const empty: Saved[] = []
let previous: string | null | undefined
let cached: Saved[] | null = empty

function read() {
  try {
    const raw = localStorage.getItem(key)
    if (raw !== previous) {
      previous = raw
      cached = decode(raw)
    }
    return cached
  } catch {
    previous = undefined
    cached = null
    return null
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(changed, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(changed, listener)
    window.removeEventListener('storage', listener)
  }
}

export function useCollection() {
  return useSyncExternalStore(subscribe, read, () => empty)
}

export function update(change: (items: Saved[]) => Saved[]) {
  try {
    const current = read()
    if (!current) return false
    const next = JSON.stringify(change(current))
    decode(next)
    localStorage.setItem(key, next)
    window.dispatchEvent(new Event(changed))
    return true
  } catch {
    return false
  }
}

export default function Save({ item, label }: { item: Item; label: string }) {
  const items = useCollection()
  const [error, setError] = useState(false)
  const saved = items?.some(s => identity(s) === identity(item))
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 text-sm font-medium text-accent">
      {saved ? (
        <Link href={workspace} prefetch={false} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center underline underline-offset-4">Saved · Workspace ↗</Link>
      ) : (
        <button type="button" className="min-h-11 text-left hover:underline" onClick={() => setError(!update(list => add(list, item)))}>
          {label}
        </button>
      )}
      {error && !saved && <span role="alert" className="text-ink">Could not save. Check browser storage.</span>}
    </span>
  )
}
