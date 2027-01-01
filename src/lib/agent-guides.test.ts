import { describe, expect, it } from 'vitest'
import { guideAnswer } from './agent-guides'
import { PEPTIDES } from './peptides'
import { getGlossaryTerm } from './glossary'

describe('written answers to suggested handling questions', () => {
  it('answers the certificate question shown on the site', () => {
    const answer = guideAnswer('How do I read a peptide certificate of analysis?')
    expect(answer?.content).toContain('/tools/coa-decoder')
    expect(answer?.content).toContain('Match the lot number')
    expect(answer?.sources.map(s => s.url)).toEqual(['/glossary/coa'])
    expect(getGlossaryTerm('coa')).toBeDefined()
    expect(guideAnswer('How do I read a COA?')).not.toBeNull()
  })

  it('answers the calculator storage question without promising a shelf life', () => {
    const answer = guideAnswer('How stable are research peptides after reconstitution with bacteriostatic water, and how should they be stored?')
    expect(answer?.content).toContain("doesn't show that a peptide stays intact for 28 days")
    expect(answer?.content).not.toMatch(/\d\s*(?:–|-|to)\s*\d+\s*weeks/)
    expect(answer?.sources.map(s => s.url)).toContain('https://pubmed.ncbi.nlm.nih.gov/36986796/')
    expect(guideAnswer('How long does a reconstituted peptide last in the refrigerator?')).not.toBeNull()
  })

  it('answers the calculator question for every catalog name', () => {
    const missed = PEPTIDES.filter(p => !guideAnswer(`How stable is ${p.name} after reconstitution, and how should the solution be stored?`))
    expect(missed.map(p => p.name)).toEqual([])
    expect(guideAnswer('How stable is BPC-157 after reconstitution, and how should the solution be stored? (PubChem CID 9941957)')?.content).toContain('/catalog/bpc-157')
  })

  it('leaves narrower or unrelated questions to the model', () => {
    for (const q of [
      'How do I read a peptide certificate of analysis for an oxidized impurity?',
      'How stable are BPC-157 and TB-500 after reconstitution, and how should they be stored?',
      'How do I store reconstituted milk?',
      'How long does reconstituted semaglutide in a 5 mg vial last?',
      'What does a certificate of analysis cost?',
    ]) expect(guideAnswer(q), q).toBeNull()
  })
})
