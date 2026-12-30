import { useSyncExternalStore } from 'react'
import { readView, type View } from './view'

// Search terms and collection names stay in this tab. Keep them out of
// shared record storage, exported backups and navigable URLs.
const key = 'american-peptide.workspace.view.v1'
const listeners = new Set<() => void>()
let current: View | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function snapshot() {
  if (!current) {
    let raw = null
    try { raw = sessionStorage.getItem(key) } catch { /* session storage unavailable */ }
    current = readView(raw)
  }
  return current
}

export function setView(next: View) {
  current = next
  try {
    if (next.query || next.kind || next.group) sessionStorage.setItem(key, JSON.stringify(next))
    else sessionStorage.removeItem(key)
  } catch { /* retain the in-memory view */ }
  for (const listener of listeners) listener()
}

export function useView() {
  return useSyncExternalStore(subscribe, snapshot, () => undefined)
}
