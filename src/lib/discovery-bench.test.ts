import { expect, it } from 'vitest'
import { commandFilters, createSequenceIndex, matchesFacets, motifHits, searchSequences } from './catalog-search'
import { getPeptideBySlug, PEPTIDES } from './peptides'

const index = createSequenceIndex(PEPTIDES)
import { blend, blendHref, componentBlendHref, readBlendState } from './blend-math'
import { overDeliveryNote } from './blend'
import { citationFormats } from './citation-export'

it('returns overlapping hits and absolute coordinates, prioritizing exact hits', () => {
  expect(motifHits('CAAAG', 'AAA', 1).map(h => [h.start,h.end,h.mismatch])).toEqual([[2,4,null],[1,3,1],[3,5,5]])
  expect(motifHits('A?A', 'AAA', 1)).toEqual([])
  expect(motifHits('CAA','AAA',0)).toEqual([])
  expect(searchSequences(index, 'kpaddag',0).get('bpc-157')).toMatchObject({ start: 7, end: 13, text: 'KPADDAG' })
  expect(searchSequences(index, 'LKKTETQ',0).get('tb-500')?.start).toBe(1)
  expect(searchSequences(index, 'AEDG',0).has('epitalon')).toBe(true)
})

it('combines range, sequence, complexity and approval facets', () => {
  const peptide = getPeptideBySlug('bpc-157')!
  const { text, facets } = commandFilters('KPADDAG minDa:1400 maxDa:1500 fda:no sequence:yes')
  expect(text).toBe('KPADDAG')
  expect(matchesFacets(peptide,facets)).toBe(true)
  facets.set('difficulty','unknown')
  expect(matchesFacets(peptide,facets)).toBe(false)
  expect(matchesFacets({...peptide,molecularWeight:undefined},new URLSearchParams('minDa=0'))).toBe(false)
})

it('floors non-integer yields and flags strictly above 2%', () => {
  const run = (massMg:number) => blend(1,[{massMg:1,doseMcg:100},{massMg,doseMcg:100}])
  const decimal = blend(1, [{massMg:1,doseMcg:100}, {massMg:0.00306,doseMcg:0.3}])
  expect(overDeliveryNote(decimal.components[1].overFraction)).toBeNull()
  expect(run(1.02).units).toBe(10)
  expect(overDeliveryNote(run(1.02).components[1].overFraction)).toBeNull()
  expect(overDeliveryNote(run(1.02001).components[1].overFraction)).toBeTruthy()
  expect(blend(3,[{massMg:1,doseMcg:300}])).toMatchObject({doses:3,drawMl:1,units:100})
  expect(blend(0,[{massMg:0,doseMcg:0}]).units).toBe(0)
  expect(blend(Infinity,[{massMg:Infinity,doseMcg:1}]).units).toBe(0)
})

it('round trips custom rows and rejects corrupt blend links', () => {
  const read = (path:string) => readBlendState(new URL(path,'https://example.org').search)
  const initial = read(componentBlendHref(['bpc-157','tb-500']))!
  expect(initial.rows.map(r => r.name)).toEqual(['BPC-157','TB-500'])
  const state = {...initial, water:'2.00', rows:initial.rows.map(r => ({...r, name:'A & B',mass:'1e-2',dose:'20'}))}
  expect(read(blendHref(state))).toEqual(state)
  expect(readBlendState('blend=%7B')).toBeNull()
  expect(read(blendHref({...state,ph:'15'}))).toBeNull()
  expect(read(componentBlendHref(['bad-slug','tb-500']))).toBeNull()
  const result = citationFormats({title:'Bench',path:blendHref(state),references:[],summary:state})
  expect(read(result.url)).toEqual(state)
  expect(JSON.parse(result.json).schema).toBe('americanpeptide.bench-snapshot.v1')
  expect(result.bib).toContain(result.url)
})
