// The site's stated posture toward AI crawlers, in one place. robots.txt (the
// Content-Signal line and the named crawler group) and llms.txt (the AI-use
// line) both render from here, so the two can't disagree.
//
// The catalog is CC BY 4.0: anyone may index it, retrieve it at answer time,
// or train on it, provided they attribute AmericanPeptide.com. The signals say
// exactly that, and nothing more restrictive than the license.

import { API_ATTRIBUTION, API_LICENSE } from './catalog-api'

/** Content Signals (https://contentsignals.org/) for robots.txt. */
export const CONTENT_SIGNAL = { search: 'yes', 'ai-input': 'yes', 'ai-train': 'yes' } as const

export const CONTENT_SIGNAL_LINE = `Content-Signal: ${Object.entries(CONTENT_SIGNAL)
  .map(([k, v]) => `${k}=${v}`)
  .join(', ')}`

/**
 * AI crawlers named explicitly in robots.txt, so the posture is stated per
 * agent rather than left to the wildcard group. They get the same rules as `*`.
 */
export const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended',
  'CCBot', 'Meta-ExternalAgent', 'Amazonbot', 'DuckAssistBot', 'MistralAI-User',
] as const

/** The line llms.txt carries about AI use. */
export const AI_USE_LINE = `AI use: search indexing, answer-time retrieval and model training are all permitted under ${API_LICENSE}, with attribution to ${API_ATTRIBUTION}.`
