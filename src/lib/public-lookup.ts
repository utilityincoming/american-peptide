import { createHash } from 'node:crypto'
import { cachedLookup } from './kv'

class UpstreamStatus extends Error {
  constructor(readonly status: number) {
    super(`Upstream returned ${status}`)
  }
}

export async function publicLookup<Input, Output>(
  url: URL,
  ttlSeconds: number,
  transform: (input: Input) => Output,
  empty?: Output,
): Promise<Response> {
  const key = createHash('sha256').update(`public:${url.href}`).digest('hex')
  try {
    const output = await cachedLookup(key, ttlSeconds, async () => {
      const upstream = await fetch(url, {
        headers: { accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      })
      if (!upstream.ok) {
        void upstream.body?.cancel().catch(() => {})
        if (upstream.status === 404 && empty !== undefined) return null
        throw new UpstreamStatus(upstream.status)
      }
      return transform(await upstream.json() as Input)
    })
    return output === null && empty !== undefined
      ? Response.json(empty, { status: 404 })
      : Response.json(output)
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return Response.json({ error: 'Upstream lookup timed out' }, { status: 504 })
    }
    const status = error instanceof UpstreamStatus ? error.status : 502
    return Response.json({ error: 'Upstream lookup failed' }, { status })
  }
}
