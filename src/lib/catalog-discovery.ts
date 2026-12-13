import type { CompoundRecord } from './compound-record'

export const approvalFilters = [
  ['yes', 'FDA-approved'],
  ['no', 'Not FDA-approved'],
  ['discontinued', 'Approved, discontinued'],
  ['unknown', 'Status unavailable'],
] as const

export function approvalFilter(status: CompoundRecord['approvalStatus']) {
  if (!('value' in status)) return 'unknown'
  if (status.value === 'approved-discontinued') return 'discontinued'
  return status.value === 'fda-approved' ? 'yes' : 'no'
}

// Match mentions in the catalog text, including proposed and indirect pathways.
export function mechanismKey(text: string) {
  return text.toLowerCase().replace(/[\s‐‑–—-]+/g, '')
}

export type DiscoveryFields = {
  areas: string[]
  mechanism: string
  approval: ReturnType<typeof approvalFilter>
}
