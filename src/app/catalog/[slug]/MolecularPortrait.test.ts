import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import EstimandTable from '@/components/EstimandTable'
import { getCompoundRecord } from '@/lib/compound-records'
import { analyses, percent } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'
import { introductions, readings } from './AtlanticHero'
import { molecularPortrait } from './MolecularPortrait'

function portrait(slug: string) {
  const record = getCompoundRecord(slug)!
  const pmid = introductions.get(slug)!.pmid
  const { picture, result, note } = molecularPortrait(record, pmid)!
  return { picture: renderToStaticMarkup(picture), result: renderToStaticMarkup(result), note, paper: readings.get(pmid)! }
}

it.each(incretins)('pairs $slug targets with the featured analysis and its own placebo group', ({ slug, targets }) => {
  const { picture, result, note, paper } = portrait(slug)
  const trial = analyses[slug]
  expect(paper.subject).toBe(trial.trial)
  for (const target of targets) expect(picture).toContain('>' + target + '</text>')
  expect(result).toContain(trial.weeks + ' weeks')
  expect(note).toContain(slug === 'tirzepatide' ? 'treatment-regimen' : 'treatment-policy')
  expect(result.match(/−[\d.]+%/g)).toEqual(paper.finding.match(/−[\d.]+%/g))
  const rows = Array.from(result.matchAll(/<li>(.*?)<\/li>/g), match => match[1].replace(/<[^>]+>/g, ''))
  expect(rows.at(-1)).toMatch(/^Placebo−/)
  const change = trial.rows.find(row => row.strategy === 'treatment-regimen')!.value
  expect(rows).toContain(trial.dose + percent(change))
})

it('distinguishes qualitative animal findings from the two combination assays', () => {
  const rat = portrait('bpc-157')
  expect(rat.picture).toContain('G E P P P G K P A D D A G L V')
  expect(rat.result).toContain('Limb function')
  expect(rat.result).not.toContain('<rect')
  expect(rat.note).toContain('rats')
  const skin = portrait('ghk-cu')
  expect(skin.picture).toContain('Cu²⁺')
  expect(skin.result).toContain('25.4×</strong>Cultured fibroblasts')
  expect(skin.result).toContain('2.03×</strong>Isolated skin')
  expect(skin.note).toContain('GHK-Cu and hyaluronic acid')
})

const sequences = [
  ['epitalon', 'AEDG'],
  ['semax', 'MEHFPGP'],
  ['selank', 'TKPRPGP'],
  ['dsip', 'WAGGDASGE'],
  ['mots-c', 'MRWQEMGYIFYPRKLR'],
]

it.each(sequences)('numbers %s residues in source order without replacing the study finding', (slug, expected) => {
  const { picture, result, note } = portrait(slug)
  const labels = Array.from(picture.matchAll(/<text [^>]*>([^<]+)<\/text>/g), match => match[1])
  expect(labels.filter((_, i) => i % 3 === 0)).toEqual(Array.from(expected, (_, i) => String(i + 1)))
  expect(labels.filter((_, i) => i % 3 === 1).join('')).toBe(expected)
  expect(result).toBe('')
  expect(note).toBeUndefined()
})

it('omits the illustration if the featured citation changes or belongs to another compound', () => {
  for (const [slug, intro] of introductions) {
    const record = getCompoundRecord(slug)!
    expect(molecularPortrait(record, 'unknown')).toBeUndefined()
    expect(Boolean(molecularPortrait(record, intro.pmid))).toBe(
      ['semaglutide', 'tirzepatide', 'retatrutide', 'bpc-157', 'ghk-cu', ...sequences.map(([id]) => id)].includes(slug),
    )
  }
})

it.each(incretins)('keeps $slug placebo values paired with their analysis', compound => {
  const trial = analyses[compound.slug]
  const [efficacy, featured] = trial.rows
  const { result } = portrait(compound.slug)
  const html = renderToStaticMarkup(createElement(EstimandTable, { compound }))
  expect(trial.rows.find(row => row.strategy === compound.strategy)?.placebo).toBe(compound.placebo)
  expect(result).toContain('<strong>' + percent(featured.placebo) + '</strong></li></ul>')
  for (const row of [efficacy, featured]) {
    expect(html).toContain(percent(row.value) + ' with ' + compound.name + ' and ' + percent(row.placebo) + ' with placebo')
  }
})
