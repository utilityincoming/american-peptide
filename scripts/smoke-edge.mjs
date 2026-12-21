// Shared by the post-deploy smoke scripts (smoke-headers.mjs, smoke-discovery.mjs).
//
// americanpeptide.com sits behind Cloudflare, which answers requests from
// datacenter ranges such as GitHub's runners with a bot challenge (HTTP 403,
// `cf-mitigated: challenge`, a CSP naming challenges.cloudflare.com). A smoke
// check that reads that page reports the challenge's headers as the site's,
// which reads like a regression and is not one.
//
// SMOKE_EDGE_HEADER="<name>: <value>" (optional) is sent on every request, so a
// Cloudflare WAF custom rule with the Skip action can let the runner through
// when that header carries that value. Keep the value in a repository secret.
//
// isEdgeChallenge() recognises the challenge, so the scripts stop with one
// clear error instead of a page of header mismatches.

export function edgeHeaders() {
  const raw = process.env.SMOKE_EDGE_HEADER?.trim()
  if (!raw) return {}
  const i = raw.indexOf(':')
  const name = i > 0 ? raw.slice(0, i).trim() : ''
  const value = i > 0 ? raw.slice(i + 1).trim() : ''
  if (!/^[A-Za-z0-9-]+$/.test(name) || !value) {
    throw new Error('SMOKE_EDGE_HEADER must look like "<header-name>: <value>"')
  }
  return { [name.toLowerCase()]: value }
}

/** @param {(name: string) => string | null | undefined} header  reads a response header */
export function isEdgeChallenge(status, header) {
  const mitigated = String(header('cf-mitigated') ?? '').toLowerCase()
  if (mitigated === 'challenge') return true
  return (status === 403 || status === 503) && /challenges\.cloudflare\.com/.test(String(header('content-security-policy') ?? ''))
}

export function edgeChallengeMessage(url) {
  const configured = Boolean(process.env.SMOKE_EDGE_HEADER?.trim())
  return [
    `Blocked by a Cloudflare challenge at ${url}: the check never reached the site, so nothing was verified.`,
    configured
      ? 'SMOKE_EDGE_HEADER is set but Cloudflare still challenged the request: check that the WAF skip rule matches that header and value.'
      : 'Fix: add a Cloudflare WAF custom rule (action Skip) matching a secret request header, and store "<name>: <value>" as the SMOKE_EDGE_HEADER repository secret.',
  ].join('\n')
}
