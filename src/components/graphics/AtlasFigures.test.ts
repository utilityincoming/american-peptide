import { homeAtlas } from '@/lib/home-atlas'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { getCompoundRecord } from '@/lib/compound-records'
import { atlasPath, atlasSlugs, hasAtlasFigures } from '@/lib/atlas-figures'
import { AtlasProfile, phaseRows } from './AtlasFigures'

it.each(atlasSlugs)('matches the catalog identity and evidence for %s', slug => {
  const record = getCompoundRecord(slug)!
  const asset = (kind: string) => readFileSync(`public${atlasPath(slug)}/${slug}-${kind}.svg`, 'utf8')
  for (const kind of ['map', 'thumb']) {
    expect(asset(kind)).toContain(record.name)
    expect(asset(kind)).toContain(`PubChem CID ${'value' in record.pubchemCid && record.pubchemCid.value}`)
  }
  expect(asset('map')).toContain(String('value' in record.molecularFormula && record.molecularFormula.value))
  if (atlasPath(slug) === '/graphics/gh') {
    expect(asset('receptor')).toContain(slug === 'ipamorelin' ? 'GHS-R1a' : 'GHRH-R')
  } else {
    expect(asset('mechanism')).toContain(record.name)
    expect(asset('mechanism')).toContain('Research use only')
  }
  expect(phaseRows(record).reduce((sum, row) => sum + row.count, 0)).toBe(record.trials.items.length)
  const html = renderToStaticMarkup(createElement(AtlasProfile, { record }))
  expect(html).toContain(`${record.trials.items.length} saved studies`)
  expect(html).toContain(`${record.pmids.items.length} saved citations`)
  expect(html).toContain(record.trials.retrieved)
  expect(html).toContain(record.pmids.retrieved)
  if (slug === 'sermorelin') expect(html).toContain('since discontinued')
})

it('assigns a combined trial to its highest phase and leaves other catalog art alone', () => {
  const record = getCompoundRecord('tesamorelin')!
  const trial = { ...record.trials.items[0], phases: ['PHASE1', 'PHASE2'] }
  const rows = phaseRows({ ...record, trials: { ...record.trials, items: [trial] } })
  expect(rows.map(row => row.count)).toEqual([0, 1, 0, 0, 0])
  expect(hasAtlasFigures('semaglutide')).toBe(false)
})

it.each(atlasSlugs)('keeps the structure, legend and diagram sources consistent for %s', slug => {
  const record = getCompoundRecord(slug)!
  const folder = atlasPath(slug)
  const read = (kind: string) => readFileSync(`public${folder}/${slug}-${kind}.svg`, 'utf8')
  const formula = 'value' in record.molecularFormula ? record.molecularFormula.value : ''
  const elements = [...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)].filter(([, element]) => element !== 'H')
  const palette: Record<string, string> = { C: '#0c2942', N: '#00769a', O: '#c4344a', S: '#997400', Cu: '#b36319' }
  for (const kind of ['map', 'thumb']) {
    const svg = read(kind)
    expect(svg).toContain('Not to scale')
    expect(svg).toContain('Research use only')
    const atoms = svg.match(/<g data-atoms="\d+">(.+?)<\/g>/)?.[1] ?? ''
    const circles = [...atoms.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill="(#[a-f0-9]+)"/g)]
    expect(circles.length).toBe(elements.reduce((sum, [, , n]) => sum + Number(n || 1), 0))
    for (const [, element, n] of elements) {
      expect(circles.filter(circle => circle[3] === palette[element])).toHaveLength(Number(n || 1))
    }
    const xs = circles.map(circle => Number(circle[1]))
    const ys = circles.map(circle => Number(circle[2]))
    expect(xs[0]).toBeLessThanOrEqual(xs.reduce((sum, x) => sum + x, 0) / xs.length + 0.01)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(Math.max(...ys) - Math.min(...ys))
  }
  const diagram = read(folder === '/graphics/gh' ? 'receptor' : 'mechanism')
  expect(diagram).toContain(`https://americanpeptide.com/catalog/${slug}#mechanism`)
  expect(diagram).toContain('02 / MECHANISM')
  const entry = homeAtlas.find(item => item.slug === slug)!
  expect(diagram).toContain(entry.status.toUpperCase())
  for (const svg of [read('map'), diagram]) {
    expect(svg).toContain('viewBox="0 0 420 540"')
    expect(svg).not.toMatch(/NaN|undefined|Infinity/)
  }
})
