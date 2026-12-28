// Small exact-question response cache. Only successful, single-turn,
// non-personalized model answers are cached; quota, cache flags, and request-
// specific degradation metadata are never stored.
import crypto from 'node:crypto'
import { citationCacheSafe } from './evidence-state'
import { kv } from './kv'

const TTL_SECONDS = 60 * 60 * 24

function key(question: string): string {
  const normalized = question.trim().toLowerCase().replace(/\s+/g, ' ')
  return `agent:answer:v2:${crypto.createHash('sha256').update(normalized).digest('hex')}`
}

export async function readAnswerCache(question: string): Promise<Record<string, unknown> | null> {
  if (process.env.AGENT_ANSWER_CACHE === 'off') return null
  try {
    const raw = await kv.get(key(question))
    if (!raw) return null
    const body: unknown = JSON.parse(raw)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null
    const record = body as Record<string, unknown>
    const savedAt = record.cachedAt
    delete record.cachedAt
    if (typeof savedAt !== 'number' || !await citationCacheSafe(record, savedAt)) return null
    return typeof record.content === 'string' && typeof record.provider === 'string' && Array.isArray(record.sources)
      ? record
      : null
  } catch {
    return null
  }
}

export async function writeAnswerCache(question: string, body: Record<string, unknown>): Promise<void> {
  if (process.env.AGENT_ANSWER_CACHE === 'off') return
  try {
    const cacheable: Record<string, unknown> = { ...body, cachedAt: Date.now() }
    if (!await citationCacheSafe(body, Number(cacheable.cachedAt))) return
    for (const field of ['quota', 'fromCache', 'reducedModel', 'truncated', 'degraded', 'degradedReason']) {
      delete cacheable[field]
    }
    await kv.set(key(question), JSON.stringify(cacheable), TTL_SECONDS)
  } catch {
    // Cache writes are best-effort and never affect the response.
  }
}
