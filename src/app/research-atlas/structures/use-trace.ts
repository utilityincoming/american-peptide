import { useEffect, useSyncExternalStore } from 'react'
import { path, type Entry, type Trace } from './models'

type Id = Entry['pdb']
// Bounded by the atlas. Distinct snapshots keep late responses in their
// own lane even if the reader has already switched to a different pair.
const traces = new Map<Id, Trace | null>()
const pending = new Set<Id>()
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

async function request(pdb: Id) {
  if (pending.has(pdb) || traces.get(pdb)) return
  pending.add(pdb)
  traces.delete(pdb)
  for (const listener of listeners) listener()
  try {
    const response = await fetch(path + '/traces/' + pdb, { signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw Error('Trace unavailable')
    const data = await response.json()
    if (data.pdb !== pdb || !data.trace?.peptide?.length || !data.trace?.receptor?.length) {
      throw Error('Missing or mismatched trace')
    }
    traces.set(pdb, data.trace)
  } catch {
    traces.set(pdb, null)
  } finally {
    pending.delete(pdb)
    for (const listener of listeners) listener()
  }
}

export function useTrace(pdb: Id, enabled: boolean, search?: string) {
  const trace = useSyncExternalStore(subscribe, () => traces.get(pdb), () => undefined)
  useEffect(() => {
    // During hydration the server snapshot is the default pair. Wait for
    // the actual URL before requesting coordinates for a deep link.
    if (enabled && (search === undefined || search === location.search)) void request(pdb)
  }, [enabled, pdb, search])
  return { trace, retry: () => void request(pdb) }
}
