// End-to-end over JSON-RPC: requests go through the real mcp-handler transport
// and tool registrations, so schema, annotation and output regressions surface
// here rather than in a client. Access control is stubbed; it has its own tests.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/api-auth', () => ({
  enforceApiAccess: vi.fn(async () => ({ ok: true, tier: 'anonymous', headers: {} })),
}))

import { enforceApiAccess } from '@/lib/api-auth'
import { POST } from './route'
import { MCP_SERVER, MCP_TOOLS } from '@/lib/mcp-manifest'
import { CATALOG_PAGE_DEFAULT } from '@/lib/catalog-v2'
import { citesStudy, expectedStudies } from '@/lib/featured-studies.fixture'
import { PEPTIDES } from '@/lib/peptides'

type ToolResult = { content: { type: string; text: string }[]; isError?: boolean }

let id = 0
async function rpc(method: string, params: Record<string, unknown> = {}) {
  const response = await POST(new Request('https://americanpeptide.com/api/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
  }))
  const body = await response.text()
  const data = body.split('\n').find((line) => line.startsWith('data: '))?.slice(6)
  return { status: response.status, message: JSON.parse(data ?? body) }
}

async function call(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const { status, message } = await rpc('tools/call', { name, arguments: args })
  expect(status).toBe(200)
  expect(message.error).toBeUndefined()
  return message.result
}

const json = (r: ToolResult) => JSON.parse(r.content[0].text)

beforeEach(() => vi.mocked(enforceApiAccess).mockClear())
afterEach(() => vi.unstubAllGlobals())

describe('MCP server over JSON-RPC', () => {
  it('lists every advertised tool with a title, schema and read-only annotations', async () => {
    const { message } = await rpc('tools/list')
    const tools = message.result.tools as {
      name: string
      title?: string
      inputSchema: { type: string; properties?: Record<string, unknown> }
      annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; openWorldHint?: boolean }
    }[]
    expect(tools.map((t) => t.name).sort()).toEqual(MCP_TOOLS.map((t) => t.name).sort())
    for (const tool of tools) {
      expect(tool.title, tool.name).toBeTruthy()
      expect(tool.inputSchema.type).toBe('object')
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false })
    }
    const external = tools.filter((t) => t.annotations?.openWorldHint).map((t) => t.name).sort()
    expect(external).toEqual(['search_clinical_trials', 'search_pubchem', 'search_pubmed', 'search_uniprot'])
    expect(enforceApiAccess).toHaveBeenCalledWith(expect.any(Request), 'mcp')
  })

  it('reports the manifest identity at initialize', async () => {
    const { message } = await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'vitest', version: '0' },
    })
    expect(message.result.serverInfo).toMatchObject({ name: MCP_SERVER.name, version: MCP_SERVER.version })
    expect(message.result.instructions).toMatch(/CC BY 4\.0/)
  })

  it('pages search_peptides with a bounded default and a stable order', async () => {
    const first = json(await call('search_peptides', {}))
    expect(first).toMatchObject({ license: 'CC BY 4.0', attribution: 'AmericanPeptide.com', offset: 0, total: PEPTIDES.length })
    expect(first.count).toBe(CATALOG_PAGE_DEFAULT)
    expect(first.peptides).toHaveLength(CATALOG_PAGE_DEFAULT)
    expect(first.nextOffset).toBe(CATALOG_PAGE_DEFAULT)

    const second = json(await call('search_peptides', { offset: first.nextOffset, limit: 10 }))
    expect(second.peptides).toHaveLength(10)
    const slugs = [...first.peptides, ...second.peptides].map((p: { slug: string }) => p.slug)
    expect(slugs).toEqual([...slugs].sort())
    expect(new Set(slugs).size).toBe(slugs.length)

    const last = json(await call('search_peptides', { offset: PEPTIDES.length - 1 }))
    expect(last.peptides).toHaveLength(1)
    expect(last.nextOffset).toBeNull()
  })

  it('links every result to its canonical profile', async () => {
    const r = json(await call('search_peptides', { query: 'bpc 157' }))
    const bpc = r.peptides.find((p: { slug: string }) => p.slug === 'bpc-157')
    expect(bpc.url).toBe('https://americanpeptide.com/catalog/bpc-157')
  })

  it('suggests close names when a search matches nothing', async () => {
    const r = json(await call('search_peptides', { query: 'smaglutide' }))
    expect(r.total).toBe(0)
    expect(r.suggestions[0]).toEqual({
      slug: 'semaglutide',
      name: expect.any(String),
      url: 'https://americanpeptide.com/catalog/semaglutide',
    })
  })

  it('rejects an oversized page request through the input schema', async () => {
    const { message } = await rpc('tools/call', { name: 'search_peptides', arguments: { limit: 1000 } })
    const failed = message.error ?? (message.result?.isError ? message.result : null)
    expect(failed).toBeTruthy()
  })

  it('answers an unknown slug with suggestions, not the whole catalog', async () => {
    const r = await call('get_peptide', { slug: 'semaglutid' })
    expect(r.isError).toBe(true)
    expect(r.content[0].text).toMatch(/Closest catalog slugs: semaglutide/)
    expect(r.content[0].text.length).toBeLessThan(400)
  })

  it('returns the markdown reference for a known slug', async () => {
    const r = await call('get_peptide', { slug: 'BPC-157' })
    expect(r.isError).toBeFalsy()
    expect(r.content[0].text).toMatch(/BPC-157/)
  })

  it('exposes UniProt lookups with validated accession links', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({
      results: [{ primaryAccession: 'P05019', proteinDescription: { recommendedName: { fullName: { value: 'Insulin-like growth factor I' } } } }],
    })))
    const r = json(await call('search_uniprot', { query: 'mcp uniprot fixture' }))
    expect(r.entries[0]).toMatchObject({ accession: 'P05019', url: 'https://www.uniprot.org/uniprotkb/P05019' })
  })

  it('passes PubMed publication types through to clients', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ esearchresult: { idlist: ['37640171'] } }))
      .mockResolvedValueOnce(Response.json({ result: { 37640171: { title: 'Review fixture', pubtype: ['Journal Article', 'Review'] } } })))
    const r = json(await call('search_pubmed', { query: 'mcp pubmed fixture' }))
    expect(r.articles[0]).toMatchObject({ publicationLabel: 'Review', evidenceRole: 'secondary' })
  })

  it('turns an upstream failure into a tool error, not a transport error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 400 })))
    const r = await call('search_clinical_trials', { query: 'mcp failing fixture' })
    expect(r.isError).toBe(true)
    expect(r.content[0].text).toMatch(/HTTP 400/)
  })

  it('keeps calculator output parseable and refusals marked as errors', async () => {
    const ok = await call('cost_per_dose', { vial_mg: 5, dose_mcg: 250, vial_cost: 50 })
    expect(ok.isError).toBeFalsy()
    expect(() => JSON.parse(ok.content[0].text)).not.toThrow()

    const blend = await call('screen_blend', {
      peptides: PEPTIDES.slice(0, 10).map((p) => ({ slug: p.slug, mass_mg: 5, dose_mcg: 250 })),
      water_ml: 3,
    })
    // Ten components overflow the agent's 6,000-character context cap; MCP
    // clients must still receive the whole, parseable screen.
    expect(blend.isError).toBeFalsy()
    expect(blend.content[0].text.length).toBeGreaterThan(6000)
    expect(JSON.parse(blend.content[0].text).source).toBeTruthy()

    // Out-of-range inputs come back as JSON with an error code; MCP marks them as errors.
    const refused = await call('cost_per_dose', { vial_mg: -1, dose_mcg: 0 })
    expect(refused.isError).toBe(true)
    expect(JSON.parse(refused.content[0].text).code).toBe('invalid_input')
  })
})

type StructuredResult = ToolResult & { structuredContent?: Record<string, unknown> }

// The SDK turns a result that fails its output schema into a tool error with
// this text. No real input may ever produce it.
function expectValid(r: StructuredResult, label: string) {
  expect(r.content[0].text, label).not.toMatch(/Output validation error/)
  if (!r.isError) expect(r.structuredContent, label).toBeTypeOf('object')
}

describe('MCP structured output', () => {
  const MARKDOWN_ONLY = ['compare_peptides', 'get_research_area']

  it('advertises an object output schema for every data tool', async () => {
    const { message } = await rpc('tools/list')
    for (const tool of message.result.tools as { name: string; outputSchema?: { type: string } }[]) {
      if (MARKDOWN_ONLY.includes(tool.name)) expect(tool.outputSchema, tool.name).toBeUndefined()
      else expect(tool.outputSchema?.type, tool.name).toBe('object')
    }
  })

  it('sends the same data as structured content and as JSON text', async () => {
    const results: [string, StructuredResult][] = [
      ['search', await call('search_peptides', { query: 'glp', limit: 3 })],
      ['cost', await call('cost_per_dose', { vial_mg: 5, dose_mcg: 250 })],
      ['reconstitution', await call('reconstitute_vial', { vial_mg: 5, dose_mcg: 250, water_ml: 2 })],
      ['half-life', await call('peptide_half_life', { name: 'semaglutide', interval_hours: 168 })],
      ['coa', await call('analyze_coa', { text: 'Peptide: BPC-157\nPurity (HPLC): 99.1%\nLot 123' })],
    ]
    for (const [label, r] of results) {
      expectValid(r, label)
      expect(r.isError, label).toBeFalsy()
      expect(r.structuredContent, label).toEqual(JSON.parse(r.content[0].text))
    }
  })

  it('pairs the markdown reference with machine-readable identifiers', async () => {
    const r: StructuredResult = await call('get_peptide', { slug: 'semaglutide' })
    expectValid(r, 'get_peptide')
    expect(r.content[0].text).toMatch(/^#/m)
    expect(r.structuredContent).toMatchObject({
      license: 'CC BY 4.0',
      slug: 'semaglutide',
      pubchemCid: expect.any(Number),
      links: {
        profile: 'https://americanpeptide.com/catalog/semaglutide',
        markdown: 'https://americanpeptide.com/catalog/semaglutide.md',
        pubchem: expect.stringMatching(/^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\/compound\/\d+$/),
      },
    })
  })

  it('answers a lookup with no match as an empty structured result', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ esearchresult: { idlist: [] } }))
      .mockResolvedValueOnce(Response.json({ studies: [] }))
      .mockResolvedValueOnce(Response.json({ results: [] })))
    const pubmed: StructuredResult = await call('search_pubmed', { query: 'structured empty pubmed fixture' })
    const trials: StructuredResult = await call('search_clinical_trials', { query: 'structured empty trials fixture' })
    const uniprot: StructuredResult = await call('search_uniprot', { query: 'structured empty uniprot fixture' })
    for (const r of [pubmed, trials, uniprot]) expectValid(r, 'empty lookup')
    expect(pubmed.structuredContent).toMatchObject({ source: 'PubMed', count: 0, articles: [], message: expect.stringMatching(/No PubMed results/) })
    expect(trials.structuredContent).toMatchObject({ source: 'ClinicalTrials.gov', count: 0, studies: [] })
    expect(uniprot.structuredContent).toMatchObject({ source: 'UniProt', count: 0, entries: [] })
  })

  it('validates lookups whose upstream fields are missing or oddly typed', async () => {
    // Lookups are cached by URL and test files share a worker, so this PMID must
    // not be mocked in any other file (agent-lookups.test.ts uses 12345678).
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ esearchresult: { idlist: ['87654321'] } }))
      .mockResolvedValueOnce(Response.json({ result: { 87654321: { title: 42, authors: [{}, { name: 'A B' }] } } }))
      .mockResolvedValueOnce(Response.json({ studies: [{ protocolSection: { designModule: { phases: 'PHASE1' } } }] }))
      .mockResolvedValueOnce(Response.json({ results: [{ sequence: { length: '9' }, genes: 'x' }] }))
      .mockResolvedValueOnce(Response.json({ IdentifierList: { CID: [5311] } }))
      .mockResolvedValueOnce(Response.json({ PropertyTable: { Properties: [{ MolecularWeight: 1419.5 }] } })))
    const pubmed: StructuredResult = await call('search_pubmed', { query: 'structured odd pubmed fixture' })
    const trials: StructuredResult = await call('search_clinical_trials', { query: 'structured odd trials fixture' })
    const uniprot: StructuredResult = await call('search_uniprot', { query: 'structured odd uniprot fixture' })
    const pubchem: StructuredResult = await call('search_pubchem', { name: 'structured odd pubchem fixture' })
    for (const r of [pubmed, trials, uniprot, pubchem]) {
      expectValid(r, 'odd lookup')
      expect(r.isError).toBeFalsy()
    }
    expect((pubmed.structuredContent!.articles as { title: unknown; authors: unknown }[])[0]).toMatchObject({ title: null, authors: ['A B'] })
    expect((trials.structuredContent!.studies as { phases: unknown }[])[0].phases).toEqual([])
    expect(pubchem.structuredContent).toMatchObject({ cid: 5311, molecularWeight: '1419.5' })
  })

  it('validates every catalog record through get_peptide, half-life, reconstitution and blends', async () => {
    let structuredCalls = 0
    for (const [i, p] of PEPTIDES.entries()) {
      const partner = PEPTIDES[(i + 1) % PEPTIDES.length]
      const results: [string, StructuredResult][] = [
        ['get_peptide', await call('get_peptide', { slug: p.slug })],
        ['peptide_half_life', await call('peptide_half_life', { name: p.slug, interval_hours: 24, elapsed_hours: 12 })],
        ['reconstitute_vial', await call('reconstitute_vial', { vial_mg: 5, dose_mcg: 250, water_ml: 2, peptide: p.slug })],
        ['screen_blend', await call('screen_blend', {
          peptides: [{ slug: p.slug, mass_mg: 5, dose_mcg: 250 }, { slug: partner.slug, mass_mg: 10, dose_mcg: 500 }],
          water_ml: 2,
        })],
      ]
      const expected = expectedStudies.get(p.slug)
      if (expected) {
        const reference = results[0][1]
        expect(reference.isError, p.slug).toBeFalsy()
        expect(reference.structuredContent).toMatchObject({
          slug: p.slug,
          links: { markdown: `https://americanpeptide.com/catalog/${p.slug}.md` },
        })
        expect(citesStudy(reference.content[0].text, expected), p.slug + ' PMID ' + expected).toBe(true)
      }
      for (const [tool, r] of results) {
        expectValid(r, `${tool} ${p.slug}`)
        if (!r.isError) structuredCalls++
      }
    }
    // get_peptide, reconstitution and blends answer for every record.
    expect(structuredCalls).toBeGreaterThanOrEqual(PEPTIDES.length * 3)
  })

  it('validates search pages for every category and research area', async () => {
    const { message } = await rpc('tools/list')
    const search = (message.result.tools as { name: string; inputSchema: { properties: Record<string, { enum?: string[] }> } }[])
      .find((t) => t.name === 'search_peptides')!
    for (const category of search.inputSchema.properties.category.enum!) {
      expectValid(await call('search_peptides', { category, limit: 100 }), category)
    }
    for (const area of search.inputSchema.properties.research_area.enum!) {
      expectValid(await call('search_peptides', { research_area: area, limit: 100 }), area)
    }
  })
})
