import { expect, it } from 'vitest'
import { getGlossaryTerm } from './glossary'
import { referenceGroups } from './reference-profiles'
import { getPeptideBySlug, LISTED_PEPTIDES, PEPTIDES } from './peptides'
import { getCompoundRecord } from './compound-records'
import { fitTitle, monographTitle } from './page-meta'
import { inspectSequence } from './sequence-visualizer'

it('keeps the ten supplementary records distinct from ranked cards and the Secretin pair', () => {
  const slugs = referenceGroups.flatMap(group => group.slugs)
  expect(slugs).toHaveLength(10)
  expect(new Set(slugs).size).toBe(slugs.length)
  for (const slug of slugs) {
    expect(slug).not.toMatch(/^secretin/)
    expect(getPeptideBySlug(slug)?.unlisted).toBe(true)
    expect(LISTED_PEPTIDES.some(p => p.slug === slug)).toBe(false)
    expect(getCompoundRecord(slug)?.lastVerified).toBeTruthy()
  }
  expect(getGlossaryTerm('neuropeptide')?.relatedPeptides).toEqual(
    expect.arrayContaining(referenceGroups.find(group => !group.category)!.slugs),
  )
})

it('only promises a sequence when the profile can render one', () => {
  const titles = new Set<string>()
  for (const p of PEPTIDES) {
    const hasSequence = !!inspectSequence(p.sequence, false)
    const title = monographTitle(p.name, p.slug, hasSequence)
    if (!hasSequence) expect(title, p.slug).not.toMatch(/sequence/i)
    titles.add(fitTitle(title))
  }
  expect(titles.size).toBe(PEPTIDES.length)
})
