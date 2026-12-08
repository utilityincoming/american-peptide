import { describe, expect, it } from 'vitest'
import { isLegacyArrival, markLegacyArrival } from './legacy-arrival'

describe('legacy arrival marker', () => {
  it('marks a redirect destination and recognises it', () => {
    expect(markLegacyArrival('/catalog')).toBe('/catalog?from=legacy')
    expect(markLegacyArrival('/catalog?q=x')).toBe('/catalog?q=x&from=legacy')
    expect(isLegacyArrival('?from=legacy')).toBe(true)
    expect(isLegacyArrival('?q=x&from=legacy')).toBe(true)
  })

  it('ignores anything else', () => {
    for (const search of ['', '?from=other', '?from=', '?legacy=1']) expect(isLegacyArrival(search)).toBe(false)
  })

  it('stays out of the catalog: the client notice imports it', async () => {
    const { readFileSync } = await import('node:fs')
    expect(readFileSync(new URL('./legacy-arrival.ts', import.meta.url), 'utf8')).not.toMatch(/import /)
  })
})
