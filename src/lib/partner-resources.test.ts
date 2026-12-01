import { afterEach, expect, it, vi } from 'vitest'
import { agentPartnerContext } from './agent-partner'
import { recentCompounds, rememberCompound, clearRecentCompounds } from './recent-compounds'
import { handoffUrl } from '../config/partnerRoutes'

afterEach(() => vi.unstubAllGlobals())

it('offers the agent footer only for relevant research exchanges', () => {
  expect(agentPartnerContext('Describe BPC157', 'BPC-157 is a peptide.')).toEqual({ slug: 'bpc-157' })
  expect(agentPartnerContext('What is HPLC purity?', 'Purity is reported as a percentage.')).toEqual({})
  expect(agentPartnerContext('How does search work?', 'You can look up BPC-157.')).toBeNull()
  expect(agentPartnerContext('Should I inject BPC157?', 'BPC157')).toBeNull()
  expect(agentPartnerContext('Describe BPC157', '**Error:** BPC157')).toBeNull()
})

it('bounds, deduplicates and clears browser history', () => {
  let value: string | null = '{bad'
  vi.stubGlobal('localStorage', {
    getItem: () => value, setItem: (_key: string, next: string) => { value = next },
    removeItem: () => { value = null },
  })
  expect(recentCompounds()).toEqual([])
  for (const slug of ['a', 'b', 'c', 'd', 'e', 'f', 'c']) rememberCompound(slug)
  expect(recentCompounds()).toEqual(['c', 'f', 'e', 'd', 'b'])
  clearRecentCompounds()
  expect(recentCompounds()).toEqual([])
})

it('keeps attribution for generic and compound-specific hub links', () => {
  for (const surface of ['agent', 'resource-hub', 'recent'] as const) {
    for (const slug of [undefined, 'bpc-157']) {
      const url = new URL(handoffUrl(surface, slug))
      expect(url.searchParams.get('utm_medium')).toBe(surface)
      expect(url.searchParams.get('code')).toBe('AMERICANPEPTIDE')
      expect(url.pathname).toBe(slug ? '/p/bpc-157' : '/store')
    }
  }
})
