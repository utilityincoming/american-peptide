'use client'

import { analyticsUrl } from '@/lib/ga'
import { Analytics } from '@vercel/analytics/next'
import { useEffect } from 'react'
import { discoveryEvent } from '@/lib/discovery-events'

export default function DiscoveryAnalytics() {
  useEffect(() => {
    function citation(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest('a[href]')
      if (!(link instanceof HTMLAnchorElement)) return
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

export function DiscoveryView({ action }: { action: 'profile_view' | 'comparison_completed' }) {
  useEffect(() => {
    discoveryEvent(action)
  }, [action])
  return null
}
