// Editorial furniture shared by the nine theme pages (/glp-1, /bpc-157, …):
// one standard disclaimer at the foot, and a reviewer byline above the first
// section in the same form /vendors prints. Client-safe: no catalog imports.

import { EDITORIAL_CREDENTIAL, EDITORIAL_LEAD, reviewedMonth } from './vendor-editorial'

export const THEME_PAGES = [
  'glp-1',
  'bpc-157',
  'thymosin-beta-4',
  'gh-peptides',
  'muscle-preservation',
  'longevity-peptides',
  'cognitive-peptides',
  'immune-peptides',
  'melanocortin',
] as const

export type ThemePage = (typeof THEME_PAGES)[number]

/** The one disclaimer every theme page carries, at the bottom. */
export const THEME_DISCLAIMER_LEAD = 'Research reference only.'
export const THEME_DISCLAIMER_BODY = 'Not medical advice, dosing guidance, or an offer for sale.'
export const THEME_DISCLAIMER = `${THEME_DISCLAIMER_LEAD} ${THEME_DISCLAIMER_BODY}`

// Last review per page (ISO). muscle-preservation and melanocortin carry their
// own dated stamps; the rest take the date of their last content revision.
// Update a page's entry when it is re-reviewed.
export const THEME_REVIEWED: Record<ThemePage, string> = {
  'glp-1': '2026-12-16',
  'bpc-157': '2026-12-15',
  'thymosin-beta-4': '2026-12-15',
  'gh-peptides': '2026-12-15',
  'muscle-preservation': '2026-09-13',
  'longevity-peptides': '2026-12-15',
  'cognitive-peptides': '2026-12-15',
  'immune-peptides': '2026-12-15',
  melanocortin: '2026-05-01',
}

/** "Reviewed by {lead}, {credential} · Last reviewed {month YYYY}", as on /vendors. */
export function themeByline(page: ThemePage): string {
  return `Reviewed by ${EDITORIAL_LEAD}, ${EDITORIAL_CREDENTIAL} · Last reviewed ${reviewedMonth(THEME_REVIEWED[page])}`
}
