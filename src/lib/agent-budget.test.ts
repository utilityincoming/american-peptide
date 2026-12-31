import { describe, expect, it, vi, afterEach } from 'vitest'
import { RunBudget, budgetLimits, modelTimeoutMs } from './agent-budget'

const limits = { deadlineMs: 1000, maxTokens: 100, maxToolCalls: 2 }

afterEach(() => vi.unstubAllEnvs())

describe('RunBudget', () => {
  it('reads limits from the environment, ignoring junk', () => {
    vi.stubEnv('AGENT_DEADLINE_MS', '5000')
    vi.stubEnv('AGENT_TOKEN_BUDGET', 'lots')
    vi.stubEnv('AGENT_MAX_TOOL_CALLS', '-3')
    expect(budgetLimits()).toEqual({ deadlineMs: 5000, maxTokens: 150_000, maxToolCalls: 12 })
  })

  it('gives one model call long enough to finish an answer, within the request deadline', () => {
    // Measured final-answer calls run 9–15 s; 8 s cut most of them off.
    expect(modelTimeoutMs()).toBe(30_000)
    expect(modelTimeoutMs()).toBeLessThan(budgetLimits().deadlineMs)
    vi.stubEnv('AGENT_MODEL_TIMEOUT_MS', '12000')
    expect(modelTimeoutMs()).toBe(12_000)
  })

  it('stops model calls once the token budget is spent', () => {
    const b = new RunBudget(limits, 0)
    b.charge(60, 30)
    expect(b.exceeded(10)).toBeNull()
    b.charge(5, 5)
    expect(b.exceeded(10)).toBe('tokens')
  })

  it('stops model calls at the deadline', () => {
    const b = new RunBudget(limits, 0)
    expect(b.exceeded(999)).toBeNull()
    expect(b.exceeded(1000)).toBe('deadline')
    expect(b.remainingMs(1500)).toBe(0)
  })

  it('refuses tool calls past the cap without stopping the answer', () => {
    const b = new RunBudget(limits, 0)
    expect(b.takeToolCall()).toBe(true)
    expect(b.takeToolCall()).toBe(true)
    expect(b.takeToolCall()).toBe(false)
    expect(b.exceeded(10)).toBeNull()
    expect(b.reason(10)).toBe('tool_calls')
  })

  it('aborts in-flight calls when the deadline passes', async () => {
    // AbortSignal.timeout runs on the real clock, so this waits ~40 ms.
    const b = new RunBudget({ ...limits, deadlineMs: 20 })
    const call = b.callSignal(10_000)
    expect(call.aborted).toBe(false)
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(call.aborted).toBe(true)
    expect(b.exceeded()).toBe('deadline')
  })
})
