import { mapSummary } from './map-summary'
import { relatedMaps } from './map-guides'
import { evidenceSnapshot } from './evidence-snapshot'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mapBase, mapHref, mapPair, mapSlugs } from './map-comparison'
import { atlasPath, atlasSlugs, hasAtlasFigures } from './atlas-figures'
import { expandedMaps } from './atlas-expansion'
import { getCompoundRecord } from './compound-records'
import { PEPTIDES } from './peptides'

it('links every comparison map to a distinct monograph and its PubChem deposit', () => {
  const slugs = [...atlasSlugs, ...expandedMaps]
  expect(new Set(slugs).size).toBe(80)
  // These public monographs are intentionally excluded from catalog browsing.
  const unlisted = new Set(['exenatide', 'mazdutide', 'petrelintide', 'leuprolide', 'glucagon', 'ghk',
    'desmopressin', 'terlipressin', 'octreotide', 'lanreotide', 'goserelin', 'nafarelin', 'histrelin', 'angiotensin-ii',
    'carbetocin', 'buserelin', 'leu-enkephalin', 'met-enkephalin', 'bradykinin', 'substance-p'])
  const deposits = new Set<number>()
  for (const slug of slugs) {
    const peptide = PEPTIDES.find(p => p.slug === slug)
    if (!peptide) throw new Error(slug)
    expect(Boolean(peptide.unlisted), slug).toBe(unlisted.has(slug))
    const record = getCompoundRecord(slug)!
    const cid = record.pubchemCid
    if (!('value' in cid)) throw new Error(slug)
    expect(deposits.has(cid.value), slug).toBe(false)
    deposits.add(cid.value)
    const formula = record.molecularFormula
    if (!('value' in formula)) throw new Error(slug)
    const atoms = Array.from(formula.value.matchAll(/([A-Z][a-z]?)(\d*)/g))
      .reduce((sum, [, symbol, n]) => sum + (symbol === 'H' ? 0 : Number(n || 1)), 0)
    const dir = hasAtlasFigures(slug) ? atlasPath(slug) : '/graphics/atlas'
    for (const kind of ['map', 'thumb']) {
      const svg = readFileSync(`public${dir}/${slug}-${kind}.svg`, 'utf8')
      expect(svg, slug).toContain('PubChem CID ' + cid.value)
      expect(svg, slug).toContain('Research use only')
      expect(svg, slug).toContain('data-atoms="' + atoms + '"')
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

it('offers a valid distinct starting comparison for every illustrated monograph', () => {
  for (const slug of mapSlugs) {
    const suggestions = relatedMaps(slug)
    expect(suggestions.length, slug).toBeGreaterThan(0)
    for (const { id } of suggestions) {
      expect(mapSlugs.has(id)).toBe(true)
      expect(id).not.toBe(slug)
    }
  }
})

it('reports signed changes, two-letter elements and equal masses without ranking evidence', () => {
  function entry(slug: string) {
    const record = getCompoundRecord(slug)!
    const { molecularFormula, molecularWeight } = record
    if (!('value' in molecularFormula && 'value' in molecularWeight)) throw new Error(slug)
    return { slug, name: record.name, formula: molecularFormula.value, mass: molecularWeight.value,
      evidence: evidenceSnapshot(record), path: mapBase(slug), cid: 1 }
  }
  const pair = [entry('ghk-cu'), entry('epitalon')]
  const result = mapSummary(pair)
  expect(result.formula).toContain('Cu −1')
  expect(result.mass).toContain('11.56 Da lighter')
  expect(mapSummary(pair.reverse()).formula).toContain('Cu +1')
  expect(mapSummary([entry('hexarelin'), entry('argireline')]).mass).toContain('equal')
})
