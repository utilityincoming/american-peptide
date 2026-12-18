import { SECURITY_TXT } from '@/lib/security-txt'

// GET /.well-known/security.txt — vulnerability-report contact (RFC 9116).
// Body and renewal rules live in src/lib/security-txt.ts.

export const dynamic = 'force-static'

export function GET() {
  return new Response(SECURITY_TXT, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
