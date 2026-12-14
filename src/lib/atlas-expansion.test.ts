import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mapHref, mapPair, mapSlugs } from './map-comparison'
import { atlasPath, atlasSlugs, hasAtlasFigures } from './atlas-figures'
import { expandedMaps } from './atlas-expansion'
import { getCompoundRecord } from './compound-records'
import { LISTED_PEPTIDES } from './peptides'

it('links every comparison map to a distinct listed record and its PubChem deposit', () => {
  const slugs = [...atlasSlugs, ...expandedMaps]
  expect(new Set(slugs).size).toBe(40)
  for (const slug of slugs) {
    expect(LISTED_PEPTIDES.some(p => p.slug === slug), slug).toBe(true)
    const record = getCompoundRecord(slug)!
    const cid = record.pubchemCid
    if (!('value' in cid)) throw new Error(slug)
    const dir = hasAtlasFigures(slug) ? atlasPath(slug) : '/graphics/atlas'
    for (const kind of ['map', 'thumb']) {
      const svg = readFileSync(`public${dir}/${slug}-${kind}.svg`, 'utf8')
      expect(svg, slug).toContain('PubChem CID ' + cid.value)
      expect(svg, slug).toContain('Research use only')
      expect(svg, slug).toMatch(/data-atoms="[1-9]\d*"/)
    }
  }
})

it('preserves ordered pairs and always supplies two distinct known structures', () => {
  for (const first of mapSlugs) {
    for (const second of mapSlugs) {
      const url = new URL(mapHref([first, second]), 'https://americanpeptide.com')
      const pair = mapPair(url.searchParams.get('ids'))
      expect(pair[0]).toBe(first)
      expect(pair[1]).not.toBe(first)
      expect(mapSlugs.has(pair[1])).toBe(true)
      if (first !== second) expect(pair[1]).toBe(second)
    }
  }
  expect(mapPair(null)).toEqual(['semaglutide', 'liraglutide'])
  expect(mapPair('unknown,ss-31,ss-31,ghk-cu,vip')).toEqual(['ss-31', 'ghk-cu'])
})
