import { useSyncExternalStore } from 'react'

const noopSubscribe = () => () => {}

/**
 * False during server render and hydration, true once the client has taken
 * over. Replaces the `useEffect(() => setMounted(true), [])` pattern without
 * an extra render pass, so browser-only reads (localStorage, <html> classes)
 * can happen during render while still matching the server's HTML.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false)
}
