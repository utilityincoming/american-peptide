import { describe, expect, it } from 'vitest'
import { redirect } from '../../edge/redirect'
import { handoffUrl, partnerCode, partnerOrigin, partnerRoutes } from '../config/partnerRoutes'

describe('partner handoffs', () => {
  it('round trips every catalog route and preserves only canonical attribution', () => {
    for (const [slug, route] of partnerRoutes) {
      const url = new URL(handoffUrl('calculator', slug))
      expect(url.origin + url.pathname).toBe(partnerOrigin + '/p/' + slug)
      url.searchParams.append('code', 'other')
      url.searchParams.set('redirect', 'https://example.org')
      url.searchParams.set('utm_campaign', 'wrong')
      const response = redirect(new Request(url))
      const destination = new URL(response.headers.get('location')!)
      expect(response.status).toBe(302)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(destination.origin + destination.pathname).toBe('https://www.aminoclub.com' + route.partnerPath)
      expect([...destination.searchParams]).toEqual([
        ['code', partnerCode], ['utm_source', 'americanpeptide'], ['utm_medium', 'calculator'], ['utm_campaign', slug],
      ])
    }
  })

  it('opens the public archive only through the archive path', () => {
    const response = redirect(new Request(handoffUrl('coa-decoder', 'bpc-157')))
    expect(new URL(response.headers.get('location')!).pathname).toBe('/us/coa')
  })

  it('drops malformed parameters and uses the store fallback for an unknown compound', () => {
    expect(handoffUrl('monograph', 'constructor')).toBe(partnerOrigin + '/store?code=' + partnerCode)
    for (const path of ['/', '/p/unknown', '/store']) {
      const response = redirect(new Request(partnerOrigin + path + '?code=%ZZ&next=evil'))
      expect(response.headers.get('location')).toBe('https://www.aminoclub.com/?code=' + partnerCode)
    }
    expect(redirect(new Request(partnerOrigin + '/p/x/y')).status).toBe(404)
    expect(redirect(new Request(partnerOrigin, { method: 'POST' })).status).toBe(405)
  })
})
