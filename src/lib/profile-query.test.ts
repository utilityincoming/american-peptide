import { expect, it } from 'vitest'
import { profileQuery } from './agent-context'

const page = { kind: 'compound', slug: 'semaglutide' }
const question = 'What did they measure?'

it('uses only a known profile as a default subject', () => {
  expect(profileQuery(question, page, [])).toMatch(/^Semaglutide/i)
  expect(profileQuery(question, { ...page, slug: 'unknown-profile' }, [])).toBe(question)
  expect(profileQuery(question, { ...page, kind: 'comparison' }, [])).toBe(question)
})

it('respects a change of subject and avoids guessing after comparisons', () => {
  const other = 'What is tirzepatide?'
  expect(profileQuery(other, page, [])).toBe(other)
  expect(profileQuery(question, page, [other])).toMatch(/^Tirzepatide/i)
  expect(profileQuery(question, page, ['Semaglutide vs tirzepatide'])).toBe(question)
})
