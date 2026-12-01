'use client'
import { useSyncExternalStore } from 'react'
import { parseToolState } from '@/lib/tool-handoff'
import { analyticalQuery, writeQuery } from '@/lib/biophysics/query'

function subscribe(update: () => void) {
  window.addEventListener('popstate', update)
  window.addEventListener('analysis-query', update)
  return () => {
    window.removeEventListener('popstate', update)
    window.removeEventListener('analysis-query', update)
  }
}
export function useAnalyticalQuery() {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  function update(values: Record<string, string>) {
    const query = writeQuery(location.search, values)
    history.replaceState(history.state, '', location.pathname + (query ? '?' + query : '') + location.hash)
    window.dispatchEvent(new Event('analysis-query'))
  }
  return { ...analyticalQuery(search), handoff: parseToolState(search), update }
}
