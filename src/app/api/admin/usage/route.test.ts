import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

afterEach(() => vi.unstubAllEnvs())

const get = (headers: Record<string, string> = {}) =>
  GET(new NextRequest('https://americanpeptide.com/api/admin/usage?days=1', { headers }))

describe('GET /api/admin/usage', () => {
  it('enforces the admin contract before reading any data', async () => {
    vi.stubEnv('ADMIN_SECRET', 'usage-route-secret')
    const res = await get({ authorization: 'Bearer wrong' })
    expect(res.status).toBe(401)
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('serves the usage view, uncached, to the owner', async () => {
    vi.stubEnv('ADMIN_SECRET', 'usage-route-secret')
    const res = await get({ authorization: 'Bearer usage-route-secret' })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toMatchObject({ agent: { days: [expect.objectContaining({ date: expect.any(String) })] } })
  })
})
