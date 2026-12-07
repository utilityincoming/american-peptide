// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { gtag, initGA, sendGAEvent } from './ga'

afterEach(() => vi.unstubAllGlobals())

describe('GA without an inline script', () => {
  it('queues the bootstrap as arguments objects, the shape gtag.js accepts', () => {
    const w: { dataLayer?: unknown[] } = {}
    vi.stubGlobal('window', w)
    initGA('G-TEST123')
    expect(w.dataLayer).toHaveLength(2)
    const [js, config] = w.dataLayer as IArguments[]
    expect(Object.prototype.toString.call(config)).toBe('[object Arguments]')
    expect(js[0]).toBe('js')
    expect([...config]).toEqual(['config', 'G-TEST123'])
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
