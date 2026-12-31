import { TRUST_WEIGHTS, type Vendor } from '@/lib/vendors'

const criteria = [
  ['thirdPartyTested', 'Independent testing'],
  ['coaOnFile', 'COA availability'],
  ['perBatchTesting', 'Batch matching'],
] as const

export function testingCoverage(v: Vendor) {
  const checked = v.sourceReview?.certificatesChecked === true
  const checks = criteria.map(([key, label]) => {
    const supported = checked && v.trust.reportBackedChecks?.includes(key)
    const status = !v.trust[key] ? 'Undocumented' : supported ? 'Report-backed' : 'Claim only'
    return { label, status, points: TRUST_WEIGHTS[key] }
  })
  const excluded = checks.reduce((sum, c) => sum + (c.status === 'Claim only' ? c.points : 0), 0)
  return { checked, checks, excluded }
}

type Event = { date: string, kind: string, note: string }

// Dated findings from vendors.ts at 7801b5d and policy source checks in PR #589.
// Preserve past observations when replacing the current sourceReview.
const history: Record<string, Event[]> = {
  'paramount-peptides': [
    { date: '2026-12-16', kind: 'Supplier review', note: 'Product and batch lookup available. No lot report opened.' },
    { date: '2026-12-18', kind: 'Lookup check', note: 'Confirmed that the search accepts a lot number or product name.' },
    { date: '2026-12-31', kind: 'Policy check', note: 'Refund terms linked. A carrier investigation does not guarantee replacement.' },
  ],
  'absim-peptides': [
    { date: '2026-12-16', kind: 'Supplier review', note: 'The storefront returned HTTP 403. No current certificate could be checked.' },
    { date: '2026-12-31', kind: 'Policy check', note: 'We could not access the policy pages. The existing record still supplies the refund points.' },
  ],
  'biolongevity-labs': [
    { date: '2026-12-31', kind: 'Supplier review', note: 'The batch library named AV Analytics. No matching lot report was opened.' },
    { date: '2026-12-31', kind: 'Policy check', note: 'Recorded replacement terms for carrier-confirmed loss and the exclusion of shipped research compounds from returns.' },
  ],
}

export function reviewHistory(v: Vendor) {
  const events = (history[v.id] ?? []).map(event =>
    event.kind === 'Supplier review' && event.date === v.sourceReview?.checkedAt
      ? { ...event, note: v.sourceReview.finding }
      : event
  )
  const review = v.sourceReview
  if (review && !events.some(e => e.kind === 'Supplier review' && e.date === review.checkedAt)) {
    events.push({ date: review.checkedAt, kind: 'Supplier review', note: review.finding })
  }
  return events.sort((a, b) => b.date.localeCompare(a.date))
}
