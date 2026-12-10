// The site-wide discovery Link header, and the paths that must NOT get it.
//
// next.config.ts sends SITE_DISCOVERY_LINK on every response. A config header
// replaces a Link the route itself set, so responses that carry their own
// relations are excluded by SITE_LINK_SOURCE: the markdown twins and indexes
// set rel="canonical" / license / cite-as in src/lib/llms.ts markdownHeaders,
// and a .md has no <head>, so those headers are its only metadata.
//
// The middleware also sets Link on catalog HTML (to add rel="alternate" for the
// .md twin); a middleware Link likewise wins over the config one, so it repeats
// SITE_DISCOVERY_LINK in the same header.

export const SITE_DISCOVERY_LINK =
  '<https://americanpeptide.com/llms.txt>; rel="alternate"; type="text/markdown"; title="LLM-friendly index", <https://americanpeptide.com/.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"'

/** next.config `source`: every path except catalog .md twins, /md/*, llms.txt and llms-full.txt. */
export const SITE_LINK_SOURCE = '/:path((?!catalog/[^/]+\\.md$|md/|llms\\.txt$|llms-full\\.txt$).*)'
