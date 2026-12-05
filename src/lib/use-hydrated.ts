import { useState, useSyncExternalStore } from 'react'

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

/**
 * Runs `load` once, during the first render after hydration, and returns
 * whether it has run. `load` reads browser storage and calls this component's
 * own setters; React re-renders before painting, so no stale frame shows.
 * Use the returned flag to hold off writing back to storage until loaded.
 */
export function useLoadOnHydrate(load: () => void): boolean {
  const hydrated = useHydrated()
  const [loaded, setLoaded] = useState(false)
  if (hydrated && !loaded) {
    setLoaded(true)
    load()
  }
  return loaded
}

function subscribeOnline(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/** navigator.onLine, kept live; the server assumes online. */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
}
