// Legacy JSP storefront URLs: 301 to the current equivalent (src/lib/legacy-redirects.ts).
// Anything under /commerce that is not a legacy .jsp URL: 404.
import { resolveLegacyPath } from '@/lib/legacy-redirects'

export function GET(req: Request): Response {
  const url = new URL(req.url)
  const dest = resolveLegacyPath(url.pathname, url.search)
  if (!dest) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  return new Response(null, {
    status: 301,
    headers: { Location: dest, 'Cache-Control': 'public, max-age=86400' },
  })
}

export const HEAD = GET
