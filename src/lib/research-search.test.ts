import { expect, it } from 'vitest'
import { matchesResearch, researchTerms } from './research-search'

it('matches research questions, typographic hyphens and aliases without matching empty questions', () => {
  const item = 'BPC-157 wound healing · Bepecin'
  expect(matchesResearch(item, researchTerms('What is BPC‑157 studied for?'))).toBe(true)
  expect(matchesResearch(item, researchTerms('Bepecin healing'))).toBe(true)
  expect(matchesResearch(item, researchTerms('BPC157 cognition'))).toBe(false)
  expect(matchesResearch(item, researchTerms('what is a peptide?'))).toBe(false)
  expect(matchesResearch('GLP-1R activation', researchTerms('How does GLP1R work?'))).toBe(true)
})
