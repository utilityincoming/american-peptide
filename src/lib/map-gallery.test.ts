import { expect, it } from 'vitest'
import { collectionMatches, collections, relatedMaps } from './map-guides'
import { discoveryValues, matchesDiscovery, matchesMass, structureQuery } from './catalog-discovery'
import { discoveryRecord } from './discovery-record'
import { getPeptideBySlug } from './peptides'
import { RESEARCH_AREAS } from './research-areas'
import { mapEntries } from './map-entries'
import { galleryComparisonHref, galleryHref, galleryMatches, galleryPath, galleryView } from './map-gallery'

const entries = mapEntries()
const results = (search: string) => galleryMatches(entries, galleryView(search))

it('searches all illustrated structures by name, formula and PubChem ID', () => {
  expect(results('')).toHaveLength(100)
  for (const m of entries) {
    for (const term of [m.name.toUpperCase(), m.formula.toLowerCase(), String(m.cid)]) {
      expect(results('?q=' + encodeURIComponent(term))).toContain(m)
    }
  }
})

it('preserves ordered, distinct selections across filtered views', () => {
  const view = galleryView('?q=GHK%20Cu&floor=clinical&mass=small&sort=heavy&ids=vip,vip,unknown,ss-31,selank')
  expect(view.ids).toEqual(['vip', 'ss-31'])
  expect(galleryView(new URL(galleryHref(view), 'https://americanpeptide.com').search)).toEqual(view)
  expect(galleryHref(galleryView('?mass=invalid&sort=invalid&ids=unknown'))).toBe(galleryPath)
})

it('filters every map by its monograph evidence floor independently of mass and registry phase', () => {
  const clinical = results('?floor=clinical')
  const preclinical = results('?floor=preclinical')
  expect(clinical.map(m => m.slug)).toContain('semax')
  expect(preclinical.map(m => m.slug)).toContain('dsip')
  expect(clinical.length + preclinical.length).toBe(entries.length)
  expect(results('?floor=clinical&mass=small')).toEqual(clinical.filter(m => m.mass < 1000))
  expect(results('?floor=unknown')).toEqual(results(''))
})

it('partitions the whole library by mass and sorts without mutating source order', () => {
  const original = entries.slice()
  const bands = ['small', 'medium', 'large'].flatMap(mass => results('?mass=' + mass))
  expect(bands).toHaveLength(entries.length)
  expect(new Set(bands)).toEqual(new Set(entries))
  expect(results('?sort=heavy')).toEqual(entries.slice().sort((a, b) => b.mass - a.mass))
  expect(results('?sort=light')).toEqual(entries.slice().sort((a, b) => a.mass - b.mass))
  expect(entries).toEqual(original)
})

it('round-trips every collection and includes each selected monograph', () => {
  expect(new Set(collections.map(group => group.key)).size).toBe(collections.length)
  const covered = new Set<string>()
  for (const { key, members } of collections) {
    expect(members.length).toBeGreaterThan(1)
    const view = galleryView('?collection=' + key + '&ids=' + members[0])
    expect(view.collection).toBe(key)
    expect(new URL(galleryHref(view), 'https://americanpeptide.com').searchParams.get('collection')).toBe(key)
    expect(galleryMatches(entries, view).map(m => m.slug).sort()).toEqual([...members].sort())
    for (const slug of members) covered.add(slug)
  }
  expect(covered).toEqual(new Set(entries.map(m => m.slug)))
  for (const slug of covered) {
    const related = relatedMaps(slug).map(m => m.id)
    expect(new Set(related).size).toBe(related.length)
  }
})

it('combines collection, mass and query filters and ignores unknown collections', () => {
  expect(results('?collection=incretins&mass=large&q=tirz').map(m => m.slug)).toEqual(['tirzepatide'])
  expect(results('?collection=incretins&mass=small')).toEqual([])
  expect(results('?collection=unknown')).toEqual(results(''))
})

it('finds all shared collections by compound or family with flexible punctuation', () => {
  const names = Object.fromEntries(entries.map(m => [m.slug, m.name]))
  for (const { slug, name } of entries) {
    const matches = collectionMatches(names, name)
    for (const group of collections.filter(g => g.members.includes(slug))) expect(matches).toContain(group)
  }
  expect(collectionMatches(names, 'GHK Cu')).toEqual(collectionMatches(names, 'ghk-cu'))
  expect(collectionMatches(names, 'GnRH')[0].key).toBe('gnrh')
  expect(collectionMatches(names, 'unknown compound')).toEqual([])
  expect(collectionMatches(names, '')).toEqual(collections)
  expect(relatedMaps('ghk-cu')[0]).toEqual({ id: 'ghk', label: 'Three-residue structures · Below 650 Da' })
})

it('carries area, floor and mass between catalog and gallery without resetting map selections', () => {
  const query = structureQuery('weight-loss', 'clinical', 'large')
  const filters = discoveryValues(new URLSearchParams(query), RESEARCH_AREAS)
  const view = galleryView(query + '&ids=vip,ss-31', RESEARCH_AREAS)
  const maps = entries.map(m => ({ ...m, areas: discoveryRecord(getPeptideBySlug(m.slug)!).areas }))
  const matches = galleryMatches(maps, view)
  expect(matches.map(m => m.slug)).toContain('semaglutide')
  const expected = maps.filter(m => {
    const peptide = getPeptideBySlug(m.slug)!
    return matchesDiscovery({ ...discoveryRecord(peptide), molecularWeight: peptide.molecularWeight }, filters)
  })
  expect(matches.map(m => m.slug).sort()).toEqual(expected.map(m => m.slug).sort())
  expect(galleryView(galleryHref(view).slice(galleryPath.length), RESEARCH_AREAS)).toEqual(view)
  expect(galleryView('?area=unknown', RESEARCH_AREAS).area).toBe('')
})

it('handles exact mass boundaries and missing measurements', () => {
  expect(matchesMass(1000, 'medium')).toBe(true)
  expect(matchesMass(3000, 'large')).toBe(true)
  expect(matchesMass(undefined, 'small')).toBe(false)
  expect(matchesMass(undefined, '')).toBe(true)
})

it('preserves filters and updated selections across a map comparison', () => {
  const view = galleryView('?q=A%26B&collection=histidine&area=weight-loss&floor=clinical&mass=small&sort=light&ids=anserine,balenine', RESEARCH_AREAS)
  const url = new URL(galleryComparisonHref(view), 'https://americanpeptide.com')
  expect(url.pathname).toBe('/research-atlas/compare')
  expect(url.searchParams.get('from')).toBe('gallery')
  expect(galleryView(url.search, RESEARCH_AREAS)).toEqual(view)
  url.searchParams.set('ids', 'anserine,carnosine')
  url.searchParams.set('redirect', 'https://example.org')
  expect(galleryHref(galleryView(url.search, RESEARCH_AREAS))).toBe(galleryHref({ ...view, ids: ['anserine', 'carnosine'] }))
})
