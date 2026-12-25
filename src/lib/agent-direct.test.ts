import { describe, expect, it } from 'vitest'
import { directCalculatorAnswer } from './agent-direct'
import { getPeptideBySlug } from './peptides'

describe('deterministic-first answers', () => {
  it('answers molecular weight from the verified catalog without a model', () => {
    const p = getPeptideBySlug('bpc-157')!
    const answer = directCalculatorAnswer('What is the molecular weight of BPC-157?')
    expect(answer?.content).toContain(`${p.molecularWeight} Da`)
    expect(answer?.sources[0]).toMatchObject({ url: expect.stringContaining('/catalog/bpc-157') })
  })

  it('answers molecular formula from the verified catalog', () => {
    const p = getPeptideBySlug('bpc-157')!
    expect(directCalculatorAnswer('What is the molecular formula of BPC-157?')?.content).toContain(p.molecularFormula)
  })

  it('computes sequence properties from the stored sequence', () => {
    const answer = directCalculatorAnswer('What is the net charge and GRAVY of BPC-157?')
    expect(answer?.content).toContain('Net charge at pH 7.4')
    expect(answer?.content).toContain('GRAVY')
  })

  it('computes properties for a raw single-letter sequence', () => {
    const answer = directCalculatorAnswer('Sequence properties of ACDEK')
    expect(answer?.content).toContain('5 residues')
    expect(answer?.content).toContain('Average mass')
  })

  it('routes reconstitution arithmetic to the deterministic calculator', () => {
    const answer = directCalculatorAnswer('Reconstitute a 5 mg vial of BPC-157 with 2 mL water; what is the draw for 250 mcg?')
    expect(answer?.content).toContain('2500 mcg/mL')
    expect(answer?.content).toContain('10 units')
    expect(answer?.content).toContain('Whole doses per vial: 20')
  })

  it('routes cost-per-dose arithmetic to the deterministic calculator', () => {
    const answer = directCalculatorAnswer('What is the cost per dose for a $50 5 mg vial at 250 mcg?')
    expect(answer?.content).toContain('20 doses')
    expect(answer?.content).toContain('$2.5 per dose')
  })

  it('falls through for an ambiguous or general research question', () => {
    expect(directCalculatorAnswer('What does BPC-157 do in animal studies?')).toBeNull()
    expect(directCalculatorAnswer('How should I take BPC-157?')).toBeNull()
  })

  it('falls through instead of answering only part of a multi-compound or multi-intent question', () => {
    expect(directCalculatorAnswer('What is the molecular weight of BPC-157 and TB-500?')).toBeNull()
    expect(directCalculatorAnswer('What is the molecular weight and mechanism of BPC-157?')).toBeNull()
    expect(directCalculatorAnswer('What is the molecular weight and formula of BPC-157?')).toBeNull()
    expect(directCalculatorAnswer('What is the molecular weight and net charge of BPC-157?')).toBeNull()
    expect(directCalculatorAnswer('Reconstitute 5 mg with 2 mL and tell me the cost per dose at 250 mcg')).toBeNull()
    expect(directCalculatorAnswer('Compare sequence properties of ACDEK and GHK')).toBeNull()
    expect(directCalculatorAnswer('What is the molecular weight and half-life of BPC-157?')).toBeNull()
    expect(directCalculatorAnswer('What is the molecular weight and safety profile of BPC-157?')).toBeNull()
    expect(directCalculatorAnswer('Reconstitute 5 mg with 2 mL and tell me the half-life')).toBeNull()
  })
})
