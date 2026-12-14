import { NextRequest } from 'next/server'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { GET } from '../api/catalog/route'
import DevelopersPage from './page'
import example from './catalog.generated.json'

const html = renderToStaticMarkup(DevelopersPage())

it('renders the entire filtered HTTP response at the capture time', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(example.generated))
    const response = await GET(new NextRequest('https://americanpeptide.com/api/catalog?area=weight-loss&fda=true'))
    expect(response.status).toBe(200)
    const body = html.match(/<pre id="catalog-example"[^>]*>([^]*?)<\/pre>/)?.[1]
    const decoded = body!.replaceAll('&quot;', '"').replaceAll('&#x27;', "'")
      .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
    expect(JSON.parse(decoded)).toStrictEqual(await response.json())
  } finally {
    vi.useRealTimers()
  }
})

it('keeps spaces across inline markup in developer prose', () => {
  const blocks = html.match(/<(?:h[1-3]|p)\b[^>]*>[^]*?<\/(?:h[1-3]|p)>/g)!
  const prose = blocks.map(block => block.replace(/<code\b[^>]*>[^]*?<\/code>/g, ' ').replace(/<[^>]*>/g, '')).join('\n')
  expect(prose).toContain('The open peptide catalog API')
  expect(prose).toContain('the Anonymous')
  expect(prose).toContain('credit AmericanPeptide.com')
  expect(prose.replace(/\b(?:AmericanPeptide|PubChem|ChatGPT|ClinicalTrials|PubMed|pI)\b/g, '')).not.toMatch(/[a-z][A-Z]/)
})
