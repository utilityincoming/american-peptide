import { useSyncExternalStore } from 'react'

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
