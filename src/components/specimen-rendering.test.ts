import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { formulaParts } from '@/lib/chemical-formula'
import SequenceRibbon from './SequenceRibbon'
import StructureCard from './StructureCard'

describe('catalog specimen rendering', () => {
  it('subscripts counts without treating hydrate coefficients or explicit charge magnitudes as counts', () => {
    const formula = 'Ca(OH)2·2H2O^2+'
    const parts = formulaParts(formula)
    expect(parts.map(({ text }) => text).join('')).toBe(formula)
    expect(parts.filter(({ subscript }) => subscript).map(({ text }) => text)).toEqual(['2', '2'])
  })

  it('links from an absent sequence to the structure and formula', () => {
    const html = renderToStaticMarkup(createElement(SequenceRibbon, { structureHref: '#specimen' }))
    expect(html).toContain('No linear unmodified sequence available.')
    expect(html).toContain('href="#specimen"')
    expect(html).not.toContain('Copy 1-letter')
  })

  it('renders a formula and mass specimen with no remote request when the CID is absent', () => {
    const html = renderToStaticMarkup(createElement(StructureCard, {
      name: 'Fixture', formula: 'C62H98N16O22', molecularWeight: 1419.5,
    }))
    expect(html).toContain('role="img"')
    expect(html).toContain('Molecular specimen for Fixture')
    expect(html).toContain('<sub>62</sub>')
    expect(html).toContain('1,419.5 g/mol')
    expect(html).not.toContain('/_next/image')
    expect(html).not.toContain('<dialog')
  })

  it('exposes a labelled zoom action and canonical external record for a valid CID', () => {
    const html = renderToStaticMarkup(createElement(StructureCard, { name: 'Fixture', cid: 123 }))
    expect(html).toContain('Zoom 2D structure of Fixture')
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html).toContain('href="https://pubchem.ncbi.nlm.nih.gov/compound/123"')
    expect(html).toContain('rel="noopener noreferrer"')
  })
})

describe('catalog structure preview', () => {
  it('uses the backbone and full catalog mass for a conjugate with a CID', () => {
    const html = renderToStaticMarkup(createElement(StructureCard, {
      name: 'Fixture', cid: 123, compact: true,
      peptide: { name: 'Fixture', sequence: 'GEPPPGKPADDAGLV', molecularWeight: 1419.54321, syntheticFeatures: ['Fatty-acid acylation'] },
    }))
    expect(html).toContain('15 aa · 1419.54321 Da · Fatty-acid acylation')
    expect(html).not.toContain('<img')
  })
})
