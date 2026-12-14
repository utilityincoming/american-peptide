import { expect, it } from 'vitest'
import { mapEntries } from './map-entries'
import { galleryHref, galleryMatches, galleryPath, galleryView } from './map-gallery'

const entries = mapEntries()
const results = (search: string) => galleryMatches(entries, galleryView(search))

it('searches all illustrated structures by name, formula and PubChem ID', () => {
  expect(results('')).toHaveLength(40)
  for (const m of entries) {
    for (const term of [m.name.toUpperCase(), m.formula.toLowerCase(), String(m.cid)]) {
      expect(results('?q=' + encodeURIComponent(term))).toContain(m)
    }
  }
})

it('preserves ordered, distinct selections across filtered views', () => {
  const view = galleryView('?q=GHK%20Cu&mass=small&sort=heavy&ids=vip,vip,unknown,ss-31,selank')
  expect(view.ids).toEqual(['vip', 'ss-31'])
  expect(galleryView(new URL(galleryHref(view), 'https://americanpeptide.com').search)).toEqual(view)
  expect(galleryHref(galleryView('?mass=invalid&sort=invalid&ids=unknown'))).toBe(galleryPath)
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
