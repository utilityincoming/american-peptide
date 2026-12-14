import { atoms as palette, mapSummary } from './map-summary'
import { relatedMaps } from './map-guides'
import { mapEntry } from './map-entries'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mapBase, mapHref, mapPair, mapSlugs } from './map-comparison'
import { atlasPath, atlasSlugs, hasAtlasFigures } from './atlas-figures'
import { expandedMaps } from './atlas-expansion'
import { getCompoundRecord } from './compound-records'
import { PEPTIDES } from './peptides'

it('links every comparison map to a distinct monograph and its PubChem deposit', () => {
  const slugs = [...atlasSlugs, ...expandedMaps]
  expect(new Set(slugs).size).toBe(100)
  // These public monographs are intentionally excluded from catalog browsing.
  const unlisted = new Set(['exenatide', 'mazdutide', 'petrelintide', 'leuprolide', 'glucagon', 'ghk',
    'desmopressin', 'terlipressin', 'octreotide', 'lanreotide', 'goserelin', 'nafarelin', 'histrelin', 'angiotensin-ii',
    'carbetocin', 'buserelin', 'leu-enkephalin', 'met-enkephalin', 'bradykinin', 'substance-p',
    'angiotensin-i', 'angiotensin-iii', 'angiotensin-iv', 'angiotensin-1-7',
    'cetrorelix', 'ganirelix', 'degarelix', 'abarelix',
    'secretin-16129665', 'gastrin-17', 'caerulein', 'sincalide',
    'neurotensin', 'neurokinin-a', 'neurokinin-b', 'kassinin',
    'carnosine', 'anserine', 'homocarnosine', 'balenine'])
  const deposits = new Set<number>()
  // The standalone coenzyme map follows the same identity and asset checks.
  expect(mapSlugs.has('nad-plus')).toBe(false)
  for (const slug of [...slugs, 'nad-plus']) {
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
    expect(mapBase(slug)).toBe(dir + '/' + slug)
    for (const kind of ['map', 'thumb']) {
      const svg = readFileSync(`public${dir}/${slug}-${kind}.svg`, 'utf8')
      expect(svg, slug).toContain(`PubChem CID ${cid.value} · https://pubchem.ncbi.nlm.nih.gov/compound/${cid.value} ·`)
      expect(svg, slug).toContain(kind === 'map' ? 'viewBox="0 0 420 540"' : 'viewBox="0 0 100 100"')
      if (kind === 'map') {
        const elements = new Set(formula.value.match(/[A-Z][a-z]?/g))
        for (const [symbol, label, color] of palette) {
          expect(svg.includes(`fill="${color}"/><text`) && svg.includes(`>${label}</text>`), slug + ' ' + symbol).toBe(elements.has(symbol))
        }
      }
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
  const pair = [mapEntry('ghk-cu'), mapEntry('epitalon')]
  const result = mapSummary(pair)
  expect(result.formula).toContain('Cu −1')
  expect(result.mass).toContain('11.56 Da lighter')
  expect(mapSummary(pair.reverse()).formula).toContain('Cu +1')
  expect(mapSummary([mapEntry('hexarelin'), mapEntry('argireline')]).mass).toContain('equal')
})

it('keeps each illustrated record traceable to distinct, dated sources', () => {
  for (const slug of mapSlugs) {
    const { approvalStatus, trials, pmids } = getCompoundRecord(slug)!
    const entry = mapEntry(slug)
    const { evidence } = entry
    expect(new URL(trials.query).hostname, slug).toBe('clinicaltrials.gov')
    expect(['eutils.ncbi.nlm.nih.gov', 'www.ebi.ac.uk'], slug).toContain(new URL(pmids.query).hostname)
    expect(new Set(trials.items.map(t => t.nctId)).size, slug).toBe(evidence.studies)
    expect(new Set(pmids.items.map(p => p.pmid)).size, slug).toBe(evidence.citations)
    expect(evidence.studies, slug).toBeLessThanOrEqual(trials.matched)
    expect(evidence.citations, slug).toBeLessThanOrEqual(pmids.total)
    expect(trials.items.every(t => t.retrieved === evidence.registry && t.title.trim()), slug).toBe(true)
    expect(pmids.items.every(p => p.retrieved === evidence.pubmed && p.title.trim()), slug).toBe(true)
    // Empty searches are valid. Flag a newly empty record for explicit review.
    if (!evidence.studies && !evidence.citations) {
      expect(slug).toBe('snap-8')
      expect(trials.matched + pmids.total).toBe(0)
    }
    if ('value' in approvalStatus) {
      expect(approvalStatus.source, slug).toMatch(/^https:\/\//)
      expect(entry.approvalDate, slug).toBe(approvalStatus.asOf)
      expect(entry.approval, slug).toBe({
        'fda-approved': 'FDA-approved',
        'approved-discontinued': 'Approved, discontinued',
        'not-approved': 'Not FDA-approved',
      }[approvalStatus.value])
    } else {
      expect(entry.approval, slug).toBe('US approval unresolved')
      expect(entry.approvalDate, slug).toBeUndefined()
    }
  }
})
