'use client'

import { useSyncExternalStore } from 'react'

// Only next/link's same-tab onNavigate hands off a return path. Bind it to
// the destination history entry once mounted, never to a shared profile URL.
let pending: { slug: string; from: string; at: number } | undefined

export function rememberProfileOrigin(slug: string, from: string) {
  pending = { slug, from, at: Date.now() }
}

function subscribe(update: () => void) {
  const origin = pending
  pending = undefined
  if (origin && location.pathname === '/catalog/' + origin.slug && Date.now() - origin.at < 60_000) {
    history.replaceState({ ...history.state, profileOrigin: origin.from }, '')
    window.dispatchEvent(new Event('profileorigin'))
  }
  window.addEventListener('popstate', update)
  window.addEventListener('profileorigin', update)
  return () => {
    window.removeEventListener('popstate', update)
    window.removeEventListener('profileorigin', update)
  }
}

export function clearProfileOrigin() {
  history.replaceState({ ...history.state, profileOrigin: null }, '')
  window.dispatchEvent(new Event('profileorigin'))
}

export function useProfileOrigin() {
  return useSyncExternalStore(subscribe, () => history.state?.profileOrigin as string | undefined, () => undefined)
}
