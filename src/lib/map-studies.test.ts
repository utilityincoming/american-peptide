import { expect, it } from 'vitest'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { mapEntries } from './map-entries'
import { galleryComparisonHref, galleryHref, galleryMatches, galleryView } from './map-gallery'
import { studyDesign, studyKinds, studyLabel } from './map-studies'

const entries = mapEntries().map(m => ({ ...m, kinds: studyKinds(introductions.get(m.slug)?.pmid) }))
const matches = (query: string) => galleryMatches(entries, galleryView(query)).map(m => m.slug)

it('labels every featured paper and leaves unselected or replacement papers unclassified', () => {
  for (const { slug, kinds } of entries) {
    const pmid = introductions.get(slug)?.pmid
    expect(kinds.length > 0).toBe(Boolean(pmid && readings.has(pmid)))
  }
  expect(studyKinds('unknown')).toEqual([])
  expect(matches('study=unknown')).toHaveLength(100)
  expect(matches('study=review').sort()).toEqual([
    'abarelix', 'amylin', 'angiotensin-iii', 'apelin-13', 'balenine',
    'bradykinin', 'buserelin', 'desmopressin', 'histrelin', 'll-37', 'met-enkephalin', 'nafarelin',
    'neurotensin', 'oxytocin', 'secretin-16129665', 'somatostatin', 'substance-p',
  ])
  expect(matches('study=human')).toHaveLength(36)
  expect(matches('study=human&q=ghk-cu')).toEqual([])
  expect(matches('study=lab&q=ghk-cu')).toEqual(['ghk-cu'])
})

it('includes mixed studies in both groups without duplicating their maps', () => {
  const animal = matches('study=animal')
  const lab = matches('study=lab')
  expect(animal).toHaveLength(27)
  expect(lab).toHaveLength(17)
  expect(animal.filter(slug => lab.includes(slug)).sort()).toEqual(['angiotensin-iv', 'bronchogen', 'ghrp-2', 'hexarelin', 'kpv', 'neurokinin-a', 'vilon'])
  expect(studyLabel(studyKinds('18061177'))).toBe('Animal + Laboratory')
})

it('persists the paper filter through comparisons and the return link', () => {
  const view = galleryView('?study=lab&ids=ghk-cu,ss-31&sort=light')
  const url = new URL(galleryComparisonHref(view), 'https://americanpeptide.com')
  expect(galleryView(url.search)).toEqual(view)
  expect(galleryHref(view)).toContain('study=lab')
})

it('keeps study design labels specific without repeating the model', () => {
  expect(studyDesign('37062921', 'Lab study')).toBe('Laboratory study')
  expect(studyDesign('33567185', 'Randomized trial')).toBe('Human · Randomized trial')
  expect(studyDesign('18061177', 'Cells and mice')).toBe('Animal + Laboratory · Cells and mice')
})

it('keeps featured human trials separate from the monograph evidence floor', () => {
  expect(entries.filter(m => m.kinds.length)).toHaveLength(90)
  expect(matches('study=human&floor=preclinical')).toContain('carbetocin')
  expect(matches('study=human&floor=clinical')).not.toContain('carbetocin')
})
