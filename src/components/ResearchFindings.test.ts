import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getCompoundRecord } from '@/lib/compound-records'
import { presentCompound } from '@/lib/compound-presenter'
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

describe('finding-specific sources', () => {
  it.each([
    ['tb-500', [['22962027', '34348450'], ['10469335'], ['25015963', '10469335'], [], []]],
    ['ghk-cu', [['37062921', '29986520'], ['29986520'], ['31809714'], ['29986520'], ['29986520'], []]],
    ['mots-c', [['25738459'], ['25738459'], ['33473109'], ['36233287'], []]],
  ] as const)('distinguishes the study material and regulatory source for %s', (slug, citations) => {
    const view = presentCompound(getCompoundRecord(slug)!)
    const approval = view.spec.find(row => row.key === 'approvalStatus')!
    const html = renderToStaticMarkup(createElement(ResearchFindings, {
      compound: { slug, status: approval.display },
      findings: getPeptideBySlug(slug)!.keyResearch!,
      approval: approval.source,
      compounding: view.spec.find(row => row.key === 'compoundingStatus')?.source,
    }))
    const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)]
    expect(rows).toHaveLength(citations.length)
    rows.forEach(([, row], i) => {
      expect(Array.from(row.matchAll(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\//g), match => match[1])).toEqual(citations[i])
      expect(row.match(/https:\/\/doi\.org\//g) ?? []).toHaveLength(citations[i].length)
    })
    expect(html).not.toContain('Clinical trial')
    expect(html.match(/FDA safety concerns/g)).toHaveLength(1)
    if (slug === 'ghk-cu') {
      expect(html).toContain('non-injectable routes')
      expect(html).toContain('https://www.fda.gov/media/94155/download')
      expect(rows[5][1]).toMatch(/catalog\/ahk-cu.*catalog\/matrixyl/)
    } else {
      expect(html).toContain('Final HHS policy (McDermott analysis)')
    }
    if (slug === 'tb-500') {
      expect(rows[0][1]).toMatch(/TB-500 fragment.*Thymosin β4 · platelet actin/)
      expect(rows[3][1]).toContain('/catalog/bpc-157')
    }
    if (slug === 'mots-c') expect(rows[2][1]).toContain('Human observations + mice')
  })
})

describe('cognition research', () => {
  it.each([
    ['semax', ['16996037', '16362768', '29798983']],
    ['selank', ['26356395', '26924987', '11550013']],
    ['cerebrolysin', ['11145001', '28458521', '36979317', '31710397']],
  ] as const)('keeps evidence and regulatory scope distinct for %s', (slug, ids) => {
    const view = presentCompound(getCompoundRecord(slug)!)
    const html = renderToStaticMarkup(createElement(ResearchFindings, {
      compound: { slug, status: view.spec.find(row => row.key === 'approvalStatus')!.display },
      findings: getPeptideBySlug(slug)!.keyResearch!,
      compounding: view.spec.find(row => row.key === 'compoundingStatus')?.source,
    }))
    expect(Array.from(html.matchAll(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\//g), match => match[1])).toEqual(ids)
    expect(html.match(/https:\/\/doi\.org\//g)).toHaveLength(ids.length)
    expect(html).toContain('healthy adults')
    if (slug === 'semax') expect(html).toContain('Final HHS policy (McDermott analysis)')
    else expect(html).toContain('No compounding review on file')
    if (slug === 'selank') expect(html).toContain('did not test Selank alone')
    if (slug === 'cerebrolysin') expect(html).not.toContain('FDA safety concerns')
  })
})

it.each([
  ['ghrp-2', '503B compounding'],
  ['ghrp-6', '503B compounding'],
  ['mk-677', '503A and 503B compounding'],
  ['kisspeptin-10', '503A compounding'],
])('identifies the FDA program for %s', (slug, label) => {
  const view = presentCompound(getCompoundRecord(slug)!)
  expect(view.spec.find(row => row.key === 'compoundingStatus')?.label).toBe(label)
})
