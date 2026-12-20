// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { analyticsUrl, gtag, initGA, sendGAEvent } from './ga'

afterEach(() => vi.unstubAllGlobals())

describe('GA without an inline script', () => {
  it('queues the bootstrap as arguments objects, the shape gtag.js accepts', () => {
    const w: { dataLayer?: unknown[] } = {}
    vi.stubGlobal('window', w)
    vi.stubGlobal('document', { referrer: 'https://example.org/?q=private' })
    Object.assign(w, { location: { href: 'https://americanpeptide.com/catalog?q=private' } })
    initGA('G-TEST123')
    expect(w.dataLayer).toHaveLength(2)
    const [js, config] = w.dataLayer as IArguments[]
    expect(Object.prototype.toString.call(config)).toBe('[object Arguments]')
    expect(js[0]).toBe('js')
    expect([...config]).toEqual(['config', 'G-TEST123', {
      page_location: 'https://americanpeptide.com/catalog',
      page_referrer: 'https://example.org/',
    }])
  })

  it('removes search and tool state while keeping campaign attribution', () => {
    expect(analyticsUrl('/catalog?q=private&utm_source=journal&ids=a,b#secret')).toBe('/catalog?utm_source=journal')
    expect(analyticsUrl('')).toBe('')
  })

  it('sends events only once GA is set up', () => {
    const w: { dataLayer?: unknown[] } = {}
    vi.stubGlobal('window', w)
    sendGAEvent('event', 'partner_code_copied', { placement: 'recent' })
    expect(w.dataLayer).toBeUndefined()
    gtag('js', new Date())
    sendGAEvent('event', 'partner_code_copied', { placement: 'recent' })
    expect([...(w.dataLayer![1] as IArguments)]).toEqual(['event', 'partner_code_copied', { placement: 'recent' }])
  })
})
