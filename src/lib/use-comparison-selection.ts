'use client'

import { useSyncExternalStore } from 'react'
import { parseComparisonIds } from './comparison-ids'

const key = 'amp-catalog-compare-selected'
let unsaved: string | null = null

function snapshot() {
  if (unsaved !== null) return unsaved
  try { return localStorage.getItem(key) ?? '[]' } catch { return '[]' }
}

function subscribe(update: () => void) {
  window.addEventListener('storage', update)
  window.addEventListener(key, update)
  return () => {
    window.removeEventListener('storage', update)
    window.removeEventListener(key, update)
  }
}

function save(ids: string[]) {
  const raw = JSON.stringify(ids)
  try {
    localStorage.setItem(key, raw)
    unsaved = null
  } catch {
    unsaved = raw
  }
  window.dispatchEvent(new Event(key))
}

export function useComparisonSelection(known?: ReadonlySet<string>) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '[]')
  let selected: string[] = []
  try {
    const items: unknown = JSON.parse(raw)
    if (Array.isArray(items)) selected = parseComparisonIds(items.filter(item => typeof item === 'string'), known)
  } catch { /* Ignore malformed saved data. */ }
  return { selected, setSelected: save }
}
