import { expect, it } from 'vitest'
import { mapSlugs } from '@/lib/map-comparison'
import { topics } from './topics'

it('keeps each interpretation with its original pair of illustrated papers', () => {
  expect(topics.map(({ key, pair }) => [key, ...pair.map(p => p.pmid)])).toEqual([
    ['tumor-progression', '19704057', '25014687'],
    ['hormone-suppression', '35947347', '26683629'],
    ['blood-pressure', '28528561', '18305265'],
  ])
  for (const { pair } of topics) {
    for (const { entry, study } of pair) {
      expect(mapSlugs.has(entry.slug)).toBe(true)
      expect(study.limit).toBeTruthy()
    }
  }
})
