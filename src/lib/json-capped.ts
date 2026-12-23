// Size-capped JSON body reading, for untrusted bodies of either direction: an
// upstream lookup response (agent-tools) or an incoming API request (/api/chat).
// A body is never buffered past its cap, so an oversized one costs at most
// `maxBytes` of memory and the time to read that much.

export class JsonTooLarge extends Error {
  constructor(readonly maxBytes: number, detail: string) {
    super(`Body too large (${detail}; limit ${maxBytes} bytes)`)
  }
}

/**
 * Parse a JSON body, reading no more than `maxBytes`. Refuses before reading on
 * a declared Content-Length over the cap, and otherwise stops (cancelling the
 * stream) as soon as the bytes received pass it. Throws JsonTooLarge for size
 * and SyntaxError for malformed JSON.
 */
export async function readJsonCapped(body: Request | Response, maxBytes: number): Promise<unknown> {
  return JSON.parse(await readTextCapped(body, maxBytes))
}

/** Same streaming byte limit for XML lookups. */
export async function readTextCapped(body: Request | Response, maxBytes: number): Promise<string> {
  const declared = Number(body.headers.get('content-length'))
  if (body.headers.has('content-length') && Number.isFinite(declared) && declared > maxBytes) {
    void body.body?.cancel().catch(() => {})
    throw new JsonTooLarge(maxBytes, `${declared} bytes declared`)
  }
  if (!body.body) return body.text()
  const reader = body.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      void reader.cancel().catch(() => {})
      throw new JsonTooLarge(maxBytes, `over ${maxBytes} bytes received`)
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}
