## Amino Club redirects

The Next.js web middleware on americanpeptide.net already dispatches these routes to the shared handler when deployed. For a standalone Cloudflare deployment, use `redirect.ts` as the entry point of a Cloudflare module Worker. Bundle its relative import from `src/config/partnerRoutes.ts`. Bind the apex routes `americanpeptide.net/`, `americanpeptide.net/store`, `americanpeptide.net/p/*` and `americanpeptide.net/coa`. Existing `/go` routes have their own handler.

Before enabling the site release, request `/p/epitalon?code=wrong&utm_medium=monograph` on the redirect host. Expect a 302 to the partner’s `/us/products/epithalon` path with one canonical code and a no-store header. Check regional latency on the deployed host. The handler does no upstream I/O.

## Optional analytics

By default the site counts handoffs in session storage. A consent-managed integration can import `subscribeHandoffs` and supply one of the following callbacks with its configured client. Call the returned cleanup function when consent changes.

```ts
subscribeHandoffs((name, props) => plausible(name, { props }))
subscribeHandoffs((name, props) => posthog.capture(name, props))
subscribeHandoffs((name, props) => gtag('event', name, props))
```

Use the provider's cookieless configuration and disable automatic URL and identity enrichment. The emitted payload contains only the surface, listed compound slug (or `unlisted`) and, on clicks, the public redirect URL. Counts measure handoffs, not purchases.
