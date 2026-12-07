import { describe, expect, it } from 'vitest'
import { readJsonCapped, JsonTooLarge } from './json-capped'

function streamed(text: string, chunk = 64): Response {
  const bytes = new TextEncoder().encode(text)
  let at = 0
  let pulls = 0
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulls++
      if (at >= bytes.length) return controller.close()
      controller.enqueue(bytes.slice(at, at + chunk))
      at += chunk
    },
  })
  const res = new Response(body)
  Object.defineProperty(res, 'pulls', { get: () => pulls })
  return res
}

describe('readJsonCapped', () => {
  it('parses a body under the cap', async () => {
    expect(await readJsonCapped(Response.json({ ok: true }), 100)).toEqual({ ok: true })
  })

  it('refuses a declared Content-Length over the cap before reading', async () => {
    const res = new Response('{}', { headers: { 'content-length': '5000' } })
    await expect(readJsonCapped(res, 100)).rejects.toBeInstanceOf(JsonTooLarge)
  })

  it('stops reading an undeclared body as soon as it passes the cap', async () => {
    const res = streamed(JSON.stringify({ pad: 'x'.repeat(10_000) }))
    await expect(readJsonCapped(res, 256)).rejects.toBeInstanceOf(JsonTooLarge)
    expect((res as unknown as { pulls: number }).pulls).toBeLessThan(10)
  })

  it('reports malformed JSON as a SyntaxError', async () => {
    await expect(readJsonCapped(new Response('{nope'), 100)).rejects.toBeInstanceOf(SyntaxError)
  })

  it('caps request bodies the same way', async () => {
    const req = new Request('https://x.test', { method: 'POST', body: JSON.stringify({ a: 'y'.repeat(500) }) })
    await expect(readJsonCapped(req, 100)).rejects.toBeInstanceOf(JsonTooLarge)
  })
})
