import type { NextConfig } from 'next'
import path from 'node:path'
import { STATIC_CSP, STATIC_CSP_SOURCE } from './src/lib/csp'
import { SITE_DISCOVERY_LINK, SITE_LINK_SOURCE } from './src/lib/discovery-links'

// Content Security Policy lives in src/lib/csp.ts: STATIC_CSP here on every
// path but the nonce pages, whose per-request policy the middleware sets.
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  {
    key: 'Permissions-Policy',
    value:
      'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()',
  },
]

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  // Next 16 prerenders this catalog with one worker per CPU. On a full
  // machine that stampede blows the 60s static-generation timeout even
  // though the upstream calls themselves return in well under a second.
  staticPageGenerationTimeout: 180,
  experimental: {
    cpus: 4,
    staticGenerationMaxConcurrency: 2,
  },
  // Pin the workspace root to this project. A stray package-lock.json in a
  // parent directory otherwise makes Next infer the wrong root, which can
  // mis-trace files for serverless/standalone bundling on deploy.
  outputFileTracingRoot: path.join(__dirname),
  outputFileTracingIncludes: {
    '/api/jobs/evidence-monitor': ['./src/{app,components,lib}/**/*.{ts,tsx}'],
  },
  // Markdown twins for agents: /catalog/{slug}.md serves the same peptide as
  // clean markdown via the handler at /md/catalog/{slug}.
  async rewrites() {
    return [
      {
        source: '/catalog/:slug.md',
        destination: '/md/catalog/:slug',
      },
    ]
  },
  // Legacy bespoke comparison URLs → programmatic /compare/[pair], plus short
  // tool aliases (/design-lab, /coa-decoder) and /compounds/:slug → /catalog/:slug.
  async redirects() {
    return [
      // The Android build omits vendor pages. Expose one complete sitemap on the canonical host.
      {
        source: '/sitemap.xml',
        has: [{ type: 'host', value: 'app\\.americanpeptide\\.com' }],
        destination: 'https://americanpeptide.com/sitemap.xml',
        permanent: true,
      },
      { source: '/glossary/gravymode', destination: '/glossary/gravimetric-analysis', permanent: true },
      { source: '/americanpeptides', destination: '/american-peptides', permanent: true },
      { source: '/american-peptide-company', destination: '/american-peptides', permanent: true },
      { source: '/calculator', destination: '/tools/reconstitution-calculator', permanent: true },
      // 301, not Next's default 308 for permanent: the retired /buy URL is the
      // one link we want every crawler and audit tool to read as a plain move.
      { source: '/buy', destination: '/vendors', statusCode: 301 },
      { source: '/catalog/apelin', destination: '/catalog/apelin-13', permanent: true },
      { source: '/catalog/apelin.md', destination: '/catalog/apelin-13.md', permanent: true },
      {
        source: '/compare',
        destination: '/comparison-guides',
        permanent: true,
      },
      {
        source: '/semaglutide-vs-tirzepatide',
        destination: '/compare/semaglutide-vs-tirzepatide',
        permanent: true,
      },
      {
        source: '/cjc-1295-vs-ipamorelin',
        destination: '/compare/cjc-1295-vs-ipamorelin',
        permanent: true,
      },
      {
        source: '/design-lab',
        destination: '/tools/design-lab',
        permanent: true,
      },
      {
        source: '/coa-decoder',
        destination: '/tools/coa-decoder',
        permanent: true,
      },
      {
        source: '/compounds/:slug((?!builder$|opengraph-image$)[^/]+)',
        destination: '/catalog/:slug',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: STATIC_CSP_SOURCE,
        headers: [{ key: 'Content-Security-Policy', value: STATIC_CSP }],
      },
      {
        // Agent discovery: advertise the markdown/LLM index and the RFC 9727
        // API catalog as typed links on every response, so an agent that lands
        // anywhere can find the machine-readable surfaces from headers alone —
        // no scraping. `rel="alternate"` to /llms.txt mirrors the llmstxt.org
        // convention; `rel="api-catalog"` is the RFC 9727 relation. (A Link
        // header on a static asset or JSON response is simply ignored by
        // clients that don't care.)
        // Not on the markdown surfaces: they set their own rel="canonical" Link,
        // which this header would replace (src/lib/discovery-links.ts).
        source: SITE_LINK_SOURCE,
        headers: [{ key: 'Link', value: SITE_DISCOVERY_LINK }],
      },
      {
        // app.americanpeptide.com is the Android TWA host. It serves the same
        // pages as the apex (canonical links already point there) and must
        // never be indexed. A header, not robots.txt Disallow, so crawlers can
        // still see it, and asset-link verification is never blocked.
        source: '/:path*',
        has: [{ type: 'host', value: 'app\\.americanpeptide\\.com' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        source: '/manifest.json',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
      },
    ]
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pubchem.ncbi.nlm.nih.gov',
        pathname: '/rest/pug/compound/cid/*/PNG',
        search: '?image_size=600x600',
      },
    ],
  },
}

export default nextConfig
