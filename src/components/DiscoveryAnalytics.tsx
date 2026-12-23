'use client'

import { analyticsUrl } from '@/lib/ga'
import { Analytics } from '@vercel/analytics/next'
import { useEffect } from 'react'
import { rememberProfile } from '@/lib/recent-profiles'
import { discoveryEvent } from '@/lib/discovery-events'

export default function DiscoveryAnalytics() {
  useEffect(() => {
    function citation(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest('a[href]')
      if (!(link instanceof HTMLAnchorElement)) return
      if (link.origin === location.origin && link.pathname.startsWith('/compare/')) discoveryEvent('comparison_guide_opened')
      if (/^(pubmed\.ncbi\.nlm\.nih\.gov|doi\.org|clinicaltrials\.gov|pmc\.ncbi\.nlm\.nih\.gov)$/.test(link.hostname)) {
        discoveryEvent('citation_click')
      }
    }
    document.addEventListener('click', citation, true)
    return () => document.removeEventListener('click', citation, true)
  }, [])

  return <Analytics beforeSend={event => ({
    ...event, url: analyticsUrl(event.url),
  })} />
}

export function DiscoveryView({ action, profile }: { action: 'profile_view'; profile: string } | { action: 'comparison_completed'; profile?: never }) {
  useEffect(() => {
    if (profile) rememberProfile(profile)
    // Separate full document landings from in-app navigation to a comparison.
    const entry = performance.getEntriesByType('navigation')[0]
    if (action === 'comparison_completed' && entry?.name === window.location.href.split('#')[0]) {
      discoveryEvent('comparison_landing')
    } else {
      discoveryEvent(action)
    }
  }, [action, profile])
  return null
}
