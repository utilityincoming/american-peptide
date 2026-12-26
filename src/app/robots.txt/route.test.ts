import { describe, it, expect } from 'vitest'
import { GET } from './route'
import {
  AI_CRAWLERS,
  AI_RETRIEVAL_CRAWLERS,
  AI_TRAINING_CRAWLERS,
  AI_USE_LINE,
  CONTENT_SIGNAL,
  SEARCH_CRAWLERS,
  TRAINING_CLOSED_PATHS,
} from '@/lib/ai-posture'
import { llmsFullMarkdown, llmsIndexMarkdown } from '@/lib/llms'

const robots = async (host: string) =>
  (await GET(new Request(`https://${host}/robots.txt`, { headers: { host } }))).text()

type Group = { agents: string[]; rules: string[]; signals: string[] }

const parseGroups = (body: string): Group[] =>
  body
    .split(/\n\s*\n/)
    .filter((g) => /^User-agent:/m.test(g))
    .map((g) => ({
      agents: [...g.matchAll(/^User-agent: (.+)$/gm)].map((m) => m[1]),
      rules: [...g.matchAll(/^(Allow|Disallow): .*$/gm)].map((m) => m[0]),
      signals: [...g.matchAll(/^Content-Signal: .*$/gm)].map((m) => m[0]),
    }))

// RFC 9309 matching: the agent's named group, else `*`; the longest matching
// rule wins, Allow on a tie. Enough for these rules (no wildcards in paths;
// `?` is a literal character, as RFC 9309 treats it).
const crawlable = (groups: Group[], agent: string, path: string) => {
  const group = groups.find((g) => g.agents.includes(agent)) ?? groups.find((g) => g.agents.includes('*'))!
  let best: { allow: boolean; len: number } = { allow: true, len: -1 }
  for (const rule of group.rules) {
    const [kind, pattern] = rule.split(': ')
    if (!path.startsWith(pattern)) continue
    const allow = kind === 'Allow'
    if (pattern.length > best.len || (pattern.length === best.len && allow)) best = { allow, len: pattern.length }
  }
  return best.allow
}

const SITE_SIGNAL = 'Content-Signal: search=yes, ai-input=yes, ai-train=yes'
const pathSignal = (path: string) => `Content-Signal: ${path} search=yes, ai-input=yes, ai-train=no`

describe('robots.txt', () => {
  it('states the AI posture with defined Content Signals values only', async () => {
    const body = await robots('americanpeptide.com')
    expect(CONTENT_SIGNAL).toEqual({ search: 'yes', 'ai-input': 'yes', 'ai-train': 'yes' })
    for (const line of body.match(/^Content-Signal: .*$/gm)!) {
      for (const [, value] of line.matchAll(/=([a-z]+)/g)) expect(['yes', 'no']).toContain(value)
    }
    expect(body).not.toContain('partial')
    for (const ua of AI_CRAWLERS) expect(body).toContain(`User-agent: ${ua}\n`)
    expect(body).toContain('Sitemap: https://americanpeptide.com/sitemap.xml')
    expect(body).toMatch(/^# .*training.*catalog chemistry/im)
  })

  it('closes the sourcing layer to training crawlers and * by Disallow, and to every bot by signal', async () => {
    const groups = parseGroups(await robots('americanpeptide.com'))
    expect(groups).toHaveLength(4)
    const training = groups.find((g) => g.agents.includes('GPTBot'))!
    const search = groups.find((g) => g.agents.includes('Googlebot'))!
    const retrieval = groups.find((g) => g.agents.includes('OAI-SearchBot'))!
    const star = groups.find((g) => g.agents.includes('*'))!
    expect(training.agents).toEqual([...AI_TRAINING_CRAWLERS])
    expect(search.agents).toEqual([...SEARCH_CRAWLERS])
    expect(retrieval.agents).toEqual([...AI_RETRIEVAL_CRAWLERS])
    expect(star.agents).toEqual(['*'])
    // Googlebot is claimed by exactly one group, the search group.
    expect(groups.filter((g) => g.agents.some((a) => a.toLowerCase() === 'googlebot'))).toEqual([search])
    expect(new Set([...training.agents, ...retrieval.agents])).toEqual(new Set(AI_CRAWLERS))
    const signals = [SITE_SIGNAL, ...TRAINING_CLOSED_PATHS.map(pathSignal)]
    for (const g of [training, search, retrieval, star]) {
      // Baseline plus exceptions: Allow: / first and only, then Disallows.
      expect(g.rules[0]).toBe('Allow: /')
      expect(g.rules.slice(1).every((r) => r.startsWith('Disallow: '))).toBe(true)
      expect(g.rules).toEqual(expect.arrayContaining(['Disallow: /api/catalog', 'Disallow: /api/mcp', 'Disallow: /go/', 'Disallow: /api/chat']))
      expect(g.signals).toEqual(signals)
    }
    for (const path of TRAINING_CLOSED_PATHS) {
      expect(training.rules).toContain(`Disallow: ${path}`)
      expect(star.rules).toContain(`Disallow: ${path}`)
      expect(search.rules).not.toContain(`Disallow: ${path}`)
      expect(retrieval.rules).not.toContain(`Disallow: ${path}`)
    }
    expect(search.rules).toEqual(retrieval.rules)
    // The * block carries the training block's sourcing Disallows exactly.
    expect(star.rules).toEqual(training.rules)
    expect(training.rules).toEqual([...retrieval.rules, ...TRAINING_CLOSED_PATHS.map((p) => `Disallow: ${p}`)])
  })

  it('keeps the sourcing layer crawlable for search engines and retrieval agents, closed to training crawlers and unnamed bots', async () => {
    const groups = parseGroups(await robots('americanpeptide.com'))
    const pages = ['/vendors', '/vendors/paramount-peptides', '/sources', '/sources/bpc-157', '/us-peptides', '/methodology']
    for (const agent of [...SEARCH_CRAWLERS, ...AI_RETRIEVAL_CRAWLERS]) {
      for (const path of [...pages, '/catalog/bpc-157']) expect(crawlable(groups, agent, path), `${agent} ${path}`).toBe(true)
      for (const path of ['/api/catalog', '/api/catalog/bpc-157', '/api/mcp', '/go/fixture-labs']) {
        expect(crawlable(groups, agent, path), `${agent} ${path}`).toBe(false)
      }
    }
    for (const agent of [...AI_TRAINING_CRAWLERS, 'SomeFutureBot']) {
      for (const path of pages) expect(crawlable(groups, agent, path), `${agent} ${path}`).toBe(false)
      expect(crawlable(groups, agent, '/catalog/bpc-157'), agent).toBe(true)
    }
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
      'AI use: search indexing and answer-time retrieval are permitted site-wide under CC BY 4.0, with attribution to AmericanPeptide.com. Model training is permitted on the catalog chemistry (ai-train=yes), not on the sourcing layer (ai-train=no on /vendors, /sources, /us-peptides, /methodology).',
    )
    for (const md of [llmsIndexMarkdown(), llmsFullMarkdown()]) {
      expect(md).toContain('CC BY 4.0')
      expect(md).toContain(AI_USE_LINE)
      expect(md).not.toContain('model training are all permitted')
      expect(md).not.toContain('ai-train=partial')
    }
  })
})
