import { afterEach, describe, expect, it, vi } from 'vitest'
import { bearerMatches, requireAdmin } from './admin-auth'

afterEach(() => vi.unstubAllEnvs())

const call = (headers: Record<string, string> = {}, url = 'https://americanpeptide.com/api/admin/usage') =>
  requireAdmin(new Request(url, { headers }))

describe('admin auth contract', () => {
  it('accepts the Bearer secret', () => {
    vi.stubEnv('ADMIN_SECRET', 'a'.repeat(40))
    expect(call({ authorization: `Bearer ${'a'.repeat(40)}` })).toBeNull()
  })

  it('falls back to CRON_SECRET when ADMIN_SECRET is unset', () => {
    vi.stubEnv('ADMIN_SECRET', '')
    vi.stubEnv('CRON_SECRET', 'cron-secret-value')
    expect(call({ authorization: 'Bearer cron-secret-value' })).toBeNull()
  })

  it.each([
    ['no header', {}],
    ['the wrong secret', { authorization: 'Bearer nope' }],
    ['a prefix of the secret', { authorization: 'Bearer ' + 'a'.repeat(39) }],
    ['another scheme', { authorization: `Basic ${'a'.repeat(40)}` }],
    ['the bare secret', { authorization: 'a'.repeat(40) }],
    ['the secret in another header', { 'x-admin-secret': 'a'.repeat(40) }],
    ['the secret in a cookie', { cookie: `admin=${'a'.repeat(40)}` }],
  ])('refuses %s with 401 unauthorized, uncached', async (_, headers) => {
    vi.stubEnv('ADMIN_SECRET', 'a'.repeat(40))
    const res = call(headers)
    expect(res?.status).toBe(401)
    expect(res?.headers.get('cache-control')).toBe('no-store')
    expect(res?.headers.get('www-authenticate')).toMatch(/^Bearer/)
    expect(await res?.json()).toEqual({ error: 'Unauthorized', code: 'unauthorized' })
  })

  it('ignores a secret in the query string', () => {
    vi.stubEnv('ADMIN_SECRET', 'a'.repeat(40))
    expect(call({}, `https://americanpeptide.com/api/admin/usage?token=${'a'.repeat(40)}`)?.status).toBe(401)
  })

  it('refuses in production when no secret is configured', async () => {
    vi.stubEnv('ADMIN_SECRET', '')
    vi.stubEnv('CRON_SECRET', '')
    vi.stubEnv('NODE_ENV', 'production')
    const res = call()
    expect(res?.status).toBe(503)
    expect(await res?.json()).toMatchObject({ code: 'unavailable' })
  })

  it('is open only in local development when no secret is configured', () => {
    vi.stubEnv('ADMIN_SECRET', '')
    vi.stubEnv('CRON_SECRET', '')
    vi.stubEnv('NODE_ENV', 'development')
    expect(call()).toBeNull()
  })

  it('compares digests, so secrets of any length are handled', () => {
    expect(bearerMatches('Bearer x', 'a much longer secret')).toBe(false)
    expect(bearerMatches('Bearer a much longer secret', 'x')).toBe(false)
    expect(bearerMatches(null, 'x')).toBe(false)
  })
})
