import { describe, expect, it } from 'vitest'
import { MODELS, shouldFailover, isUnusableStop } from './models'

describe('MODELS chain', () => {
  it('leads with Opus 5.6 and falls back across generations', () => {
    expect(MODELS[0]).toBe('claude-opus-5-6')
    expect(MODELS).toContain('claude-sonnet-5-6')
    expect(MODELS).toContain('claude-opus-4-8')
  })

  it('never repeats a model', () => {
    expect(new Set(MODELS).size).toBe(MODELS.length)
  })

  it('carries no date-suffixed ids', () => {
    for (const model of MODELS) expect(model).not.toMatch(/-\d{8}$/)
  })
})

describe('shouldFailover', () => {
  it('advances on "gone / busy / hiccup"', () => {
    for (const status of [0, 404, 408, 429, 500, 529]) expect(shouldFailover(status)).toBe(true)
  })

  it('stops on "this request is wrong"', () => {
    for (const status of [400, 401, 403]) expect(shouldFailover(status)).toBe(false)
  })
})

describe('isUnusableStop', () => {
  // Opus 5.6 / Sonnet 5.6 return HTTP 200 with this stop reason when output
  // never matched a schema; the body can still hold parseable partial JSON.
  it('rejects schema_enforcement_failed and max_tokens', () => {
    expect(isUnusableStop('schema_enforcement_failed')).toBe(true)
    expect(isUnusableStop('max_tokens')).toBe(true)
  })

  it('accepts a completed turn', () => {
    for (const stop of ['end_turn', 'tool_use', 'refusal', undefined, null]) {
      expect(isUnusableStop(stop)).toBe(false)
    }
  })
})
