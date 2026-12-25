// Content Security Policy: one module for next.config.ts (the static policy on
// every response) and src/middleware.ts (the per-request nonce policy on the
// routes in NONCE_PATHS). Edge-safe: no Node imports.
//
// Two policies, because a nonce must be fresh per response:
//   STATIC  Prerendered pages are built once and served from cache, so their
//           Next.js hydration scripts can't carry a per-request nonce. They
//           keep script-src 'unsafe-inline'. 'unsafe-eval' is never allowed.
//   NONCE   NONCE_PATHS render per request anyway (or are made to: /research,
//           where model output lives). There
//           the middleware mints a nonce, Next.js stamps it on its own inline
//           and bundle scripts, the layout's pre-paint script is allowed by
//           hash, and script-src carries no 'unsafe-inline'.
//
// No 'strict-dynamic' in the nonce policy: Cloudflare injects its analytics
// beacon into the HTML at the edge without a nonce, so the third-party script
// hosts stay on an explicit allowlist instead.
//
// Sources:
// - Fonts are self-hosted via next/font, so no external font origins.
// - Vercel Analytics + Speed Insights load from va.vercel-scripts.com and post to
//   vitals.vercel-insights.com.
// - The AI agent + grounding tools (Venice/Anthropic, PubChem/UniProt/etc.) all run
//   server-side in /api/*; the client only calls same-origin routes (connect-src 'self').
// - Google Analytics (src/components/GoogleAnalytics.tsx) loads gtag.js from www.googletagmanager.com
//   and beacons to *.google-analytics.com / *.analytics.google.com.
// - Ahrefs Web Analytics loads analytics.js from analytics.ahrefs.com and
//   beacons back to the same origin.
// - Cloudflare Web Analytics loads beacon.min.js from static.cloudflareinsights.com
//   and reports to cloudflareinsights.com.
// - PubChem structure thumbnails are loaded through the same-origin image optimizer.

const TURNSTILE_HOST = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ? 'https://challenges.cloudflare.com' : ''
const SCRIPT_HOSTS = [
  'https://va.vercel-scripts.com https://www.googletagmanager.com https://analytics.ahrefs.com https://static.cloudflareinsights.com',
  TURNSTILE_HOST,
].filter(Boolean).join(' ')
const FRAME_SRC = TURNSTILE_HOST ? `frame-src ${TURNSTILE_HOST}` : "frame-src 'none'"

const COMMON = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  FRAME_SRC,
  "form-action 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com",
  "font-src 'self' data:",
  `connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://analytics.ahrefs.com https://cloudflareinsights.com ${TURNSTILE_HOST}`.trim(),
  "media-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  'upgrade-insecure-requests',
]

function build(scriptSrc: string): string {
  return [...COMMON.slice(0, 6), `script-src ${scriptSrc}`, ...COMMON.slice(6)].join('; ')
}

export const STATIC_CSP = build(`'self' 'unsafe-inline' ${SCRIPT_HOSTS}`)

/** Pages served with a per-request nonce policy instead of STATIC_CSP. */
export const NONCE_PATHS = ['/research', '/catalog/compare', '/tools/blend-calculator'] as const

export function isNoncePath(pathname: string): boolean {
  return (NONCE_PATHS as readonly string[]).includes(pathname)
}

/**
 * next.config `headers()` source for every path except NONCE_PATHS, which get
 * their CSP from the middleware (two CSP headers would both be enforced).
 */
const escapeRegExp = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&')

export const STATIC_CSP_SOURCE = `/:path((?!${NONCE_PATHS.map((p) => escapeRegExp(p.slice(1)) + '$').join('|')}).*)`

/** `hashes` are CSP hash sources such as 'sha256-…' for known inline scripts. */
export function nonceCsp(nonce: string, hashes: readonly string[] = []): string {
  return build([`'self'`, `'nonce-${nonce}'`, ...hashes, SCRIPT_HOSTS].join(' '))
}

/** 128 bits of randomness, base64. */
export function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}
