import { describe, it, expect } from 'vitest'
import {
  RENEW_WITHIN_DAYS,
  SECURITY_TXT,
  SECURITY_TXT_CANONICAL,
  SECURITY_TXT_EXPIRES,
} from './security-txt'

const DAY = 86_400_000

const fields = (body: string) =>
  body
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf(': ')
      return [line.slice(0, i), line.slice(i + 2)] as const
    })

describe('security.txt (RFC 9116)', () => {
  it('is not about to expire: renew SECURITY_TXT_EXPIRES in src/lib/security-txt.ts', () => {
    const daysLeft = (Date.parse(SECURITY_TXT_EXPIRES) - Date.now()) / DAY
    expect(
      daysLeft,
      `security.txt expires ${SECURITY_TXT_EXPIRES}; move it forward (≤ 1 year)`,
    ).toBeGreaterThan(RENEW_WITHIN_DAYS)
  })

  it('expires no more than a year out, as the RFC recommends', () => {
    expect((Date.parse(SECURITY_TXT_EXPIRES) - Date.now()) / DAY).toBeLessThanOrEqual(366)
  })

  it('uses an RFC 3339 UTC timestamp for Expires', () => {
    expect(SECURITY_TXT_EXPIRES).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/)
    expect(Number.isNaN(Date.parse(SECURITY_TXT_EXPIRES))).toBe(false)
  })

  it('has exactly one Expires and at least one Contact, with valid URIs', () => {
    const f = fields(SECURITY_TXT)
    expect(f.filter(([k]) => k === 'Expires')).toHaveLength(1)
    const contacts = f.filter(([k]) => k === 'Contact').map(([, v]) => v)
    expect(contacts.length).toBeGreaterThan(0)
    for (const c of contacts) expect(c).toMatch(/^(mailto:\S+@\S+|https:\/\/\S+|tel:\S+)$/)
  })

  it('lists each canonical https URL at the well-known path', () => {
    const canon = fields(SECURITY_TXT).filter(([k]) => k === 'Canonical').map(([, v]) => v)
    expect(canon).toEqual(SECURITY_TXT_CANONICAL)
    for (const u of canon) expect(u).toMatch(/^https:\/\/[^/]+\/\.well-known\/security\.txt$/)
  })

  it('uses only fields the RFC defines, one per line, ending in a newline', () => {
    const known = new Set(['Acknowledgments', 'Canonical', 'Contact', 'Encryption', 'Expires', 'Hiring', 'Policy', 'Preferred-Languages'])
    for (const [k] of fields(SECURITY_TXT)) expect(known.has(k), k).toBe(true)
    expect(SECURITY_TXT.endsWith('\n')).toBe(true)
  })
})
