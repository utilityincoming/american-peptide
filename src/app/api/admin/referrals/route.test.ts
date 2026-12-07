import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'
import { POST } from './import/route'

afterEach(() => vi.unstubAllEnvs())

const ADMIN = 'a'.repeat(40)
const CRON = 'c'.repeat(40)
const get = (auth?: string) =>
  GET(new NextRequest('https://americanpeptide.com/api/admin/referrals', { headers: auth ? { authorization: auth } : {} }))
const post = (auth?: string) =>
  POST(
    new NextRequest('https://americanpeptide.com/api/admin/referrals/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) },
      body: JSON.stringify({ conversions: [] }),
    }),
  )

// Both referral admin routes go through src/lib/admin-auth.ts (docs/admin-api.md).
describe('referral admin routes — auth contract', () => {
  it('serve the admin secret, uncached', async () => {
    vi.stubEnv('ADMIN_SECRET', ADMIN)
    const res = await get(`Bearer ${ADMIN}`)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it.each([
    ['GET', get],
    ['POST import', post],
  ])('%s refuses CRON_SECRET and a missing token', async (_, call) => {
    vi.stubEnv('ADMIN_SECRET', ADMIN)
    vi.stubEnv('CRON_SECRET', CRON)
    for (const auth of [`Bearer ${CRON}`, undefined, `Bearer ${ADMIN.slice(1)}`]) {
      const res = await call(auth)
      expect(res.status).toBe(401)
      expect(await res.json()).toEqual({ error: 'Unauthorized', code: 'unauthorized' })
    }
  })

  it.each([
    ['GET', get],
    ['POST import', post],
  ])('%s refuses in production with only CRON_SECRET configured', async (_, call) => {
    vi.stubEnv('ADMIN_SECRET', '')
    vi.stubEnv('CRON_SECRET', CRON)
    vi.stubEnv('NODE_ENV', 'production')
    const res = await call(`Bearer ${CRON}`)
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ code: 'unavailable' })
  })
})
