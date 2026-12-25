// Peptide Agent access — the client-side daily-allowance state machine.
//
// Pure: no React, no DOM, no fetch. /research holds this state in useReducer
// and dispatches events. Network calls live in pass-client.ts.
// Tests: pass-flow.test.ts.
//
// The server is the authority; the latest server report always wins.
//
//      unknown ─┬─▶ free        remaining > 0 searches today
//               └─▶ exhausted   none left (HTTP 402, or remaining = 0)
//
// `unknown` also covers "allowance switched off": nothing to show, and the
// server enforces whatever applies.

export interface Quota {
  limit: number
  remaining: number
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function parseQuota(v: unknown): Quota | null {
  if (!isRecord(v) || typeof v.limit !== 'number' || typeof v.remaining !== 'number') return null
  return { limit: v.limit, remaining: v.remaining }
}

/** The allowance summary used by the research UI. */
export interface AgentSummary {
  /** Daily allowance; null when the allowance is off or unreadable. */
  quota: Quota | null
}

export function parseAgentSummary(data: unknown): AgentSummary {
  if (!isRecord(data)) return { quota: null }
  return { quota: data.enabled ? parseQuota(data) : null }
}

/** The access-relevant part of a POST /api/chat response (any status). */
export interface ChatReplyMeta {
  /** HTTP 402: the daily allowance is spent and the question was not answered. */
  exhausted: boolean
  quota: Quota | null
  /** Optional honesty state rendered inside the existing counter line. */
  notice: string | null
}

export function parseChatReplyMeta(httpStatus: number, data: unknown): ChatReplyMeta {
  const d = isRecord(data) ? data : {}
  const notice = d.truncated === true
    ? 'input truncated to 2,000 chars'
    : d.fromCache === true
      ? 'from cache'
      : d.degraded === true && d.degradedReason !== 'quota'
        ? 'from reference — model unavailable'
        : d.reducedModel === true
          ? 'reduced model'
          : null
  return { exhausted: httpStatus === 402, quota: parseQuota(d.quota), notice }
}

export type AccessState =
  | { status: 'unknown' }
  | { status: 'free'; limit: number; remaining: number }
  | { status: 'exhausted'; limit: number }

const DEFAULT_FREE_LIMIT = 5

function accessFromQuota(q: Quota): AccessState {
  return q.remaining > 0
    ? { status: 'free', limit: q.limit, remaining: q.remaining }
    : { status: 'exhausted', limit: q.limit }
}

function knownLimit(access: AccessState): number {
  return access.status === 'free' || access.status === 'exhausted' ? access.limit : DEFAULT_FREE_LIMIT
}

export interface AgentAccessState {
  access: AccessState
  notice: string | null
}

export const initialAgentAccess: AgentAccessState = { access: { status: 'unknown' }, notice: null }

export type AgentAccessEvent =
  | { type: 'summary_loaded'; summary: AgentSummary }
  | { type: 'reply_received'; reply: ChatReplyMeta }

export function agentAccessReducer(state: AgentAccessState, event: AgentAccessEvent): AgentAccessState {
  switch (event.type) {
    case 'summary_loaded':
      return event.summary.quota ? { ...state, access: accessFromQuota(event.summary.quota) } : state
    case 'reply_received': {
      const { exhausted, quota, notice } = event.reply
      if (exhausted) return { access: { status: 'exhausted', limit: quota?.limit ?? knownLimit(state.access) }, notice }
      return { access: quota ? accessFromQuota(quota) : state.access, notice }
    }
  }
}

/** A question may be sent unless the allowance is known to be spent. */
export function canAsk(state: AgentAccessState): boolean {
  return state.access.status !== 'exhausted'
}
