import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { NONCE_PATHS, STATIC_CSP, STATIC_CSP_SOURCE, isNoncePath, newNonce, nonceCsp } from './csp'
import { THEME_INIT_SCRIPT, THEME_INIT_SCRIPT_HASH } from './theme-init-script'

const directive = (policy: string, name: string) =>
  policy.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `)) ?? ''

describe('CSP policies', () => {
  it('pins the hash of the layout pre-paint script to its exact text', () => {
    const actual = `'sha256-${createHash('sha256').update(THEME_INIT_SCRIPT).digest('base64')}'`
    expect(THEME_INIT_SCRIPT_HASH, 'update THEME_INIT_SCRIPT_HASH in src/lib/theme-init-script.ts').toBe(actual)
  })

  it('nonce policy: nonce + script hash, no unsafe-inline or unsafe-eval in script-src', () => {
    const nonce = newNonce()
    const script = directive(nonceCsp(nonce, [THEME_INIT_SCRIPT_HASH]), 'script-src')
    expect(script).toContain(`'nonce-${nonce}'`)
    expect(script).toContain(THEME_INIT_SCRIPT_HASH)
    expect(script).not.toContain("'unsafe-inline'")
    expect(script).not.toContain("'unsafe-eval'")
    // Cloudflare's edge-injected beacon has no nonce, so hosts stay allowlisted.
    expect(script).not.toContain("'strict-dynamic'")
    expect(script).toContain('https://static.cloudflareinsights.com')
  })

  it('both policies share every non-script directive', () => {
    const strip = (p: string) => p.split('; ').filter((d) => !d.startsWith('script-src')).join('; ')
    expect(strip(nonceCsp('x'))).toBe(strip(STATIC_CSP))
    for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'"]) expect(STATIC_CSP).toContain(d)
    expect(directive(STATIC_CSP, 'script-src')).not.toContain("'unsafe-eval'")
  })

  it('nonce paths are plain page paths, so the smoke scripts request every one', () => {
    // scripts/smoke-headers.mjs and smoke-csp.mjs keep only paths matching this.
    for (const p of NONCE_PATHS) expect(p).toMatch(/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/)
  })

  it('mints a fresh 128-bit nonce each call', () => {
    const a = newNonce()
    expect(Buffer.from(a, 'base64')).toHaveLength(16)
    expect(newNonce()).not.toBe(a)
  })

  it('allows the Turnstile host only when a public site key is configured', async () => {
    expect(STATIC_CSP).not.toContain('challenges.cloudflare.com')
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'test-site-key')
    vi.resetModules()
    try {
      const configured = await import('./csp')
      expect(configured.STATIC_CSP).toContain('script-src')
      expect(configured.STATIC_CSP).toContain('https://challenges.cloudflare.com')
      expect(configured.STATIC_CSP).toContain('frame-src https://challenges.cloudflare.com')
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })

  it('the static CSP header source skips exactly the nonce paths', () => {
    // Same compilation Next applies to a `source` with a custom param pattern.
    const pattern = STATIC_CSP_SOURCE.match(/^\/:path\((.*)\)$/)![1]
    const re = new RegExp(`^/(?:${pattern})$`)
    for (const p of NONCE_PATHS) {
      expect(isNoncePath(p)).toBe(true)
      expect(re.test(p), p).toBe(false)
    }
    for (const p of ['/', '/research-areas', '/research/x', '/buyers', '/catalog/bpc-157', '/tools/reconstitution-calculator', '/api/chat', '/sw.js']) {
      expect(isNoncePath(p)).toBe(false)
      expect(re.test(p), p).toBe(true)
    }
  })
})
