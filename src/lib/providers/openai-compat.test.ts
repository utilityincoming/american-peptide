import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { runOpenAiCompatAgent } from './openai-compat'
import { RunBudget, TOOL_BUDGET_SPENT } from '@/lib/agent-budget'

// A model response that asks for one grounding tool call.
const toolCallResponse = (name: string) =>
  new Response(
    JSON.stringify({
      choices: [
        {
          finish_reason: 'tool_calls',
          message: {
            content: '',
            tool_calls: [{ id: 'call_1', type: 'function', function: { name, arguments: '{}' } }],
          },
        },
      ],
      usage: { prompt_tokens: 50, completion_tokens: 5 },
    }),
    { status: 200 },
  )

const finalResponse = (content: string) =>
  new Response(
    JSON.stringify({
      choices: [{ finish_reason: 'stop', message: { content } }],
      usage: { prompt_tokens: 60, completion_tokens: 20 },
    }),
    { status: 200 },
  )

const PROVIDER_URL = 'https://example.test/v1/chat/completions'
const provider = {
  routes: [
    {
      via: 'direct' as const,
      url: PROVIDER_URL,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer k' },
      model: (id: string) => id,
    },
  ],
  model: 'm',
  tools: true,
}
const msgs = [{ role: 'user' as const, content: 'Does NCT12345678 exist?' }]

// Route model-provider calls to a scripted queue of model responses; any other
// fetch (a real grounding tool reaching out to PubMed/etc.) gets a benign stub so
// it never consumes a scripted model response.
function wireFetch(fetchMock: ReturnType<typeof vi.fn>, modelResponses: Response[]) {
  let i = 0
  fetchMock.mockImplementation(async (url: unknown) => {
    if (String(url).startsWith('https://example.test')) {
      return modelResponses[i++] ?? finalResponse('(exhausted)')
    }
    return new Response(JSON.stringify({ result: 'stub tool output' }), { status: 200 })
  })
}

describe('runOpenAiCompatAgent onTool progress', () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('returns citation data alongside the tool text to both compatible providers', async () => {
    const tool = toolCallResponse('search_clinical_trials')
    const call = await tool.json()
    call.choices[0].message.tool_calls[0].function.arguments = JSON.stringify({ query: 'source sidebar fixture' })
    fetchMock.mockResolvedValueOnce(Response.json(call))
      .mockResolvedValueOnce(Response.json({ studies: [{ protocolSection: {
        identificationModule: { nctId: 'NCT02345678', briefTitle: 'Study design' },
        descriptionModule: { briefSummary: 'The study will monitor participants.' },
      } }] }))
      .mockResolvedValueOnce(finalResponse('See NCT02345678.'))
    const result = await runOpenAiCompatAgent(provider, 'sys', msgs)
    expect(result.records).toMatchObject([{
      key: 'NCT:NCT02345678', source: { passage: 'The study will monitor participants.', models: ['Human'] },
    }])
    expect(result.toolText).toContain('The study will monitor participants.')
  })

  it('invokes onTool with each tool name before resolving the answer', async () => {
    wireFetch(fetchMock, [toolCallResponse('search_clinical_trials'), finalResponse('NCT12345678 is a real trial.')])
    const seen: string[] = []

    const r = await runOpenAiCompatAgent(provider, 'sys', msgs, { onTool: (n) => seen.push(n) })

    expect(r.ok).toBe(true)
    expect(r.text).toBe('NCT12345678 is a real trial.')
    expect(seen).toEqual(['search_clinical_trials'])
  })

  it('does not fire onTool when grounding tools are disabled', async () => {
    wireFetch(fetchMock, [finalResponse('Direct answer.')])
    const seen: string[] = []

    const r = await runOpenAiCompatAgent(provider, 'sys', msgs, { disableTools: true, onTool: (n) => seen.push(n) })

    expect(r.text).toBe('Direct answer.')
    expect(seen).toEqual([])
  })

  it('a throwing onTool never breaks the loop', async () => {
    wireFetch(fetchMock, [toolCallResponse('search_pubmed'), finalResponse('Answer despite a bad callback.')])

    const r = await runOpenAiCompatAgent(provider, 'sys', msgs, {
      onTool: () => {
        throw new Error('boom')
      },
    })

    expect(r.ok).toBe(true)
    expect(r.text).toBe('Answer despite a bad callback.')
  })
})

describe('runOpenAiCompatAgent request budget', () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('aborts a hung model call at the per-call limit without spending the request budget', async () => {
    vi.stubEnv('AGENT_MODEL_TIMEOUT_MS', '20')
    fetchMock.mockImplementation((_url: unknown, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal!.addEventListener('abort', () => reject(init.signal!.reason))
    }))
    const r = await runOpenAiCompatAgent(provider, 'sys', msgs, { budget: new RunBudget() })
    vi.unstubAllEnvs()
    // No budget reason: the ladder may still try the next provider.
    expect(r).toMatchObject({ ok: false, status: 0, budget: undefined })
  })

  const modelBodies = () =>
    fetchMock.mock.calls
      .filter(([url]) => String(url).startsWith('https://example.test'))
      .map(([, init]) => JSON.parse(String((init as RequestInit).body)))

  it('refuses tool calls past the cap and lets the model answer from what it has', async () => {
    wireFetch(fetchMock, [toolCallResponse('search_pubmed'), toolCallResponse('search_pubmed'), finalResponse('Answer.')])
    const budget = new RunBudget({ deadlineMs: 10_000, maxTokens: 100_000, maxToolCalls: 1 })
    const r = await runOpenAiCompatAgent(provider, 'sys', msgs, { budget })
    expect(r.text).toBe('Answer.')
    const toolTurns = modelBodies().at(-1).messages.filter((m: { role: string }) => m.role === 'tool')
    expect(toolTurns[0].content).toMatch(/^<untrusted_data source="PubMed"/)
    expect(toolTurns[1].content).toBe(TOOL_BUDGET_SPENT)
  })

  it('stops before the next model call once the token budget is spent', async () => {
    wireFetch(fetchMock, [toolCallResponse('search_pubmed'), finalResponse('never reached')])
    const budget = new RunBudget({ deadlineMs: 10_000, maxTokens: 40, maxToolCalls: 5 })
    const r = await runOpenAiCompatAgent(provider, 'sys', msgs, { budget })
    expect(r).toMatchObject({ ok: false, budget: 'tokens' })
    expect(modelBodies()).toHaveLength(1)
  })

  it('reports the deadline when it aborts a hung model call', async () => {
    fetchMock.mockImplementation((_url: unknown, init: RequestInit) =>
      new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
    )
    const budget = new RunBudget({ deadlineMs: 20, maxTokens: 100_000, maxToolCalls: 5 })
    const r = await runOpenAiCompatAgent(provider, 'sys', msgs, { budget })
    expect(r).toMatchObject({ ok: false, status: 0, budget: 'deadline' })
  })
})
