import { incretins } from '@/lib/incretins'
import { homeAtlas } from '@/lib/home-atlas'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { getCompoundRecord } from '@/lib/compound-records'
import { atlasPath, atlasSlugs, diagramSources, hasAtlasFigures } from '@/lib/atlas-figures'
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
  expect(hasAtlasFigures('glutathione')).toBe(false)
})

// Independent PubChem V2000 snapshots, 2026-12-13. See docs/atlas-figures.md.
const connectivity = {
  semaglutide: '9f16891fdae40a6f9e211e0a28b365cd95a2b05c544e7b6f194a013b16b68cfa',
  tirzepatide: '49184940b09bf487d24fc809e8899a98538d116cf1bc1459887d2577764b51bd',
  retatrutide: '427204c457e7c0561dbbf7260054ff075f3271e37b3e77a24257e10193401e85',
  cagrilintide: '34f50e599a0da8890ff1e9be7cde36af1beb254b851ec51ce18f896672a92853',
  'aod-9604': '32a23b155ba26d73fd9806bb268a5949caf21cfa41712fb7dd1d0fb19769a0c3',
  'ghk-cu': '2fef8d1e244802deab56f93767439e197392053e681ffe54c615a1149bc616d1',
  tesamorelin: '9f1b09e647c8d39156538df09143dcecf1806dfc19005518cd4bd0074e23d4ec',
  'bpc-157': '4e267e87603283527542f6ea57b322a74247d1caf65301148560f3af2037e778',
  epitalon: '9d7006cf5d23ed7d717dc4f10c10accd602383384fb4a99cb6fc0b57adfede18',
  ipamorelin: '2ceb111722075494050c26e15f4d313c76410f719f9fd24bfee73ebe9dc6f862',
  'tb-500': '2c9868bfffb1817e2ceb27c21b2ccf80589e770fc573efee9c0fcfc0fe598ab7',
  'mots-c': '59983e0fbf1787eda5ccad0b5c7701a6b3e959d57979703241357b001f73a9f5',
  'cjc-1295-with-dac': 'f04936500f52e8f7de4a94847a2e4db8b20437793436e190cfdeb17252b22063',
  'cjc-1295-no-dac': '419f7b77252cbd248b70d8c33f5e7c77a2a89cc1b486dd1cd1b4ac4bcb136073',
  sermorelin: '22b49412cff861d0634f9c1c058fee0801b2dff7801deacd226dc18125f0f9e1',
  semax: 'f3c4cee019b3f666a152ff3dc69c16853a580b802c519e34c9d98e5d5674b25a',
  selank: '1bf264177257b79ed23a568b323620bccc6be47445f7cc4821076b5e9c9b48cb',
  dsip: '5e55e47e6352d02bf546191b46ab041871fd6930e984f61c19b44fe12244bb37',
  'pt-141': 'd14aafb154668826f3bedce49170545d5d65a6207efcfd198544bfcc24856027',
  kpv: '14ae640b69fc5b9b93f6f66ec4e7d34f5fe5bfc971d0608b16dcb79b34559ede',
}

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
    const atoms = svg.match(/<g data-atoms="\d+"(?: data-schematic="true")?>(.+?)<\/g>/)?.[1] ?? ''
    const circles = [...atoms.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="(#[a-f0-9]+)"/g)]
    const heavy = elements.reduce((sum, [, , n]) => sum + Number(n || 1), 0)
    const positions = circles.map(circle => circle[1] + ' ' + circle[2])
    expect(new Set(positions).size).toBe(positions.length)
    if (svg.includes('data-schematic="true"')) {
      expect(kind).toBe('thumb')
      expect(circles.length).toBeGreaterThan(3)
      expect(circles.length).toBeLessThan(heavy)
      expect(Math.min(...circles.map(circle => Number(circle[3])))).toBeGreaterThanOrEqual(2)
      expect(svg).toContain('Thumbnail schematic of the same layout')
    } else {
      expect(circles.length).toBe(heavy)
      for (const [, element, n] of elements) {
        expect(circles.filter(circle => circle[4] === palette[element])).toHaveLength(Number(n || 1))
      }
      const atomsByColor = circles.map(circle => Object.keys(palette).find(key => palette[key] === circle[4]))
      const edges = [...atoms.matchAll(/<path d="([^"]+)"/g)].map(([, path]) =>
        [...path.matchAll(/M([\d.]+ [\d.]+)L([\d.]+ [\d.]+)/g)].map(([, from, to]) =>
          [positions.indexOf(from), positions.indexOf(to)].sort((a, b) => a - b).join('-')
        ).sort().join(',')
      )
      const graph = [atomsByColor.join(','), edges[0], edges[1] ?? ''].join('|')
      expect(createHash('sha256').update(graph).digest('hex')).toBe(connectivity[slug])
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
  expect(diagram.match(/>(PROPOSED|ESTABLISHED|UNRESOLVED)</g)).toEqual([`>${entry.status.toUpperCase()}<`])
  for (const { href } of diagramSources(slug)) expect(diagram).toContain(href)
  for (const svg of [read('map'), diagram]) {
    expect(svg).toContain('viewBox="0 0 420 540"')
    expect(svg).not.toMatch(/NaN|undefined|Infinity/)
  }
})

it.each(incretins)('matches the $slug download to the monograph receptor panel', ({ slug, targets }) => {
  const svg = readFileSync(`public/graphics/atlas/${slug}-mechanism.svg`, 'utf8')
  const receptors = [...svg.matchAll(/<g transform="translate\([^"]+\)" fill="([^"]+)"[\s\S]*?<\/g>\s*<text[^>]*>([^<]+)<\/text>/g)]
  expect(receptors.map(match => match[2])).toEqual(['GLP-1R', 'GIP-R', 'GCGR'])
  expect(receptors.filter(match => match[1] === '#75e2e6').map(match => match[2])).toEqual(targets)
})
