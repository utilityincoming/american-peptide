import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicLookup } from './public-lookup'

afterEach(() => vi.unstubAllGlobals())

describe('public upstream lookups', () => {
  it('caches transformed results and forwards a deadline', async () => {
    const upstream = vi.fn<(url: URL, init?: RequestInit) => Promise<Response>>(async () => Response.json({ result: 42 }))
    vi.stubGlobal('fetch', upstream)
    const url = new URL('https://example.test/ok')
    const read = () => publicLookup(url, 60, (data: { result: number }) => ({ value: data.result }))
    expect(await (await read()).json()).toEqual({ value: 42 })
    expect(await (await read()).json()).toEqual({ value: 42 })
    expect(upstream).toHaveBeenCalledTimes(1)
    expect(upstream.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal)
  })

  it('returns a gateway timeout and retries on the next request', async () => {
    const upstream = vi.fn()
      .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
      .mockResolvedValueOnce(Response.json({ recovered: true }))
    vi.stubGlobal('fetch', upstream)
    const url = new URL('https://example.test/retry')
    const read = () => publicLookup(url, 60, (data) => data)
    expect((await read()).status).toBe(504)
    expect(await (await read()).json()).toEqual({ recovered: true })
  })
})
