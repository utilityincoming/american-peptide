import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { incretins } from '@/lib/incretins'
import { getPeptideBySlug } from '@/lib/peptides'
import IncretinFindings from './IncretinFindings'

describe('incretin evidence', () => {
  it.each(incretins)('keeps status separate and cites each finding for $name', compound => {
    const findings = getPeptideBySlug(compound.slug)!.keyResearch!
    const html = renderToStaticMarkup(createElement(IncretinFindings, { compound, findings }))
    expect(html.split('<ul')[0]).toContain(compound.status)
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
