import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { audit, dossier, fixtures } from './audit'

const [draft, baseline] = Object.values(fixtures)
it.each([
  [draft, 17, 5],
  [baseline, 100, 0],
] as const)('scores and hashes fixture %#', async (snapshot, score, blockers) => {
  const { data, markdown } = await dossier(snapshot, '')
  const sha256 = createHash('sha256').update(snapshot).digest('hex')
  expect(data).toMatchObject({ score, blockers, sha256, version: '1.0.0' })
  for (const token of [sha256, data.timestamp, data.version, '| Category', 'Remediation checklist'])
    expect(markdown).toContain(token)
})
it('reports exact source lines and deductions, including repeated matches', () => {
  const result = audit(draft)
  expect(result.scores).toEqual([0, 50, 5, 20, 0])
  expect(result.findings).toContainEqual(
    expect.objectContaining({ line: 2, excerpt: 'relieves pain', severity: 'blocker' }),
  )
  expect(result.findings).toContainEqual(expect.objectContaining({ line: 4, excerpt: 'dosing' }))
  expect(result.findings.some((f) => f.action.includes('placeholder'))).toBe(true)
  expect(audit(baseline).lots).toEqual(['GLY-2411'])
  expect(audit(baseline).findings).toEqual([])
})
it('resolves links without requesting them and catches missing paths', () => {
  expect(audit(draft, 'https://example.org/').links).toEqual(['https://example.org/reports/sample.pdf'])
  expect(audit('<a href="#">COA</a>').findings.some((f) => f.action.includes('valid PDF'))).toBe(true)
  expect(
    audit('diagnostic\r\nprevention\r\nadministration\r\nreconstitution')
      .findings.slice(0, 4)
      .map((f) => f.line),
  ).toEqual([1, 2, 3, 4])
})

it('distinguishes a COA from adjacent navigation on a minified page', () => {
  const html = '<a href="/returns">Returns</a><a href="/lots/AAA123.pdf">COA</a>'
  expect(audit(html, 'https://example.org').links).toEqual(['https://example.org/lots/AAA123.pdf'])
})
