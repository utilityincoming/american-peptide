// Host-aware /robots.txt.
//
// americanpeptide.net is the dedicated outbound-redirect host (see
// middleware.ts): it serves only the /go chokepoint and 308s every other path
// to the canonical .com domain, so it must never be crawled or indexed as a
// duplicate of the main site. The 308s already keep it out of the index, but a
// crawler that fetches robots.txt directly on .net should be told plainly to
// stay out — and must NOT be handed the .com sitemap from the .net host.
//
// On the canonical .com domain (and anywhere else: previews, localhost) this
// serves the canonical policy (training split, see below) and the .com sitemap.
//
// This replaces the former static public/robots.txt. The middleware matcher
// excludes robots.txt, so this route is reached unredirected on every host.

import {
  AI_RETRIEVAL_CRAWLERS,
  AI_TRAINING_CRAWLERS,
  CONTENT_SIGNAL_LINES,
  CRAWL_CLOSED_API_PATHS,
  SEARCH_CRAWLERS,
  TRAINING_CLOSED_PATHS,
} from '@/lib/ai-posture'

const CANONICAL_ORIGIN = 'https://americanpeptide.com'
const REDIRECT_HOST = 'americanpeptide.net'

// Served per-request: the body depends on the Host header.
export const dynamic = 'force-dynamic'

// Every group reads as a baseline plus exceptions: Allow: / first, then the
// Disallows, then the Content-Signal lines.
//
// The bulk catalog API and the MCP server are for agents a person points at
// them, not for crawling.
// /go/* are outbound affiliate redirects: a crawler following one only inflates
// a partner's visit count, so well-behaved bots are told to stay off them.
// /research?q=… auto-asks the agent on load (a paid model run), so crawlers are
// kept off the parameterized form; the bare /research page stays crawlable.
const RULES = [
  'Allow: /',
  ...CRAWL_CLOSED_API_PATHS.map((path) => `Disallow: ${path}`),
  'Disallow: /go/',
  'Disallow: /research?',
  'Disallow: /api/chat',
  'Disallow: /api/analyze-peptide',
]

const TRAINING_RULES = TRAINING_CLOSED_PATHS.map((path) => `Disallow: ${path}`)

const group = (agents: readonly string[], extra: readonly string[] = []) =>
  [...agents.map((ua) => `User-agent: ${ua}`), ...RULES, ...extra, ...CONTENT_SIGNAL_LINES].join('\n')

// AI crawlers and search engines are named in their own groups so the posture
// is explicit per agent (src/lib/ai-posture.ts). A named group replaces `*` for
// that agent, which is why the shared rules are repeated rather than inherited:
// it is also what keeps Googlebot indexing the sourcing layer while `*`
// disallows it.
const CANONICAL_ROBOTS = `# Data is CC BY 4.0, with attribution to AmericanPeptide.com. Search indexing
# and AI answer-time retrieval (RAG/agents) are permitted site-wide.
# Training is open on the catalog chemistry, which is commodity reference
# data, and closed on the sourcing layer (/vendors, /sources, /us-peptides,
# /methodology), where the vendor scores and editorial judgment live. Training
# crawlers and unnamed bots (*) carry those Disallows; named search engines and
# retrieval agents keep Allow: / across the site. Every group states the split
# as Content Signals: ai-train=yes site-wide, ai-train=no on each sourcing path.
# Content Signals: https://contentsignals.org/

# Training crawlers
${group(AI_TRAINING_CRAWLERS, TRAINING_RULES)}

# Search engines
${group(SEARCH_CRAWLERS)}

# Retrieval crawlers
${group(AI_RETRIEVAL_CRAWLERS)}

${group(['*'], TRAINING_RULES)}

Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml

# AI agents: curated markdown index at /llms.txt, full catalog at /llms-full.txt,
# and per-peptide markdown at /catalog/{slug}.md. Data CC BY 4.0.
`

// The outbound-redirect host advertises no sitemap and disallows everything:
// it exists only to route /go clicks, and every indexable path 308s to .com.
const REDIRECT_HOST_ROBOTS = `User-agent: *
Disallow: /
`

// GET /robots.txt
export function GET(req: Request): Response {
  const host = (req.headers.get('host') ?? '').toLowerCase().split(':')[0]
  const onRedirectHost = host === REDIRECT_HOST || host === `www.${REDIRECT_HOST}`

  return new Response(onRedirectHost ? REDIRECT_HOST_ROBOTS : CANONICAL_ROBOTS, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      // Short TTL: robots.txt is tiny and rarely changes, but when it does
      // (e.g. a Content-Signal update) a 24h edge cache means the change is
      // invisible to crawlers and scanners for a full day. 5 minutes keeps it
      // effectively cached while letting edits propagate promptly.
      'Cache-Control': 'public, max-age=300',
    },
  })
}
