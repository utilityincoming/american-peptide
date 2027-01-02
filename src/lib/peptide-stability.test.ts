import { describe, expect, it } from 'vitest'
import { fragileNote, hasStabilityNote, labelWindows, stabilitySlugs } from './peptide-stability'
import { guideAnswer } from './agent-guides'
import { PEPTIDES, getPeptideBySlug } from './peptides'

const ask = (name: string) => guideAnswer(`How stable is ${name} after reconstitution, and how should the solution be stored?`)?.content ?? ''

describe('storage facts for the few compounds that have them', () => {
  it('only covers compounds in the catalog', () => {
    expect(stabilitySlugs().filter(slug => !getPeptideBySlug(slug))).toEqual([])
  })

  it('stays rare, so a warning still means something', () => {
    const fragile = stabilitySlugs().filter(slug => fragileNote(slug))
    expect(fragile.length).toBeGreaterThan(0)
    expect(fragile.length).toBeLessThan(PEPTIDES.length * 0.1)
  })

  it('cites a label, a study or a mechanism for every warning', () => {
    for (const slug of stabilitySlugs()) {
      const note = fragileNote(slug)
      if (!note) continue
      expect(note.citations.length, slug).toBeGreaterThan(0)
      for (const citation of note.citations) {
        expect(citation.url, slug).toMatch(/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov|dailymed\.nlm\.nih\.gov)\//)
        expect(['label', 'study', 'mechanism']).toContain(citation.basis)
      }
      expect(note.reason.length, slug).toBeGreaterThan(40)
    }
  })

  it('links every in-use window to the label it came from', () => {
    for (const slug of stabilitySlugs()) {
      for (const label of labelWindows(slug)) {
        expect(label.url, slug).toContain('dailymed.nlm.nih.gov')
        expect(label.product.length, slug).toBeGreaterThan(2)
      }
    }
  })

  it('says nothing about the peptides with no specific data', () => {
    for (const slug of ['melanotan-2', 'melanotan-1', 'bpc-157', 'tb-500', 'semaglutide', 'ipamorelin']) {
      expect(hasStabilityNote(slug), slug).toBe(false)
    }
  })
})

describe('the catalog keeps time pressure to the cited cases', () => {
  // Urgency in a storage field is a stability claim. It needs the same backing
  // as a warning, or the catalog drifts back to hurrying people for no reason.
  const URGENCY = /use (?:it )?(?:promptly|quickly)|short window|short-lived|used? immediately|for later use|not kept/i

  it('never hurries a compound with nothing to cite', () => {
    const offenders = PEPTIDES
      .filter(p => [p.storage, p.handling].some(text => text && URGENCY.test(text)))
      .filter(p => !hasStabilityNote(p.slug))
      .map(p => p.slug)
    expect(offenders).toEqual([])
  })
})

describe('the agent reflects the same facts', () => {
  it('adds the exception and the label windows where they exist', () => {
    expect(ask('Glucagon')).toContain('This one is an exception')
    expect(ask('Glucagon')).toContain('pubmed.ncbi.nlm.nih.gov/21727528')
    const somatropin = ask('Somatropin (rHGH)')
    expect(somatropin).toContain('What approved products say')
    expect(somatropin).toContain('Norditropin')
  })

  it('adds nothing for a peptide with no specific data', () => {
    const answer = ask('Melanotan II')
    expect(answer).not.toContain('This one is an exception')
    expect(answer).not.toContain('What approved products say')
    expect(answer).toContain('28 days')
  })
})
