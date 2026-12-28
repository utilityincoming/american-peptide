// ── Anthropic model selection + failover ─────────────────────────────────────
//
// Every Anthropic call in this app goes through the same ordered failover chain:
// the first model that responds wins; on a *retryable* upstream failure (model
// unavailable, overload, rate limit, timeout, 5xx) the caller advances to the
// next model. This is what keeps the Peptide Agent up if a single model is
// temporarily unavailable — which is exactly how it went down when the account
// lost access to claude-fable-5.
//
// Chain is verified against the live API to accept the full param surface this
// app uses — adaptive thinking, output_config.effort, tools, and json_schema
// structured output — so any link can serve any route. Override the primary at
// runtime with AGENT_MODEL without touching the fallbacks.
//
// Opus 5.6 / Sonnet 5.6 notes that shape the callers (see AP model migration):
//   • Thinking is always on (`disabled` and `budget_tokens` are 400s) and it is
//     billed against max_tokens even though this app never displays it, so every
//     caller leaves headroom above the answer it actually wants.
//   • effort defaults to `medium` on both; callers set it explicitly.
//   • A request carrying a schema can end with stop_reason
//     'schema_enforcement_failed' on an HTTP 200 — callers must check the stop
//     reason before parsing (see isUnusableStop).
//   • A thinking block is readable only by the model that wrote it (and by the
//     account that produced it). Failing over mid-conversation silently drops
//     the earlier reasoning; the API accepts the request either way, so the
//     loop in /api/chat keeps replaying blocks unchanged.
// Claude Opus 5.6 requires 30-day data retention; it is not available to an
// organization under zero data retention. Set AGENT_MODEL=claude-opus-5-5 (same
// price) if this account ever moves to ZDR.

const PRIMARY = process.env.AGENT_MODEL?.trim() || 'claude-opus-5-6'

// Ordered: primary first, then fallbacks. De-duped so an AGENT_MODEL override
// that matches a fallback doesn't try the same model twice. Opus 4.8 stays as
// the last rung: a generation older than the two above, so an issue specific to
// the 5.6 family still leaves a model that serves this param surface.
export const MODELS: string[] = [
  ...new Set([PRIMARY, 'claude-opus-5-6', 'claude-sonnet-5-6', 'claude-opus-4-8']),
]

/**
 * Whether an upstream HTTP status warrants trying the next model in the chain.
 * Retry "the model is gone / busy / the server hiccuped" (404, 408, 409, 425,
 * 429, 529, 5xx) and transport-level failures (status 0 = network error or
 * client-side timeout, which the caller maps to 0). Do NOT retry "this exact
 * request is wrong" (400 invalid body, 401/403 auth) — the next model would
 * reject it identically.
 */
export function shouldFailover(status: number): boolean {
  return (
    status === 0 || // network error / client timeout (no HTTP response)
    status === 404 || // unknown / unavailable model
    status === 408 || // request timeout
    status === 409 || // conflict
    status === 425 || // too early
    status === 429 || // rate limited
    status === 529 || // overloaded
    status >= 500 // upstream server error
  )
}

/**
 * Stop reasons whose content must not be used: the model never satisfied the
 * schema ('schema_enforcement_failed', an HTTP 200 on Opus 5.6 / Sonnet 5.6) or
 * the answer was cut off at max_tokens. In both cases the body can hold partial
 * JSON that still parses, so callers check this before reading content.
 */
export function isUnusableStop(stopReason: unknown): boolean {
  return stopReason === 'schema_enforcement_failed' || stopReason === 'max_tokens'
}
