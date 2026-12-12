import { expect, it } from 'vitest'
import { getPeptideBySlug } from './peptides'
import { buildPeptideStory } from './peptide-story'

it.each(['spps', 'purification'])('uses separate incretin narratives for %s', stage => {
  const texts = ['semaglutide', 'tirzepatide', 'retatrutide'].map(slug => {
    const peptide = getPeptideBySlug(slug)!
    const beat = buildPeptideStory(peptide).beats.find(b => b.stage === stage)!
    expect(beat.body).toBe(stage === 'spps' ? peptide.story?.assembly : peptide.story?.purification)
    expect(beat.body.toLowerCase()).toContain(slug)
    if (slug !== 'semaglutide') expect(beat.body).not.toMatch(/\bshort\b/)
    return beat.body
  })
  expect(new Set(texts).size).toBe(3)
})
