import { useEffect, useRef, useSyncExternalStore } from 'react'

function subscribe(update: () => void) {
  window.addEventListener('popstate', update)
  window.addEventListener('atlaschange', update)
  return () => {
    window.removeEventListener('popstate', update)
    window.removeEventListener('atlaschange', update)
  }
}

export function useAtlasSearch() {
  return useSyncExternalStore(subscribe, () => location.search, () => '')
}

export function pushAtlasView(href: string, replace = false) {
  if (replace) window.history.replaceState(null, '', href)
  else window.history.pushState(null, '', href)
  window.dispatchEvent(new Event('atlaschange'))
}

// Remember where the reader was in this exact view (path + query), so returning from a
// monograph or an external paper lands on the same row with the same filters. The browser
// restores scroll on its own only when the layout is ready at once; these views render
// their URL state after hydration, so the stored position is applied afterwards.
let documentEntryUsed = false
const scrollKey = () => 'atlas-scroll:' + location.pathname + location.search

function restore() {
  let stored: string | null = null
  try { stored = sessionStorage.getItem(scrollKey()) } catch { /* storage unavailable */ }
  if (stored === null || location.hash) return
  const y = Number(stored)
  if (Number.isFinite(y) && y > 0) requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }))
}

// `ready` is false while a view is still rendering rows in the background (the gallery
// paints its first cards, then the rest); the restore waits so the page is tall enough.
export function useScrollMemory(ready = true) {
  const pending = useRef(false)
  useEffect(() => {
    let frame = 0
    const save = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        try { sessionStorage.setItem(scrollKey(), String(Math.round(scrollY))) } catch { /* storage unavailable */ }
      })
    }
    // A click that leaves this view marks it, so a client-side Back (which remounts the
    // view without a navigation entry of its own) restores, while a fresh visit does not.
    const leave = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.('a[href]')
      if (!anchor) return
      const url = new URL((anchor as HTMLAnchorElement).href, location.href)
      if (url.pathname === location.pathname) return
      try { sessionStorage.setItem('atlas-left', scrollKey()) } catch { /* storage unavailable */ }
    }
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    let returning = false
    try {
      returning = sessionStorage.getItem('atlas-left') === scrollKey()
      if (returning) sessionStorage.removeItem('atlas-left')
    } catch { /* storage unavailable */ }
    const restoredLoad = !documentEntryUsed && (entry?.type === 'back_forward' || entry?.type === 'reload')
    documentEntryUsed = true
    if (returning || restoredLoad) pending.current = true
    document.addEventListener('click', leave, true)
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) restore() }
    window.addEventListener('scroll', save, { passive: true })
    window.addEventListener('popstate', restore)
    window.addEventListener('pageshow', onShow)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', save)
      window.removeEventListener('popstate', restore)
      window.removeEventListener('pageshow', onShow)
      document.removeEventListener('click', leave, true)
    }
  }, [])
  useEffect(() => {
    if (!ready || !pending.current) return
    pending.current = false
    restore()
  }, [ready])
}
