import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { incretins } from '@/lib/incretins'
import { getPeptideBySlug } from '@/lib/peptides'
import ResearchFindings from './ResearchFindings'

describe('incretin evidence', () => {
  it.each(incretins)('keeps status separate and cites each finding for $name', compound => {
    const findings = getPeptideBySlug(compound.slug)!.keyResearch!
    const html = renderToStaticMarkup(createElement(ResearchFindings, { compound, findings }))
    expect(html.split('<ul')[0]).toContain(compound.status)
    expect(html).not.toContain('503A compounding')
    const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)]
    expect(rows).toHaveLength(findings.length)
    rows.forEach(([, row], i) => {
      expect(row).toContain(findings[i].split(' — ')[0])
      expect(row).toMatch(/Clinical trial|Preclinical \+ clinical|Pharmacology/)
      const urls = row.match(/https:\/\/[^\s"'<)]+/g) ?? []
      expect(
        urls.some(url =>
          /^https:\/\/(?:pubmed\.ncbi\.nlm\.nih\.gov|www\.accessdata\.fda\.gov)\//.test(url)
        )
      ).toBe(true)
      const pmid = findings[i].match(/PMID (\d+)/)?.[1]
      if (pmid) expect(row).toContain(`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`)
    })
    if (compound.slug === 'semaglutide') {
      expect(rows[1][1]).toContain('PMID 37952131')
      expect(rows[1][1]).toContain('PMID 40162642')
    }
    if (compound.slug === 'retatrutide') {
      expect(rows[0][1]).toContain('Preclinical + clinical')
      expect(rows[4][1]).toContain('https://doi.org/10.1056/NEJMoa2610676')
      expect(rows[4][1]).toContain('https://clinicaltrials.gov/study/NCT05931367')
    }
  })
})

describe('research compound evidence', () => {
  it.each([
    ['bpc-157', ['Cells + animals', 'Preclinical review', 'Animals + cells', 'Catalog comparison', 'Systematic review']],
    ['epitalon', ['Cell study', 'Cell study', 'Animal study', 'Animal study · extract', 'Evidence summary']],
    ['dsip', ['Animal study', 'Clinical trial', 'Review', 'Review', 'Reported vote']],
  ] as const)('keeps citations with their findings for %s', (slug, types) => {
    const findings = getPeptideBySlug(slug)!.keyResearch!
    const html = renderToStaticMarkup(createElement(ResearchFindings, {
      compound: { slug, status: 'Not FDA-approved' },
      findings,
      compounding: { label: 'PCAC', href: 'https://www.fda.gov/meeting' },
    }))
    const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)]
    expect(rows).toHaveLength(types.length)
    rows.forEach(([, row], i) => {
      expect(row).toContain(types[i])
      const ids = Array.from(findings[i].matchAll(/PMID (\d+)/g), match => match[1])
      expect(Array.from(row.matchAll(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\//g), match => match[1])).toEqual(ids)
      expect(row.match(/https:\/\/doi\.org\//g) ?? []).toHaveLength(ids.length)
      if (types[i] !== 'Clinical trial') expect(row).not.toContain('Clinical trial')
    })
    if (slug === 'epitalon') {
      expect(rows[1][1]).toMatch(/Original article.*10315-x.*Correction.*10326-8/)
      expect(rows[4][1]).not.toContain('<a ')
    }
    if (slug === 'bpc-157') {
      expect(rows[2][1]).toMatch(/Staresinic et al\..*00110-4.*Chang et al\..*00945.2010/)
      expect(rows[3][1]).toContain('/catalog/tb-500')
    }
    expect(html.split('<ul')[0]).toContain('https://www.fda.gov/meeting')
    expect(html).toContain('FDA safety concerns')
    expect(html).not.toContain('Review overdue')
  })

  it('flags the overdue compounding record separately from approval', () => {
    const html = renderToStaticMarkup(createElement(ResearchFindings, {
      compound: { slug: 'dsip', status: 'Not FDA-approved' },
      findings: [],
      compounding: { label: 'PCAC', href: 'https://www.fda.gov/meeting' },
      overdue: { key: 'dsip.compoundingStatus', field: 'compoundingStatus', asOf: '2026-09-02', reviewBy: '2026-11-01' },
    }))
    expect(html).toMatch(/Not FDA-approved.*503A compounding.*2026-09-02.*Review overdue/)
    expect(html).toContain('does not authorize compounding')
  })
})
