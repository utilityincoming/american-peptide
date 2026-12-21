import { afterEach, describe, expect, it, vi } from 'vitest'
import { executeAgentTool, MAX_UPSTREAM_BYTES } from './agent-tools'
import { cachedLookup } from './kv'

afterEach(() => vi.unstubAllGlobals())

describe('agent lookups', () => {
  it('retries a transient response and reuses the successful result', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503, headers: { 'Retry-After': '0' } }))
      .mockResolvedValueOnce(Response.json({ studies: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const input = { query: 'lookup cache test' }
    const first = await executeAgentTool('search_clinical_trials', input)
    expect(first.isError).toBe(false)
    expect(await executeAgentTool('search_clinical_trials', input)).toEqual(first)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('refuses an oversized upstream body without retrying it', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('{}', { headers: { 'content-length': String(MAX_UPSTREAM_BYTES + 1) } }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const r = await executeAgentTool('search_pubmed', { query: 'oversized upstream fixture' })
    expect(r.isError).toBe(true)
    expect(r.content).toMatch(/too large/)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not retry or cache a permanent HTTP failure', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 400 }))
      .mockResolvedValueOnce(Response.json({ results: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const input = { query: 'failed lookup cache test' }
    expect((await executeAgentTool('search_uniprot', input)).isError).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect((await executeAgentTool('search_uniprot', input)).isError).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shares in-flight requests for normalized queries and revalidates at the tool TTL', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1000)
    try {
      let complete!: (response: Response) => void
      const deferred = new Promise<Response>((resolve) => { complete = resolve })
      const fetchMock = vi.fn()
        .mockReturnValueOnce(deferred)
        .mockImplementation(async () => Response.json({ studies: [] }))
      vi.stubGlobal('fetch', fetchMock)

      const search = (query: string) => executeAgentTool('search_clinical_trials', { query })
      const first = search('  cache normalization fixture  ')
      const duplicate = search('cache normalization fixture')
      expect(fetchMock).toHaveBeenCalledTimes(1)
      complete(Response.json({ studies: [] }))
      const [initial, concurrent] = await Promise.all([first, duplicate])
      expect(initial.isError).toBe(false)
      expect(concurrent).toEqual(initial)

      now.mockReturnValue(1000 + 3_600_000 - 1)
      expect(await search('cache normalization fixture')).toEqual(initial)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect((await search('cache distinct query fixture')).isError).toBe(false)
      expect(fetchMock).toHaveBeenCalledTimes(2)

      now.mockReturnValue(1000 + 3_600_000)
      expect(await search('cache normalization fixture')).toEqual(initial)
      expect(fetchMock).toHaveBeenCalledTimes(3)
    } finally {
      now.mockRestore()
    }
  })

  it('coalesces simultaneous requests and expires the in-memory response', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1000)
    try {
      const load = vi.fn().mockResolvedValueOnce({ id: 1 }).mockResolvedValueOnce({ id: 2 })
      expect(await Promise.all([
        cachedLookup('expiry-test', 1, load),
        cachedLookup('expiry-test', 1, load),
      ])).toEqual([{ id: 1 }, { id: 1 }])
      expect(load).toHaveBeenCalledTimes(1)
      now.mockReturnValue(2000)
      expect(await cachedLookup('expiry-test', 1, load)).toEqual({ id: 2 })
    } finally {
      now.mockRestore()
    }
  })
})

describe('lookup provenance', () => {
  it('labels PubMed articles by publication type and drops malformed PMIDs', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ esearchresult: { idlist: ['33567185', '36578889', 'PMC123', '0'] } }))
      .mockResolvedValueOnce(Response.json({
        result: {
          33567185: { title: 'Once-Weekly Semaglutide', source: 'N Engl J Med', pubdate: '2021 Mar 18', pubtype: ['Journal Article', 'Randomized Controlled Trial'] },
          36578889: { title: 'A meta-analysis', source: 'J Fixture', pubdate: '2022', pubtype: ['Meta-Analysis', 'Systematic Review'] },
        },
      }))
    vi.stubGlobal('fetch', fetchMock)

    const r = await executeAgentTool('search_pubmed', { query: 'provenance pubmed fixture' })
    expect(r.isError).toBe(false)
    const body = JSON.parse(r.content)
    expect(body.note).toMatch(/not of the population studied/)
    expect(body.articles.map((a: { pmid: string }) => a.pmid)).toEqual(['33567185', '36578889'])
    expect(body.articles[0]).toMatchObject({
      publicationTypes: ['Randomized Controlled Trial'],
      publicationLabel: 'Randomized trial',
      publicationGroup: 'Trials',
      evidenceRole: 'primary',
      pubdate: '2021 Mar 18',
      url: 'https://pubmed.ncbi.nlm.nih.gov/33567185/',
    })
    expect(body.articles[1]).toMatchObject({ publicationGroup: 'Reviews', evidenceRole: 'secondary' })
    expect(body.articles[1].retracted).toBeUndefined()
    // The summary request asks only for well-formed ids.
    expect(String(fetchMock.mock.calls[1][0])).toContain('id=33567185,36578889&')
  })

  it('flags a retracted article', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ esearchresult: { idlist: ['12345678'] } }))
      .mockResolvedValueOnce(Response.json({ result: { 12345678: { title: 'Withdrawn', pubtype: ['Journal Article', 'Retracted Publication'] } } })))
    const body = JSON.parse((await executeAgentTool('search_pubmed', { query: 'provenance retraction fixture' })).content)
    expect(body.articles[0]).toMatchObject({ retracted: true, publicationLabel: 'Retracted publication', evidenceRole: 'unknown' })
  })

  it('marks trials as registry records with registered dates and a validated NCT link', async () => {
    const study = (nctId: unknown, extra: Record<string, unknown> = {}) => ({
      hasResults: false,
      ...extra,
      protocolSection: {
        identificationModule: { nctId, briefTitle: 'Fixture trial' },
        statusModule: {
          overallStatus: 'COMPLETED',
          startDateStruct: { date: '2019-06', type: 'ACTUAL' },
          primaryCompletionDateStruct: { date: '2021-02-01' },
          lastUpdatePostDateStruct: { date: '2023-05-10' },
        },
        designModule: { studyType: 'INTERVENTIONAL', phases: ['PHASE3'] },
        conditionsModule: { conditions: ['A', 'B', 'C', 'D', 'E', 'F', 7] },
      },
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({
      studies: [study('NCT03548935', { hasResults: true }), study('nct-bad')],
    })))

    const r = await executeAgentTool('search_clinical_trials', { query: 'provenance trial fixture' })
    const body = JSON.parse(r.content)
    expect(body).toMatchObject({ source: 'ClinicalTrials.gov', recordType: 'registry record' })
    expect(body.note).toMatch(/not peer-reviewed findings/)
    expect(body.studies[0]).toMatchObject({
      nctId: 'NCT03548935',
      studyType: 'INTERVENTIONAL',
      startDate: '2019-06',
      primaryCompletionDate: '2021-02-01',
      lastUpdated: '2023-05-10',
      hasResults: true,
      conditions: ['A', 'B', 'C', 'D', 'E'],
      url: 'https://clinicaltrials.gov/study/NCT03548935',
    })
    expect(body.studies[1]).toMatchObject({ nctId: 'nct-bad', url: null, hasResults: false })
  })

  it('builds UniProt links only from well-formed accessions', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({
      results: [{ primaryAccession: 'P01308' }, { primaryAccession: 'not an accession' }, { primaryAccession: 'A0A023GPI8' }],
    })))
    const body = JSON.parse((await executeAgentTool('search_uniprot', { query: 'provenance uniprot fixture' })).content)
    expect(body.recordType).toBe('database record')
    expect(body.entries.map((e: { url: string | null }) => e.url)).toEqual([
      'https://www.uniprot.org/uniprotkb/P01308',
      null,
      'https://www.uniprot.org/uniprotkb/A0A023GPI8',
    ])
  })
})
