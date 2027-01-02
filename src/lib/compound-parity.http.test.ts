// HTTP layer of the parity check: against a running server, the JSON-LD the
// HTML page actually ships, the .md the twin actually serves and the JSON
// record must agree byte for byte, and both responses carry their Link
// relations. Runs in CI after `npm start` (quality-guard.yml) with
// PARITY_BASE_URL set; skipped (and reported as skipped) without it.

import { describe, it, expect } from 'vitest'
import { getCompoundRecord } from './compound-records'
import { profileModified } from './profile-history'
import { isUnavailable } from './compound-record'
import { UNAVAILABLE_TEXT } from './compound-presenter'
import { ALL_SLUGS } from './compound-fixtures'

const BASE = process.env.PARITY_BASE_URL

function jsonLdBlocks(html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
}

describe.runIf(!!BASE)(`HTML ↔ .md ↔ JSON over HTTP (${BASE ?? 'PARITY_BASE_URL unset'})`, () => {
  for (const slug of ALL_SLUGS) {
    it(slug, async () => {
      const page = await fetch(`${BASE}/catalog/${slug}`, { headers: { accept: 'text/html' } })
      expect(page.status).toBe(200)
      expect(page.headers.get('link')).toContain(`<https://americanpeptide.com/catalog/${slug}.md>; rel="alternate"; type="text/markdown"`)
      const html = await page.text()
      expect(html).toMatch(new RegExp(`<link rel="alternate" type="text/markdown" href="https://americanpeptide.com/catalog/${slug}.md"`))
      const blocks = jsonLdBlocks(html)
      const entity = blocks.find((b) => b['@type'] === 'MolecularEntity')!
      expect(entity, 'MolecularEntity block').toBeTruthy()

      const twin = await fetch(`${BASE}/catalog/${slug}.md`)
      expect(twin.status).toBe(200)
      expect(twin.headers.get('link')).toContain(`<https://americanpeptide.com/catalog/${slug}>; rel="canonical"`)
      const md = await twin.text()

      const record = getCompoundRecord(slug)!
      const webPage = blocks.find(block => block['@type'] === 'WebPage')
      // Editorial corrections update the page without re-verifying the source record.
      expect(webPage?.dateModified, slug + ' WebPage').toBe(profileModified(record))
      expect(md.match(/^Last verified: (.+)$/m)?.[1], slug + ' Markdown').toBe(record.lastVerified)

      const ids = (entity.identifier as { propertyID: string; value: string }[] | undefined) ?? []
      const checks = [
        ['molecularFormula', 'Molecular formula', entity.molecularFormula],
        ['molecularWeight', 'Molecular weight', (entity.molecularWeight as { value?: number } | undefined)?.value],
        ['cas', 'CAS number', ids.find((i) => i.propertyID === 'CAS')?.value],
        ['pubchemCid', 'PubChem CID', ids.find((i) => i.propertyID === 'PubChem CID')?.value],
      ] as const
      for (const [key, label, ldValue] of checks) {
        const field = record[key]
        const row = md.split('\n').find((l) => l.startsWith(`| ${label} | `))
        const cell = row?.split(' | ')[1].replace(/ \[\^\d+\]$/, '').replace(/^\[(.*)\]\(.*\)$/, '$1')
        if (isUnavailable(field)) {
          expect(cell, `${slug}.${key} md`).toBe(
            key === 'pubchemCid' && slug === 'enicepatide' ? 'None (CID pending)' : UNAVAILABLE_TEXT)
          expect(ldValue, `${slug}.${key} HTML JSON-LD`).toBeUndefined()
        } else {
          const json = String(field.value)
          expect(String(ldValue), `${slug}.${key} HTML JSON-LD`).toBe(json)
          expect(cell, `${slug}.${key} md`).toBe(key === 'molecularWeight' ? `${json} g/mol` : json)
        }
      }
    })
  }
})
