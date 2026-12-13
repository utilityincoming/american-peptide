'use client'

import { useSyncExternalStore } from 'react'
import { parseComparisonIds } from './comparison-ids'

function selectionStore(key: string) {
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

  return { subscribe, snapshot, save }
}

const catalog = selectionStore('amp-catalog-compare-selected')
const atlas = selectionStore('amp-atlas-compare-selected')

export function useComparisonSelection(known?: ReadonlySet<string>, scope: 'catalog' | 'atlas' = 'catalog') {
  const { subscribe, snapshot, save } = scope === 'atlas' ? atlas : catalog
  const raw = useSyncExternalStore(subscribe, snapshot, () => '[]')
  let selected: string[] = []
  try {
    const items: unknown = JSON.parse(raw)
    if (Array.isArray(items)) selected = parseComparisonIds(items.filter(item => typeof item === 'string'), known)
  } catch { /* Ignore malformed saved data. */ }
  return { selected: scope === 'atlas' ? selected.slice(0, 2) : selected, setSelected: save }
}
