// The site's stated posture toward AI crawlers, in one place. robots.txt (the
// Content-Signal line and the named crawler groups) and llms.txt (the AI-use
// line) both render from here, so the two can't disagree.
//
// The catalog is CC BY 4.0: anyone may index it and retrieve it at answer
// time, with attribution to AmericanPeptide.com. Training is split: the
// catalog chemistry is commodity and stays open to training crawlers; the
// sourcing layer (vendor scores, tiers and editorial judgment) is closed to
// them. Retrieval and search agents keep the whole site, sourcing included.

import { API_ATTRIBUTION, API_LICENSE } from './catalog-api'

/** Content Signals (https://contentsignals.org/) for robots.txt. */
export const CONTENT_SIGNAL = { search: 'yes', 'ai-input': 'yes', 'ai-train': 'partial' } as const

export const CONTENT_SIGNAL_LINE = `Content-Signal: ${Object.entries(CONTENT_SIGNAL)
  .map(([k, v]) => `${k}=${v}`)
  .join(', ')}`

/** Crawlers (or opt-out tokens) that collect pages for model training. */
export const AI_TRAINING_CRAWLERS = [
  'GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Applebot-Extended',
  'Meta-ExternalAgent', 'Amazonbot', 'MistralAI-User',
] as const

/** Agents that fetch pages for search results or to answer a user's question. */
export const AI_RETRIEVAL_CRAWLERS = [
  'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User', 'DuckAssistBot',
] as const

/** Every AI agent named explicitly in robots.txt, rather than left to `*`. */
export const AI_CRAWLERS = [...AI_TRAINING_CRAWLERS, ...AI_RETRIEVAL_CRAWLERS] as const

/** The sourcing layer: closed to training crawlers, open to everything else. */
export const TRAINING_CLOSED_PATHS = ['/vendors', '/sources', '/us-peptides', '/methodology'] as const

/** Machine endpoints no crawler should fetch: the bulk catalog API and the MCP server. */
export const CRAWL_CLOSED_API_PATHS = ['/api/catalog', '/api/mcp'] as const

/** The line llms.txt carries about AI use. Mirrors the Content-Signal above. */
export const AI_USE_LINE = `AI use: search indexing and answer-time retrieval are permitted site-wide under ${API_LICENSE}, with attribution to ${API_ATTRIBUTION}. Model training is partial (ai-train=partial): permitted on the catalog chemistry, not on the sourcing layer (${TRAINING_CLOSED_PATHS.join(', ')}).`
