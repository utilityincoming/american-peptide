import { describe, expect, it } from 'vitest'
import nextConfig from '../../next.config'

describe('next.config redirects', () => {
  it('sends /buy to /vendors with a 301', async () => {
    const rules = (await nextConfig.redirects?.()) ?? []
    const buy = rules.filter((r) => r.source === '/buy')
    expect(buy).toHaveLength(1)
    expect(buy[0]).toMatchObject({ destination: '/vendors', statusCode: 301 })
    expect(buy[0]).not.toHaveProperty('permanent')
  })

  it('sends plural and former-company name paths to the American peptides essay', async () => {
    const rules = (await nextConfig.redirects?.()) ?? []
    expect(rules).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: '/americanpeptides', destination: '/american-peptides', permanent: true }),
      expect.objectContaining({ source: '/american-peptide-company', destination: '/american-peptides', permanent: true }),
    ]))
  })
})
