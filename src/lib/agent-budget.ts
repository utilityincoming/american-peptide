// Per-request hard caps for the research agent (/api/chat).
//
// One RunBudget is created per request and shared by every provider rung
// (Venice → Grok → Anthropic) and every round of their tool loops, so the caps
// bound the whole request, not each provider separately:
//
//   deadline   — wall-clock budget for all model and tool work. `signal` aborts
//                in-flight upstream calls when it passes.
//   tokens     — input + output tokens billed across every model call.
//   toolCalls  — grounding-tool executions across every round and provider.
//
// A loop asks `exceeded()` before starting a model call; once any cap is spent
// it stops and reports the reason, and the route serves the reference floor
// instead of an error. A tool call over the cap is not executed: the model gets
// a short "budget spent, answer from what you have" result in its place.

function envInt(name: string, fallback: number): number {
  const raw = process.env[name]?.trim()
  const n = Number(raw)
  return raw && Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback
}

export interface BudgetLimits {
  deadlineMs: number
  maxTokens: number
  maxToolCalls: number
}

/**
 * Defaults sit above a normal heavy answer and below the function's own limit:
 * ~10k tokens of system prompt per call × 5 tool rounds plus tool output is
 * ~70k tokens for one provider, so 150k leaves room for one failover. The route
 * sets maxDuration 120 s; the deadline leaves time to serve the floor.
 */
export function budgetLimits(): BudgetLimits {
  return {
    deadlineMs: envInt('AGENT_DEADLINE_MS', 90_000),
    maxTokens: envInt('AGENT_TOKEN_BUDGET', 150_000),
    maxToolCalls: envInt('AGENT_MAX_TOOL_CALLS', 12),
  }
}

/**
 * How long one model call may take before the ladder moves on. Calls are not
 * streamed, so this must cover the whole reply (thinking included), not the
 * first byte. RunBudget's deadline still bounds the request as a whole.
 */
export function modelTimeoutMs(): number {
  return envInt('AGENT_MODEL_TIMEOUT_MS', 30_000)
}

export type BudgetReason = 'deadline' | 'tokens' | 'tool_calls'

export const TOOL_BUDGET_SPENT =
  'Tool budget for this answer is spent. Do not call more tools; answer from the results you already have.'

export class RunBudget {
  readonly limits: BudgetLimits
  readonly signal: AbortSignal
  private readonly deadlineAt: number
  private tokens = 0
  private toolCalls = 0
  private toolCapHit = false

  constructor(limits: BudgetLimits = budgetLimits(), now = Date.now()) {
    this.limits = limits
    this.deadlineAt = now + limits.deadlineMs
    this.signal = AbortSignal.timeout(limits.deadlineMs)
  }

  /** Record tokens billed by one model call. */
  charge(input: number, output: number): void {
    this.tokens += Math.max(0, input) + Math.max(0, output)
  }

  /** Reserve one tool execution; false once the cap is reached. */
  takeToolCall(): boolean {
    if (this.toolCalls >= this.limits.maxToolCalls) {
      this.toolCapHit = true
      return false
    }
    this.toolCalls++
    return true
  }

  /** Milliseconds left before the deadline (never negative). */
  remainingMs(now = Date.now()): number {
    return Math.max(0, this.deadlineAt - now)
  }

  /**
   * The cap that stops further model calls, or null. A refused tool call does
   * not stop the loop by itself: the model still gets to answer from what it
   * has, and `tool_calls` is reported only if no answer followed.
   */
  exceeded(now = Date.now()): BudgetReason | null {
    if (this.remainingMs(now) === 0 || this.signal.aborted) return 'deadline'
    if (this.tokens >= this.limits.maxTokens) return 'tokens'
    return null
  }

  /** Why the run ended without an answer, if a cap was involved. */
  reason(now = Date.now()): BudgetReason | null {
    return this.exceeded(now) ?? (this.toolCapHit ? 'tool_calls' : null)
  }

  /** Abort signal for one upstream call: its own timeout, or the deadline, whichever is first. */
  callSignal(timeoutMs: number): AbortSignal {
    return AbortSignal.any([this.signal, AbortSignal.timeout(timeoutMs)])
  }

  snapshot() {
    return { tokens: this.tokens, toolCalls: this.toolCalls, remainingMs: this.remainingMs() }
  }
}
