import CatalogTelemetryBar from './CatalogTelemetryBar'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getPubchemVerification } from '@/lib/verification'
import StructurePreview from './StructurePreview'
import digests from './structure-digests.json'
import { getPeptideBySlug } from '@/lib/peptides'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { formulaParts } from '@/lib/chemical-formula'
import SequencePropertyStrip from './SequencePropertyStrip'
import StructureCard from './StructureCard'

describe('catalog specimen rendering', () => {
  it('subscripts counts without treating hydrate coefficients or explicit charge magnitudes as counts', () => {
    const formula = 'Ca(OH)2·2H2O^2+'
    const parts = formulaParts(formula)
    expect(parts.map(({ text }) => text).join('')).toBe(formula)
    expect(parts.filter(({ subscript }) => subscript).map(({ text }) => text)).toEqual(['2', '2'])
  })

  it('links from an absent sequence to the structure and formula', () => {
    const html = renderToStaticMarkup(createElement(SequencePropertyStrip, { structureHref: '#specimen' }))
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
  it.each(Object.entries(digests))('pins the local %s depiction to the verified PubChem record', (slug, digest) => {
    const peptide = getPeptideBySlug(slug)!
    const { cid } = getPubchemVerification(slug)!
    const src = `/structures/${cid}.png`
    const image = readFileSync('public' + src)
    expect(createHash('sha256').update(image).digest('hex')).toBe(digest)
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([600, 600])
    const html = renderToStaticMarkup(createElement(StructurePreview, { name: peptide.name, peptide, inlineOnly: true, cid }))
    expect(html).toContain(`src="${src}"`)
    expect(html).toContain(`href="https://pubchem.ncbi.nlm.nih.gov/compound/${cid}"`)
    expect(html).not.toContain('/_next/image')
  })


  it('uses the backbone and full catalog mass for a conjugate with a CID', () => {
    const html = renderToStaticMarkup(createElement(StructureCard, {
      name: 'Fixture', cid: 123, compact: true,
      peptide: { name: 'Fixture', sequence: 'GEPPPGKPADDAGLV', molecularWeight: 1419.54321, syntheticFeatures: ['Fatty-acid acylation'] },
    }))
    expect(html).toContain('15 aa · 1419.54321 Da · Fatty-acid acylation')
    expect(html).not.toContain('<img')
  })
})

describe('catalog mass scale', () => {
  it.each([
    ['5-amino-1mq', 'Small molecule'],
    ['bpc-157', '15 aa'],
    ['maritide', 'Conjugate'],
    ['bimagrumab', 'Antibody'],
  ])('labels the structure class or residue count for %s', (slug, label) => {
    const peptide = getPeptideBySlug(slug)!
    const html = renderToStaticMarkup(createElement(CatalogTelemetryBar, { peptide }))
    expect(html).toContain(label)
    expect(html).toContain('Molecular weight')
    expect(html).toContain('log scale')
    expect(html).not.toContain('Equally spaced ticks')
    expect(html).not.toContain('<img')
  })
})
