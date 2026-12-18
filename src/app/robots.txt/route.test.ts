import { describe, it, expect } from 'vitest'
import { GET } from './route'
import {
  AI_CRAWLERS,
  AI_RETRIEVAL_CRAWLERS,
  AI_TRAINING_CRAWLERS,
  AI_USE_LINE,
  CONTENT_SIGNAL,
  TRAINING_CLOSED_PATHS,
} from '@/lib/ai-posture'
import { llmsFullMarkdown, llmsIndexMarkdown } from '@/lib/llms'

const robots = async (host: string) =>
  (await GET(new Request(`https://${host}/robots.txt`, { headers: { host } }))).text()

describe('robots.txt', () => {
  it('states the AI posture: search and answer-time input allowed, training partial', async () => {
    const body = await robots('americanpeptide.com')
    expect(CONTENT_SIGNAL).toEqual({ search: 'yes', 'ai-input': 'yes', 'ai-train': 'partial' })
    expect(body).not.toContain('ai-train=yes')
    for (const ua of AI_CRAWLERS) expect(body).toContain(`User-agent: ${ua}\n`)
    expect(body).toContain('Sitemap: https://americanpeptide.com/sitemap.xml')
    expect(body).toMatch(/^# .*training.*catalog chemistry/im)
  })

  it('closes the sourcing layer to training crawlers only, and the bulk APIs to every bot', async () => {
    const groups = (await robots('americanpeptide.com'))
      .split(/\n\s*\n/)
      .filter((g) => /^User-agent:/m.test(g))
      .map((g) => ({
        agents: [...g.matchAll(/^User-agent: (.+)$/gm)].map((m) => m[1]),
        rules: [...g.matchAll(/^(Allow|Disallow): .*$/gm)].map((m) => m[0]),
        signal: g.match(/^Content-Signal: .*$/m)?.[0],
      }))
    expect(groups).toHaveLength(3)
    const training = groups.find((g) => g.agents.includes('GPTBot'))!
    const retrieval = groups.find((g) => g.agents.includes('OAI-SearchBot'))!
    const star = groups.find((g) => g.agents.includes('*'))!
    expect(training.agents).toEqual([...AI_TRAINING_CRAWLERS])
    expect(retrieval.agents).toEqual([...AI_RETRIEVAL_CRAWLERS])
    expect(new Set([...training.agents, ...retrieval.agents])).toEqual(new Set(AI_CRAWLERS))
    for (const g of [training, retrieval, star]) {
      expect(g.rules.slice(0, 3)).toEqual(['Disallow: /api/catalog', 'Disallow: /api/mcp', 'Allow: /'])
      expect(g.rules).toContain('Disallow: /api/chat')
      expect(g.signal).toBe('Content-Signal: search=yes, ai-input=yes, ai-train=partial')
    }
    for (const path of ['/vendors', '/sources', '/us-peptides', '/methodology']) {
      expect(training.rules).toContain(`Disallow: ${path}`)
      expect(retrieval.rules).not.toContain(`Disallow: ${path}`)
      expect(star.rules).not.toContain(`Disallow: ${path}`)
    }
    expect(retrieval.rules).toEqual(star.rules)
    expect(training.rules).toEqual([...star.rules, ...TRAINING_CLOSED_PATHS.map((p) => `Disallow: ${p}`)])
  })

  it('disallows everything on the outbound host and advertises no sitemap', async () => {
    for (const host of ['americanpeptide.net', 'www.americanpeptide.net']) {
      const body = await robots(host)
      expect(body).toMatch(/^User-agent: \*\nDisallow: \/\n$/)
      expect(body).not.toContain('Sitemap')
    }
  })

  it('carries the CC BY 4.0 and AI-use lines in llms.txt and llms-full.txt', () => {
    expect(AI_USE_LINE).toBe(
      'AI use: search indexing and answer-time retrieval are permitted site-wide under CC BY 4.0, with attribution to AmericanPeptide.com. Model training is partial (ai-train=partial): permitted on the catalog chemistry, not on the sourcing layer (/vendors, /sources, /us-peptides, /methodology).',
    )
    for (const md of [llmsIndexMarkdown(), llmsFullMarkdown()]) {
      expect(md).toContain('CC BY 4.0')
      expect(md).toContain(AI_USE_LINE)
      expect(md).not.toContain('model training are all permitted')
    }
  })
})
