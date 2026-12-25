import { describe, it, expect } from 'vitest'
import {
  agentAccessReducer,
  canAsk,
  initialAgentAccess,
  parseAgentSummary,
  parseChatReplyMeta,
} from './pass-flow'

describe('agent allowance payload parsing', () => {
  it('reads an enabled allowance summary', () => {
    expect(parseAgentSummary({ enabled: true, limit: 5, remaining: 3 })).toEqual({
      quota: { limit: 5, remaining: 3 },
    })
  })

  it('returns no quota for disabled or malformed summaries', () => {
    expect(parseAgentSummary({ enabled: false })).toEqual({ quota: null })
    expect(parseAgentSummary({ enabled: true, limit: '5', remaining: 3 })).toEqual({ quota: null })
    expect(parseAgentSummary(null)).toEqual({ quota: null })
  })

  it('reads exhaustion and quota from a chat reply', () => {
    expect(parseChatReplyMeta(402, { quota: { limit: 5, remaining: 0 } })).toEqual({
      exhausted: true,
      quota: { limit: 5, remaining: 0 },
    })
    expect(parseChatReplyMeta(200, { quota: { limit: 5, remaining: 4 } })).toEqual({
      exhausted: false,
      quota: { limit: 5, remaining: 4 },
    })
  })
})

describe('agent access reducer', () => {
  it('allows questions while access is unknown', () => {
    expect(canAsk(initialAgentAccess)).toBe(true)
  })

  it('loads a remaining allowance', () => {
    const state = agentAccessReducer(initialAgentAccess, {
      type: 'summary_loaded',
      summary: { quota: { limit: 5, remaining: 5 } },
    })
    expect(state.access).toEqual({ status: 'free', limit: 5, remaining: 5 })
    expect(canAsk(state)).toBe(true)
  })

  it('loads an exhausted allowance and disables questions', () => {
    const state = agentAccessReducer(initialAgentAccess, {
      type: 'summary_loaded',
      summary: { quota: { limit: 5, remaining: 0 } },
    })
    expect(state.access).toEqual({ status: 'exhausted', limit: 5 })
    expect(canAsk(state)).toBe(false)
  })

  it('uses the known limit when a 402 reply omits quota', () => {
    const free = agentAccessReducer(initialAgentAccess, {
      type: 'summary_loaded',
      summary: { quota: { limit: 7, remaining: 1 } },
    })
    const state = agentAccessReducer(free, {
      type: 'reply_received',
      reply: { exhausted: true, quota: null },
    })
    expect(state.access).toEqual({ status: 'exhausted', limit: 7 })
  })

  it('updates the remaining allowance after an answer', () => {
    const state = agentAccessReducer(initialAgentAccess, {
      type: 'reply_received',
      reply: { exhausted: false, quota: { limit: 5, remaining: 4 } },
    })
    expect(state.access).toEqual({ status: 'free', limit: 5, remaining: 4 })
  })
})
