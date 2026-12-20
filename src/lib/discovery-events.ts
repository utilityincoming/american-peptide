import { track } from '@vercel/analytics'
import { gtag } from './ga'

// No free text, query strings, sequences, identifiers or compound names.
type Action = 'catalog_search' | 'search_no_results' | 'comparison_started'
  | 'comparison_completed' | 'legacy_match_found' | 'legacy_search_started'
  | 'profile_view' | 'citation_click'

export function discoveryEvent(action: Action) {
  track(action)
  if (process.env.NEXT_PUBLIC_GA_ID) {
    // An arrival can precede the root analytics effect. Queue it after config.
    queueMicrotask(() => gtag('event', action, {
      page_location: window.location.origin + window.location.pathname,
      page_referrer: document.referrer.split(/[?#]/)[0],
    }))
  }
}
