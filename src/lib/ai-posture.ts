// The site's stated posture toward AI crawlers, in one place. robots.txt (the
// Content-Signal line and the named crawler groups) and llms.txt (the AI-use
// line) both render from here, so the two can't disagree.
//
// The catalog is CC BY 4.0: anyone may index it and retrieve it at answer
// time, with attribution to AmericanPeptide.com. Training is split: the
// catalog chemistry is commodity and stays open to training crawlers; the
// sourcing layer (vendor scores, tiers and editorial judgment) is closed to
// them and to bots robots.txt does not name. Named search engines and retrieval
// agents keep the whole site, sourcing included.

import { API_ATTRIBUTION, API_LICENSE } from './catalog-api'

/**
 * Content Signals (https://contentsignals.org/) for robots.txt. The spec
 * defines only yes and no, so training is stated per path: yes site-wide,
 * no on each sourcing path (TRAINING_CLOSED_PATHS, below).
 */
export const CONTENT_SIGNAL = { search: 'yes', 'ai-input': 'yes', 'ai-train': 'yes' } as const

/** The signal for each sourcing path: retrieval yes, training no. */
export const TRAINING_CLOSED_SIGNAL = { ...CONTENT_SIGNAL, 'ai-train': 'no' } as const

const signal = (values: Record<string, string>) =>
  Object.entries(values).map(([k, v]) => `${k}=${v}`).join(', ')

export const CONTENT_SIGNAL_LINE = `Content-Signal: ${signal(CONTENT_SIGNAL)}`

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

/**
 * Search-engine crawlers, named in their own robots.txt group so the sourcing
 * layer stays crawlable and indexable for them while `*` carries the same
 * sourcing Disallows as the training group. A named group replaces `*` for
 * that agent (RFC 9309); Google's other Googlebot-* crawlers fall back to the
 * Googlebot group.
 */
export const SEARCH_CRAWLERS = ['Googlebot', 'Bingbot', 'Applebot', 'DuckDuckBot'] as const

/** Every AI agent named explicitly in robots.txt, rather than left to `*`. */
export const AI_CRAWLERS = [...AI_TRAINING_CRAWLERS, ...AI_RETRIEVAL_CRAWLERS] as const

/** The sourcing layer: closed to training crawlers and unnamed bots, open to search and retrieval agents. */
export const TRAINING_CLOSED_PATHS = ['/vendors', '/sources', '/us-peptides', '/methodology'] as const

/**
 * Every Content-Signal line a robots.txt group carries: the site-wide signal,
 * then a path-scoped ai-train=no for each sourcing path. These are what tell
 * a bot that honours signals but not Disallow to retrieve the sourcing layer
 * but not train on it. Googlebot is spared the `*` Disallows by its own group.
 */
export const CONTENT_SIGNAL_LINES = [
  CONTENT_SIGNAL_LINE,
  ...TRAINING_CLOSED_PATHS.map((path) => `Content-Signal: ${path} ${signal(TRAINING_CLOSED_SIGNAL)}`),
] as const

/** Machine endpoints no crawler should fetch: the bulk catalog API and the MCP server. */
export const CRAWL_CLOSED_API_PATHS = ['/api/catalog', '/api/mcp'] as const

/** The line llms.txt carries about AI use. Mirrors the Content-Signal above. */
export const AI_USE_LINE = `AI use: search indexing and answer-time retrieval are permitted site-wide under ${API_LICENSE}, with attribution to ${API_ATTRIBUTION}. Model training is permitted on the catalog chemistry (ai-train=yes), not on the sourcing layer (ai-train=no on ${TRAINING_CLOSED_PATHS.join(', ')}).`
