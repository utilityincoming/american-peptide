// AmericanPeptide.com — offline service worker
//
// Goal: make the site a genuine offline peptide reference. The calculator,
// catalog hubs, and all visited pages work offline after one online visit;
// an opt-in "Download reference" action bulk-caches every catalog + glossary
// page so the full reference works offline with no prior browsing.
//
// Strategy:
//   - HTML routes: network-first with cache fallback (fresh when online,
//     last-good cache when offline)
//   - /_next/static/* (fingerprinted JS/CSS): cache-first (immutable)
//   - manifest + icons: cache-first
//   - Cross-origin requests: passed through (no SW handling)
//
// Two caches:
//   amp-offline-<ver>  — runtime + precached hubs; evicted on version bump
//   amp-reference-v1   — the opt-in downloaded reference; PERSISTS across SW
//                        version bumps so a user's offline copy isn't wiped
//                        by a routine deploy.

// Bump on any change to a stable-filename precached/static asset (the app
// icons, favicons, offline page) so returning visitors evict the old cache and
// re-fetch. v9: keep metered API responses out of offline caches. v10: maskable
// icons join the cache-first set. v11: Atlantic Crest icons. v12: tiled favicons and navy splash.
// src/lib/pwa-assets.test.ts fails when these assets change without a bump
// (lock: src/lib/__vectors__/sw-asset-lock.json).
const CACHE_VERSION = 'v12'
const CACHE_NAME = `amp-offline-${CACHE_VERSION}`
const REFERENCE_CACHE = 'amp-reference-v1'

// Branded fallback shown when an uncached page is requested offline.
const OFFLINE_FALLBACK = '/offline'

// Local-dev guard. This worker only ever registers in production, but once
// registered on localhost by a prior `next build && next start`, it keeps
// controlling the origin on later `next dev` runs — where its cache-first
// `/_next/static/*` rule would serve stale chunks and break hydration. On any
// loopback origin the worker stays inert: it skips precaching and passes every
// request straight through to the dev server. Belt-and-suspenders with the dev
// teardown in src/app/layout.tsx (which also unregisters it). Production hosts
// are unaffected.
const HOST = self.location.hostname
const IS_LOCALHOST =
  HOST === 'localhost' ||
  HOST.endsWith('.localhost') ||
  HOST === '127.0.0.1' ||
  HOST === '::1' ||
  HOST === '[::1]'

// Precache the core HTML hubs for offline navigation.
const PRECACHE_URLS = [
  '/',
  '/offline',
  '/catalog',
  '/learn',
  '/synthesis',
  '/glossary',
  '/research-areas',
  '/tools/reconstitution-calculator',
  '/tools/calculator-beta',
  '/tools/blend-calculator',
  '/developers',
  '/manifest.json',
]

self.addEventListener('install', (event) => {
  // Inert on localhost — don't precache into a dev origin.
  if (IS_LOCALHOST) {
    event.waitUntil(self.skipWaiting())
    return
  }
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          PRECACHE_URLS.map((url) =>
            fetch(url, { cache: 'reload' })
              .then((res) => (res.ok ? cache.put(url, res) : null))
              .catch(() => null),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            // Only evict stale versioned offline caches. The reference cache
            // (different prefix) deliberately survives version bumps.
            .filter((k) => k.startsWith('amp-offline-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(async () => {
        if (await caches.has(REFERENCE_CACHE)) {
          const reference = await caches.open(REFERENCE_CACHE)
          await reference.delete('/api/catalog')
        }
        await self.clients.claim()
      }),
  )
})

// ── Opt-in bulk caching ──────────────────────────────────────────────────────
// The client posts { type: 'CACHE_REFERENCE', urls: [...] }. We fetch and store
// each into the persistent reference cache, then report progress back so the UI
// can show "Saved N pages". Failures are tolerated per-URL.
self.addEventListener('message', (event) => {
  const data = event.data
  if (!data || data.type !== 'CACHE_REFERENCE' || !Array.isArray(data.urls)) {
    return
  }

  event.waitUntil(
    caches.open(REFERENCE_CACHE).then(async (cache) => {
      let cached = 0
      await Promise.all(
        data.urls.map(async (url) => {
          try {
            const target = new URL(url, self.location.origin)
            if (target.origin !== self.location.origin || target.pathname.startsWith('/api/')) return
            const res = await fetch(target, { cache: 'reload' })
            if (res.ok) {
              await cache.put(url, res)
              cached += 1
            }
          } catch {
            /* tolerate individual failures */
          }
        }),
      )
      const clients = await self.clients.matchAll({ includeUncontrolled: true })
      for (const client of clients) {
        client.postMessage({
          type: 'REFERENCE_CACHED',
          count: cached,
          total: data.urls.length,
        })
      }
    }),
  )
})

function isHtmlRequest(request) {
  if (request.mode === 'navigate') return true
  const accept = request.headers.get('accept') || ''
  return accept.includes('text/html')
}

function isStaticAsset(url) {
  const p = url.pathname
  return (
    p.startsWith('/_next/static/') ||
    p === '/manifest.json' ||
    p.startsWith('/favicon') ||
    p.startsWith('/apple-touch-icon') ||
    p.startsWith('/android-chrome') ||
    p.startsWith('/maskable')
  )
}

self.addEventListener('fetch', (event) => {
  // Never intercept on loopback origins — pass through to the dev server so
  // `next dev` is never served stale, cache-first chunks by a leftover worker.
  if (IS_LOCALHOST) return

  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // Network-first for HTML routes — fresh content when online, cached fallback
  // when offline. caches.match() searches ALL caches, so a page saved in the
  // reference cache is served offline even if never visited this session.
  if (isHtmlRequest(request)) {
    // Catalog filters and calculator query params are applied on the client.
    // Normalize their cache keys to the pathname so offline deep links
    // (?compound=..., ?vial=...) hit the precached calculator/catalog shell.
    const normalizePaths = [
      '/catalog',
      '/tools/reconstitution-calculator',
      '/tools/calculator-beta',
      '/tools/blend-calculator',
    ]
    const cacheKey = normalizePaths.includes(url.pathname)
      ? new URL(url.pathname, url).href
      : request
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy)).catch(() => {}),
            )
          }
          return res
        })
        .catch(() =>
          caches.match(cacheKey).then(
            (cached) =>
              cached ||
              caches.match(OFFLINE_FALLBACK).then(
                (fallback) =>
                  fallback ||
                  new Response(
                    '<h1>Offline</h1><p>This page hasn’t been cached yet.</p>',
                    { headers: { 'content-type': 'text/html' }, status: 503 },
                  ),
              ),
          ),
        ),
    )
    return
  }

  // Cache-first for fingerprinted static assets — immutable by URL.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(request, copy))
                .catch(() => {})
            }
            return res
          })
          .catch(() => cached)
      }),
    )
  }
})
