import { describe, it, expect } from 'vitest'
import {
  presentCompound,
  compoundMarkdown,
  compoundEntityInput,
  resolveSource,
  UNAVAILABLE_TEXT,
  NO_TRIALS_TEXT,
} from './compound-presenter'
import { COMPOUND_RECORDS } from './compound-records'
import type { CompoundRecord } from './compound-record'
import { GOLDEN_SLUGS } from './compound-fixtures'

const rec = (slug: string): CompoundRecord => {
  const r = COMPOUND_RECORDS.get(slug)
  if (!r) throw new Error(`missing record ${slug}`)
  return r
}
const view = (slug: string) => presentCompound(rec(slug))

describe('presentCompound', () => {
  it('is pure: the same record always yields the same view', () => {
    expect(presentCompound(rec('semaglutide'))).toEqual(presentCompound(rec('semaglutide')))
  })

  it('renders an unavailable field as "Not publicly disclosed" with a reason footnote, and leaves it out of JSON-LD', () => {
    const v = view('retatrutide')
    const seq = v.spec.find((r) => r.key === 'sequence')!
    expect(seq.display).toBe(UNAVAILABLE_TEXT)
    expect(seq.unavailable).toBe(true)
    expect(seq.value).toBeUndefined()
    expect(seq.source).toBeUndefined()
    expect(v.footnotes.find((f) => f.n === seq.footnote)?.text).toMatch(/No residue-level sequence/)
    const cas = v.spec.find((r) => r.key === 'cas')!
    expect(cas.display).toBe(UNAVAILABLE_TEXT)
    expect(compoundEntityInput(v)).not.toHaveProperty('cas')
    // No N-/C-terminus rows invented for an undisclosed sequence.
    expect(v.spec.some((r) => r.key === 'nTerm' || r.key === 'cTerm')).toBe(false)
  })

  it('flags a source conflict in a footnote without overwriting the kept value', () => {
    // No committed record has an open conflict, so inject one.
    const base = rec('ghk-cu')
    const v = presentCompound({
      ...base,
      cas: { value: '89030-95-5', source: 'repo:src/lib/peptides.ts', conflict: { value: '11111-11-1', source: 'pubchem:139035031#xrefs-RN' } },
    })
    const cas = v.spec.find((r) => r.key === 'cas')!
    expect(cas.value).toBe('89030-95-5')
    expect(v.footnotes.find((f) => f.n === cas.footnote)?.text).toMatch(/Conflict under review: PubChem CID 139035031 .* gives 11111-11-1/)
  })

  it('states "No registered trials found" for an empty snapshot rather than rendering a blank', () => {
    const v = view('epitalon')
    expect(v.trials).not.toBeNull()
    expect(v.trials!.groups).toEqual([])
    expect(v.trials!.stage).toBeNull()
    expect(compoundMarkdown(v)).toContain(`Trial stage: ${NO_TRIALS_TEXT}`)
  })

  it('groups trials by phase, highest first, linking each NCT to the registry', () => {
    const v = view('retatrutide')
    const labels = v.trials!.groups.map((g) => g.label)
    expect(labels[0]).toBe('Phase 3')
    expect(v.trials!.stage).toBe('Phase 3')
    for (const g of v.trials!.groups)
      for (const t of g.trials) expect(t.href).toBe(`https://clinicaltrials.gov/study/${t.nctId}`)
  })

  it('shows sequence termini and modifications from the record', () => {
    const v = view('tirzepatide')
    expect(v.spec.find((r) => r.key === 'cTerm')?.display).toBe('amide (-NH2)')
    expect(v.spec.find((r) => r.key === 'residueMods')?.display).toMatch(/^Aib2; Aib13; Lys20/)
  })

  it('resolves source schemes to labelled links', () => {
    expect(resolveSource('pubchem:56843331')).toEqual({ label: 'PubChem CID 56843331', href: 'https://pubchem.ncbi.nlm.nih.gov/compound/56843331' })
    expect(resolveSource('uniprot:A0A0C5B5G6').href).toBe('https://www.uniprot.org/uniprotkb/A0A0C5B5G6')
    expect(resolveSource('https://gsrs.ncats.nih.gov/ginas/app/ui/substances/63d90537-8bc7-4f27-970a-60eab6009eb1').label).toBe('FDA substance registry (GSRS)')
    expect(resolveSource('dailymed:27f15fac-7d98-4114-a2ec-92494a91da98').href).toMatch(/^https:\/\/dailymed\.nlm\.nih\.gov\//)
    expect(resolveSource('repo:src/lib/peptides.ts').href).toBeUndefined()
    expect(resolveSource('computed:average-mass(pubchem:1)').label).toBe('Computed: average-mass(PubChem CID 1)')
  })
})

describe('compoundMarkdown table escaping', () => {
  it('escapes backslashes before pipes so data cannot break out of a cell', () => {
    const base = COMPOUND_RECORDS.get('bpc-157')!
    const md = compoundMarkdown(
      presentCompound({ ...base, cas: { unavailable: true, reason: 'x', note: 'ends in \\| then a pipe' } }),
    )
    // Footnote text is outside the table; the reason text inside it is escaped.
    const tricky = presentCompound({ ...base, molecularFormula: { value: 'C1\\', source: 'repo:x' } } as never)
    const row = compoundMarkdown(tricky).split('\n').find((l) => l.startsWith('| Molecular formula | '))!
    expect(row).toContain('C1\\\\ |')
    expect(row.split(/(?<!\\)\|/).length).toBe(5)
    expect(md).toContain('| CAS number | Not publicly disclosed')
  })
})

describe('compoundMarkdown golden files', () => {
  for (const slug of GOLDEN_SLUGS) {
    it(`${slug} serializes to its golden file`, async () => {
      await expect(compoundMarkdown(view(slug))).toMatchFileSnapshot(`./__golden__/compound-${slug}.md`)
    })
  }
})
