import { track } from '@vercel/analytics'
import { gtag } from './ga'

// No free text, query strings, sequences, identifiers or compound names.
type Action = 'home_search' | 'home_suggestion' | 'pubchem_lookup' | 'search_recovered'
  | 'comparison_changed' | 'comparison_guide_opened' | 'comparison_landing' | 'research_saved'
  | 'catalog_search' | 'search_no_results' | 'comparison_started'
  | 'comparison_completed' | 'legacy_match_found' | 'legacy_search_started'
  | 'profile_view' | 'citation_click'

// Next hydrates the Analytics Suspense boundary independently. The SDK drops
// track() before its queue exists, especially on direct legacy landings.
export function trackWhenReady(name: Action | 'legacy_arrival', properties?: { landing: 'catalog' | 'compound' }) {
  const path = window.location.pathname
  function send(attempt: number) {
    if (window.location.pathname !== path) return
    if (window.va) track(name, properties)
    else if (attempt < 6) window.setTimeout(() => send(attempt + 1), 25 * 2 ** attempt)
  }
  send(0)
}

export function discoveryEvent(action: Action) {
  trackWhenReady(action)
  if (process.env.NEXT_PUBLIC_GA_ID) {
    // An arrival can precede the root analytics effect. Queue it after config.
    queueMicrotask(() => gtag('event', action, {
      page_location: window.location.origin + window.location.pathname,
      page_referrer: document.referrer.split(/[?#]/)[0],
    }))
  }
}
