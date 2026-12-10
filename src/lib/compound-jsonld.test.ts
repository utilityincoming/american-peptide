// Local stand-in for the Rich Results Test / Schema.org validator (those were
// not run): every catalog page's JSON-LD has a valid @context, the expected
// @type, and no null, empty string, empty array or empty object at any depth.

import { describe, it, expect } from 'vitest'
import { getCompoundRecord } from './compound-source'
import { presentCompound, compoundEntityInput } from './compound-presenter'
import { molecularEntityJsonLd, breadcrumbJsonLd, faqPageJsonLd, datasetJsonLd } from './schema'
import { getPeptideBySlug } from './peptides'
import { ALL_SLUGS } from './compound-fixtures'

function emptyPaths(node: unknown, path = '$'): string[] {
  if (node === null || node === undefined) return [path]
  if (typeof node === 'string') return node.trim() === '' ? [path] : []
  if (typeof node === 'number') return Number.isFinite(node) ? [] : [path]
  if (Array.isArray(node)) return node.length === 0 ? [path] : node.flatMap((v, i) => emptyPaths(v, `${path}[${i}]`))
  if (typeof node === 'object') {
    const entries = Object.entries(node)
    return entries.length === 0 ? [path] : entries.flatMap(([k, v]) => emptyPaths(v, `${path}.${k}`))
  }
  return []
}

describe('catalog JSON-LD shape', () => {
  it('the checker catches empties at depth', () => {
    expect(emptyPaths({ a: { b: [] }, c: '', d: null, e: {} })).toEqual(['$.a.b', '$.c', '$.d', '$.e'])
  })

  for (const slug of ALL_SLUGS) {
    it(slug, () => {
      const p = getPeptideBySlug(slug)!
      const found = getCompoundRecord(slug)!
      const input = { ...compoundEntityInput(presentCompound(found.record, found.origin)), shortDescription: p.shortDescription, aliases: p.aliases }
      const blocks: [string, unknown][] = [
        ['MolecularEntity', molecularEntityJsonLd(input)],
        ['Dataset', datasetJsonLd(input)],
        ['BreadcrumbList', breadcrumbJsonLd([{ name: 'Catalog', path: '/catalog' }, { name: p.name, path: `/catalog/${slug}` }])],
      ]
      if (p.faqs?.length) blocks.push(['FAQPage', faqPageJsonLd(p.faqs)])
      for (const [type, ld] of blocks) {
        const o = ld as Record<string, unknown>
        expect(o['@context'], type).toBe('https://schema.org')
        expect(o['@type'], type).toBe(type)
        expect(emptyPaths(ld), `${slug} ${type}`).toEqual([])
      }
    })
  }
})
