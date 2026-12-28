import { afterEach, expect, it, vi } from 'vitest'
import { citationInventory } from './citation-inventory'
import { parseBatch, scan, verifyBatch } from './evidence-monitor'
import { kv } from './kv'
import { REPORT_KEY } from './evidence-state'
import { readAnswerCache, writeAnswerCache } from './agent-answer-cache'
import { GET as admin } from '@/app/api/admin/evidence-monitor/route'
import { GET as job } from '@/app/api/jobs/evidence-monitor/route'
import { expectedStudies } from './featured-studies.fixture'

const inventory = new Map(['12345', '23456'].map(id => [id, new Set(['catalog'])]))
const xml = (notice = '') => '<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>12345</PMID>' +
  '<Article><ArticleTitle>Example</ArticleTitle></Article>' + notice +
  '</MedlineCitation><PubmedData><ReferenceList><Reference><PMID>99999</PMID></Reference></ReferenceList></PubmedData></PubmedArticle></PubmedArticleSet>'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs() })

it('deduplicates every catalog paper and includes the complete reviewed set', () => {
  const ids = citationInventory()
  console.log('Distinct monitored PMIDs:', ids.size)
  expect(ids.size).toBeGreaterThanOrEqual(3544)
  for (const pmid of expectedStudies.values()) expect(ids.has(pmid), pmid).toBe(true)
  expect(ids.get('33567185')).toContain('src/lib/peptides.ts')
  expect(ids.get('26746470')).toContain('correction notice')
})

it('distinguishes reviewed corrections from new and replaced notices', async () => {
  const records = new Map([['26284720', new Set(['catalog'])]])
  const check = (notice: string) => scan(records, null, async () => new Map([
    ['26284720', { id: '26284720', flags: ['ErratumIn:' + notice] }],
  ]))
  expect((await check('26746470')).findings[0].priority).toBe(4)
  expect((await check('99999')).findings[0].priority).toBe(3)
})

it.each(['RetractionIn', 'ExpressionOfConcernIn', 'ErratumIn', 'CorrectedandRepublishedIn'])('keeps %s linked to its own article', type => {
  const rows = parseBatch(xml(`<CommentsCorrections RefType="${type}"><PMID>67890</PMID></CommentsCorrections>`), ['12345'])
  expect([...rows.values()]).toEqual([{ id: '12345', flags: [type + ':67890'] }])
})

it('recognizes books and distinguishes repeated omissions from upstream errors', async () => {
  const book = parseBatch('<PubmedArticleSet><PubmedBookArticle><BookDocument><PMID>12345</PMID></BookDocument></PubmedBookArticle></PubmedArticleSet>', ['12345'])
  expect(book.has('12345')).toBe(true)
  const result = await scan(inventory, null, ids => verifyBatch(ids, async () => new Map(book)))
  expect(result.failed).toEqual([])
  expect(result.findings[0]).toMatchObject({ id: '23456', priority: 2, flags: ['Missing'] })
  const lookup = vi.fn().mockResolvedValueOnce(book).mockResolvedValueOnce(new Map())
  await expect(verifyBatch([...inventory.keys()], lookup)).rejects.toThrow('control')
})

it('refuses malformed, mismatched and empty responses', () => {
  for (const data of [xml().slice(0, -9), '<PubmedArticleSet/>', '<error/>', xml().replace('12345','999')]) {
    expect(() => parseBatch(data, ['12345'])).toThrow()
  }
})

it('preserves urgent findings through failed batches and tracks resolved notices', async () => {
  const first = await scan(inventory, null, async ids => parseBatch(xml('<PublicationType>Retracted Publication</PublicationType>'), ids))
  expect(first.findings.map(row => row.priority)).toEqual([1, 2])
  expect(first.failed).toEqual(['23456'])
  const failed = await scan(inventory, first, async () => { throw Error('offline') })
  expect(failed.findings).toEqual(first.findings)
  expect(failed.lastComplete).toBeNull()
  const next = await scan(inventory, failed, async ids => new Map(ids.map(id => [id, { id, flags: [] }])))
  expect(next.lastComplete).toBe(next.checkedAt)
  expect(next.findings[0].previous).toEqual(['Retracted Publication'])
})

it('invalidates only affected answers, including structured sources, after a notice', async () => {
  vi.stubEnv('AGENT_ANSWER_CACHE','on')
  const body = { provider: 'test', content: 'answer', sources: [{ pmid: '12345' }] }
  const original = kv.get.bind(kv)
  let report: string | null = null
  vi.spyOn(kv, 'get').mockImplementation(async key => key === REPORT_KEY ? report : original(key))
  await writeAnswerCache('affected', body)
  await writeAnswerCache('unrelated', { ...body, content: 'PMID 23456', sources: [] })
  expect(await readAnswerCache('affected')).toEqual(body)
  report = JSON.stringify({ findings: [], invalidated: { 12345: Date.now() } })
  expect(await readAnswerCache('affected')).toBeNull()
  expect(await readAnswerCache('unrelated')).toBeTruthy()
  report = JSON.stringify({ findings: [{ id: '12345', priority: 1 }], invalidated: {} })
  await writeAnswerCache('blocked', { ...body, sources: [], content: 'https://pubmed.ncbi.nlm.nih.gov/12345/' })
  expect(await readAnswerCache('blocked')).toBeNull()
})

it('keeps the private report and scan credentials separate', async () => {
  vi.stubEnv('ADMIN_SECRET','admin-test')
  vi.stubEnv('CRON_SECRET','cron-test')
  const req = (token: string) => new Request('https://americanpeptide.com/', { headers: { authorization: 'Bearer ' + token } })
  expect((await admin(req('cron-test'))).status).toBe(401)
  expect((await job(req('admin-test'))).status).toBe(401)
  vi.spyOn(kv,'get').mockResolvedValue(null)
  const missing = await admin(req('admin-test'))
  expect(missing.status).toBe(404)
  expect(missing.headers.get('cache-control')).toBe('no-store')
})
