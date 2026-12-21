import { describe, expect, it } from 'vitest'
import { evidenceRole, meaningfulPublicationTypes, publicationGroup, publicationLabel } from './publication-types'

describe('publication types', () => {
  it('drops indexing noise that says nothing about the article kind', () => {
    expect(meaningfulPublicationTypes(['Journal Article', 'Research Support, N.I.H., Extramural', 'Review']))
      .toEqual(['Review'])
  })

  it.each([
    [['Randomized Controlled Trial', 'Journal Article'], 'Trials', 'Randomized trial', 'primary'],
    [['Clinical Trial, Phase II'], 'Trials', 'Clinical Trial, Phase II', 'primary'],
    [['Meta-Analysis', 'Systematic Review'], 'Reviews', 'Meta-analysis', 'secondary'],
    [['Review'], 'Reviews', 'Review', 'secondary'],
    [['Case Reports'], 'Case reports', 'Case report', 'primary'],
    [['Preprint'], 'Preprints', 'Preprint · Not peer reviewed', 'unknown'],
    [['Editorial'], 'Other', 'Editorial', 'commentary'],
    [['Journal Article'], 'Other', 'Journal article', 'unknown'],
    [[], 'Other', 'Journal article', 'unknown'],
  ] as const)('%j → %s / %s / %s', (types, group, label, role) => {
    expect(publicationGroup(types)).toBe(group)
    expect(publicationLabel(types)).toBe(label)
    expect(evidenceRole(types)).toBe(role)
  })

  it('never lets a retracted trial pass as a trial', () => {
    const types = ['Randomized Controlled Trial', 'Retracted Publication']
    expect(publicationGroup(types)).toBe('Other')
    expect(publicationLabel(types)).toBe('Retracted publication')
    expect(evidenceRole(types)).toBe('unknown')
  })

  it('does not infer a study population from an untyped journal article', () => {
    // "Journal Article" alone could be human, animal, cell or computational work.
    expect(evidenceRole(['Journal Article'])).toBe('unknown')
  })
})
