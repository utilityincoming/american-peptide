import { describe, it, expect } from 'vitest'
import { GET } from './route'
import { AI_CRAWLERS, AI_USE_LINE, CONTENT_SIGNAL } from '@/lib/ai-posture'
import { llmsFullMarkdown, llmsIndexMarkdown } from '@/lib/llms'

const robots = async (host: string) =>
  (await GET(new Request(`https://${host}/robots.txt`, { headers: { host } }))).text()

describe('robots.txt', () => {
  it('states the AI posture: search, answer-time input and training allowed', async () => {
    const body = await robots('americanpeptide.com')
    expect(CONTENT_SIGNAL).toEqual({ search: 'yes', 'ai-input': 'yes', 'ai-train': 'yes' })
    expect(body).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes')
    for (const ua of AI_CRAWLERS) expect(body).toContain(`User-agent: ${ua}\n`)
    expect(body).toContain('Sitemap: https://americanpeptide.com/sitemap.xml')
  })

  it('gives every named AI crawler the same rules as *', async () => {
    const groups = (await robots('americanpeptide.com'))
      .split(/\n\s*\n/)
      .filter((g) => /^User-agent:/m.test(g))
      .map((g) => ({
        agents: [...g.matchAll(/^User-agent: (.+)$/gm)].map((m) => m[1]),
        rules: [...g.matchAll(/^(Allow|Disallow): .*$/gm)].map((m) => m[0]),
      }))
    const star = groups.find((g) => g.agents.includes('*'))!
    const ai = groups.find((g) => g.agents.includes('GPTBot'))!
    expect(ai.agents).toEqual([...AI_CRAWLERS])
    expect(ai.rules).toEqual(star.rules)
    expect(star.rules).toContain('Allow: /')
    expect(star.rules).toContain('Disallow: /api/chat')
  })

  it('disallows everything on the outbound host and advertises no sitemap', async () => {
    for (const host of ['americanpeptide.net', 'www.americanpeptide.net']) {
      const body = await robots(host)
      expect(body).toMatch(/^User-agent: \*\nDisallow: \/\n$/)
      expect(body).not.toContain('Sitemap')
    }
  })

  it('carries the CC BY 4.0 and AI-use lines in llms.txt and llms-full.txt', () => {
    for (const md of [llmsIndexMarkdown(), llmsFullMarkdown()]) {
      expect(md).toContain('CC BY 4.0')
      expect(md).toContain(AI_USE_LINE)
    }
  })
})
