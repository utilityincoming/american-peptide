import { expect, it } from 'vitest'
import { atlasSlugs } from './atlas-figures'
import { getCompoundRecord } from './compound-records'
import { homeAtlas } from './home-atlas'

it('covers every illustrated compound exactly once and cites its own saved records', () => {
  expect(homeAtlas.map(entry => entry.slug).sort()).toEqual([...atlasSlugs].sort())
  for (const entry of homeAtlas) {
    const record = getCompoundRecord(entry.slug)!
    expect(record.pmids.items).toContainEqual(entry.paper)
    expect(entry.verified).toBe(record.lastVerified)
  }
})

it('restricts the long-acting human study to the DAC form', () => {
  const entries = homeAtlas.filter(entry => entry.paper.pmid === '16352683')
  expect(entries.map(entry => [entry.slug, entry.setting])).toEqual([
    ['cjc-1295-with-dac', 'Human'],
    ['cjc-1295-no-dac', 'Related only'],
  ])
})

it('distinguishes human cell lines from studies in people', () => {
  const entry = homeAtlas.find(item => item.slug === 'epitalon')!
  expect(entry.paper.title).toMatch(/cell lines/i)
  expect(entry.setting).toBe('Laboratory')
})

it('keeps DSIP uncertainty separate from established receptor activity', () => {
  expect(homeAtlas.find(entry => entry.slug === 'dsip')).toMatchObject({ setting: 'Review', status: 'Unresolved' })
  expect(homeAtlas.find(entry => entry.slug === 'pt-141')).toMatchObject({ setting: 'Human', status: 'Established' })
})
