import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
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
