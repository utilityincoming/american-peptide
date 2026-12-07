import { API_SITE } from '@/lib/catalog-api'

export const dynamic = 'force-static'

export function GET() {
  return Response.json({
    resource: API_SITE,
    authorization_servers: [],
    scopes_supported: [],
    bearer_methods_supported: ['header'],
    resource_documentation: `${API_SITE}/auth.md`,
  }, { headers: { 'Access-Control-Allow-Origin': '*' } })
}
