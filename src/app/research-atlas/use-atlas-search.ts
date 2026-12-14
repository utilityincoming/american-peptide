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

export function pushAtlasView(href: string) {
  window.history.pushState(null, '', href)
  window.dispatchEvent(new Event('atlaschange'))
}
