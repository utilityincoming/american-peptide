import type { Tier } from './evidence/types'
import { matchesEvidence, sources, stages, type CatalogEvidence } from './catalog-evidence'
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

export const floorFilters = [
  ['clinical', 'Clinical'],
  ['preclinical', 'Preclinical'],
] as const

export const masses = [['small', 'Under 1 kDa'], ['medium', '1 to <3 kDa'], ['large', '3 kDa or more']] as const

export function matchesMass(weight: number | undefined, mass: string) {
  if (!mass) return true
  if (weight == null || !Number.isFinite(weight)) return false
  return mass === (weight < 1000 ? 'small' : weight < 3000 ? 'medium' : 'large')
}

export const floorGuide = 'The evidence floor is the lowest tier among core claims. Clinical evidence includes human studies. Preclinical evidence comes from laboratory or animal studies. Neither tier establishes effectiveness or approval.'

export function structureQuery(area = '', floor = '', mass = '') {
  const params = new URLSearchParams()
  if (area) params.set('area', area)
  if (floor) params.set('floor', floor)
  if (mass) params.set('mass', mass)
  return params.size ? '?' + params : ''
}

export type DiscoveryFields = {
  floor: Tier | undefined
  areas: string[]
  mechanism: string
  approval: ReturnType<typeof approvalFilter>
}

export const discoveryKeys = ['area', 'mechanism', 'fda', 'evidence', 'phase', 'floor', 'mass'] as const
export type DiscoveryKey = typeof discoveryKeys[number]

export function discoveryQuery(params: URLSearchParams) {
  const filters = new URLSearchParams()
  for (const key of discoveryKeys) {
    const value = params.get(key)?.trim()
    if (value) filters.set(key, value)
  }
  return filters.toString()
}

export function discoveryValues(params: URLSearchParams, areas: { slug: string; label: string }[]) {
  const area = areas.find(item => item.slug === params.get('area'))
  const mechanism = params.get('mechanism') ?? ''
  const term = mechanismKey(mechanism)
  const approval = approvalFilters.find(([key]) => key === params.get('fda'))
  const evidence = sources.find(([key]) => key === params.get('evidence'))
  const floor = floorFilters.find(([key]) => key === params.get('floor'))
  const phase = stages.find(([key]) => key === params.get('phase'))
  const mass = masses.find(([key]) => key === params.get('mass'))
  return { area, mechanism, term, approval, evidence, phase, floor, mass }
}

export function matchesDiscovery(p: DiscoveryFields & { evidence: CatalogEvidence; molecularWeight?: number }, filters: ReturnType<typeof discoveryValues>) {
  const { area, term, approval, evidence, phase, floor } = filters
  return (!area || p.areas.includes(area.slug)) && (!term || p.mechanism.includes(term))
    && (!approval || p.approval === approval[0])
    && (!floor || p.floor === floor[0])
    && matchesMass(p.molecularWeight, filters.mass?.[0] ?? '')
    && matchesEvidence(p.evidence, evidence?.[0] ?? null, phase?.[0] ?? null)
}
