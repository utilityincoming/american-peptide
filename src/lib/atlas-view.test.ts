import { expect, it } from 'vitest'
import { atlasHref, initial, lenses, resolveAtlas, type Lens } from './atlas-view'
import { receptorTargets } from './comparison-insights'
import { homeAtlas } from './home-atlas'
import { getPeptideBySlug } from './peptides'
import { getAreasForPeptide } from './research-areas'

const entries: (Record<Lens, string[]> & { slug: string })[] = homeAtlas.map(({ slug, mechanism }) => ({
  slug,
  Receptors: receptorTargets(slug),
  Mechanisms: [mechanism],
  'Research areas': getAreasForPeptide(getPeptideBySlug(slug)!).map(area => area.label),
}))

it('opens every illustrated monograph on its own compound, even without a known receptor', () => {
  for (const entry of entries) {
    const view = resolveAtlas(entries, '?compound=' + entry.slug)
    expect(view.active).toBe(entry)
    expect(view.lens).toBe(entry.Receptors.length ? 'Receptors' : 'Mechanisms')
  }
})

it('restores shared views across all topics, including labels with ampersands', () => {
  for (const lens of lenses) {
    for (const entry of entries) {
      for (const topic of entry[lens]) {
        const { search } = new URL(atlasHref(lens, topic, entry.slug), 'https://americanpeptide.com')
        const view = resolveAtlas(entries, search)
        expect(view.lens).toBe(lens)
        expect(view.topic).toBe(topic)
        expect(view.active).toBe(entry)
        expect(view.matches).toEqual(entries.filter(item => item[lens].includes(topic)))
      }
    }
  }
})

it('falls back to populated topics for invalid links and never selects an unrelated compound', () => {
  for (const lens of lenses) {
    const view = resolveAtlas(entries, atlasHref(lens, 'unknown', 'missing').split('?')[1])
    expect(view.topic).toBe(initial[lens])
    expect(view.matches).toContain(view.active)
  }
  const view = resolveAtlas(entries, '?target=GLP-1R&compound=dsip')
  expect(view.active.Receptors).toContain('GLP-1R')
})
