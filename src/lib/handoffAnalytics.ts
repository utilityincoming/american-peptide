import { trackReferralAction } from './referralActions'
import { handoffUrl, partnerRoute, type PartnerSurface } from '../config/partnerRoutes'

type EventName = 'partner_card_viewed' | 'partner_code_copied' | 'partner_redirect_clicked'

// Local counts and a vendor-neutral event for consent-configured analytics
// adapters. No report text, calculator values, identifiers or network calls.
export function trackHandoff(name: EventName, surface: PartnerSurface, slug?: string) {
  if (typeof window === 'undefined' || navigator.doNotTrack === '1' ||
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return
  if ((surface === 'resource-hub' || surface === 'recent') && name !== 'partner_card_viewed') {
    trackReferralAction(name, surface)
  }
  const peptide_slug = partnerRoute(slug).inPartnerCatalog ? slug : 'unlisted'
  const props = { surface, peptide_slug, ...(name === 'partner_redirect_clicked'
    ? { destination_url: handoffUrl(surface, slug) } : {}) }
  try {
    const key = ['partner', surface, peptide_slug, name].join('.')
    const count = Number(sessionStorage.getItem(key))
    sessionStorage.setItem(key, String(Number.isSafeInteger(count) && count >= 0 ? count + 1 : 1))
  } catch { /* Storage is optional in private browsing. */ }
  window.dispatchEvent(new CustomEvent('americanpeptide:handoff', { detail: { name, props } }))
}

type HandoffProperties = { surface: PartnerSurface; peptide_slug: string; destination_url?: string }
type HandoffEvent = CustomEvent<{ name: EventName; props: HandoffProperties }>

// Install after the site's analytics consent check. The cleanup function
// disconnects the provider on consent withdrawal or component unmount.
export function subscribeHandoffs(send: (name: EventName, props: HandoffProperties) => void) {
  const listener = (event: Event) => {
    const { name, props } = (event as HandoffEvent).detail
    send(name, props)
  }
  window.addEventListener('americanpeptide:handoff', listener)
  return () => window.removeEventListener('americanpeptide:handoff', listener)
}
