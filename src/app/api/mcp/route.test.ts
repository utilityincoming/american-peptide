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
