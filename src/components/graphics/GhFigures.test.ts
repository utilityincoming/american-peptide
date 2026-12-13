import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { getCompoundRecord } from '@/lib/compound-records'
import { ghSlugs, hasGhFigures } from '@/lib/gh-figures'
import { GhProfile, phaseRows } from './GhFigures'

it.each(ghSlugs)('matches the catalog identity and evidence for %s', slug => {
  const record = getCompoundRecord(slug)!
  const asset = (kind: string) => readFileSync(`public/graphics/gh/${slug}-${kind}.svg`, 'utf8')
  for (const kind of ['map', 'thumb']) {
    expect(asset(kind)).toContain(record.name)
    expect(asset(kind)).toContain(`PubChem CID ${'value' in record.pubchemCid && record.pubchemCid.value}`)
  }
  expect(asset('map')).toContain(String('value' in record.molecularFormula && record.molecularFormula.value))
  expect(asset('receptor')).toContain(slug === 'ipamorelin' ? 'GHS-R1a' : 'GHRH-R')
  expect(phaseRows(record).reduce((sum, row) => sum + row.count, 0)).toBe(record.trials.items.length)
  const html = renderToStaticMarkup(createElement(GhProfile, { record }))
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
  expect(hasGhFigures('semaglutide')).toBe(false)
})
