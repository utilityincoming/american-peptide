// Cloudflare module worker for americanpeptide.net. Bind only the handoff routes.
import { partnerCode, partnerRoute, surfaces } from '../src/config/partnerRoutes'

export function redirect(request: Request): Response {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (!['GET', 'HEAD'].includes(request.method)) {
    headers.set('Allow', 'GET, HEAD')
    return new Response(null, { status: 405, headers })
  }
  const url = new URL(request.url)
  const slug = /^\/p\/([a-z0-9-]+)\/?$/.exec(url.pathname)?.[1]
  const archive = url.pathname === '/coa'
  if (!slug && !archive && !['/', '/store'].includes(url.pathname)) {
    return new Response(null, { status: 404, headers })
  }
  const route = partnerRoute(slug)
  const target = new URL(archive ? '/us/coa' : route.partnerPath, 'https://www.aminoclub.com')
  target.searchParams.set('code', partnerCode)
  const surface = surfaces.find(value => value === url.searchParams.get('utm_medium'))
  if (surface) {
    target.searchParams.set('utm_source', 'americanpeptide')
    target.searchParams.set('utm_medium', surface)
    const campaign = url.searchParams.get('utm_campaign') ?? ''
    target.searchParams.set('utm_campaign', archive
      ? (partnerRoute(campaign).inPartnerCatalog ? campaign : 'coa-archive')
      : (route.inPartnerCatalog && slug ? slug : 'store'))
  }
  headers.set('Location', target.href)
  return new Response(null, { status: 302, headers })
}

const worker = { fetch: redirect }
export default worker
