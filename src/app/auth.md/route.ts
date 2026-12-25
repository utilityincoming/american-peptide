import { API_SITE } from '@/lib/catalog-api'
import { TIERS } from '@/lib/api-keys'

export const dynamic = 'force-static'

const anon = TIERS.anonymous
const free = TIERS.free

const BODY = `# auth.md

Agent authentication and registration for **${API_SITE.replace('https://', '')}**.

## Audience

Autonomous agents and automated clients using the open peptide catalog API
(\`/api/catalog\`), the markdown surfaces (\`/llms.txt\`, \`/catalog/{slug}.md\`),
and the remote MCP server (\`/api/mcp\`).

## Authentication model

**Open by default — no authentication required.** The public read-only API and
the MCP server are callable anonymously; access is rate-limited per client.
An optional, free, self-serve API key raises the limits and attributes usage.
There are **no user accounts, no OAuth/OIDC, and no payment required for the base data**
(all catalog data is CC BY 4.0).

The [protected resource metadata](${API_SITE}/.well-known/oauth-protected-resource)
lists header-based bearer credentials. Its authorization server and scope lists
are empty because agents obtain optional API keys directly from this service.

## Access tiers

| Tier | Credential | Burst | Daily |
| --- | --- | --- | --- |
| Anonymous | none | ${anon.perMinute}/min | ${anon.perDay.toLocaleString('en-US')}/day |
| Free | API key | ${free.perMinute}/min | ${free.perDay.toLocaleString('en-US')}/day |

## Registration (provisioning a key)

Self-serve, instant, no human approval and no account:

\`\`\`
POST ${API_SITE}/api/keys
Content-Type: application/json

{ "email": "optional@example.com", "label": "optional attribution label" }
\`\`\`

Both body fields are optional. The response (HTTP 201) returns the key **once** —
it is stored only as a hash and cannot be recovered, so save it. Key creation is
rate-limited to 5 keys per day per IP.

Agents use the **anonymous** identity model: no identity assertion is required,
and the only credential is an optional API key claimed from the registration
endpoint. The complete, self-contained registration flow in machine-readable
form:

\`\`\`json
{
  "audience": "autonomous-agents",
  "auth_required": false,
  "identity_types_supported": ["anonymous"],
  "anonymous": {
    "credential_types_supported": ["api_key"],
    "claim_uri": "${API_SITE}/api/keys"
  },
  "register_uri": "${API_SITE}/api/keys",
  "registration_methods": [
    {
      "type": "self_serve_api_key",
      "method": "POST",
      "uri": "${API_SITE}/api/keys",
      "approval": "automatic",
      "credential": "bearer_api_key"
    }
  ],
  "bearer_methods_supported": ["header"],
  "credential_headers": ["Authorization: Bearer <key>", "x-api-key: <key>"],
  "documentation": "${API_SITE}/developers"
}
\`\`\`

## Using a credential

Send the key on every request with **either** header:

\`\`\`
Authorization: Bearer <key>
x-api-key: <key>
\`\`\`

Inspect your key's tier, limits, and usage (authenticate with the key itself):

\`\`\`
GET ${API_SITE}/api/keys
Authorization: Bearer <key>
\`\`\`

## Scope of credentials

A key only raises rate/quota limits on the same open, read-only endpoints — it
unlocks no private data. When you use the data, attribute **${API_SITE.replace('https://', '')}**
(CC BY 4.0) and keep the canonical URLs returned with each record.

## Related discovery documents

- API documentation: ${API_SITE}/developers
- API catalog (RFC 9727): ${API_SITE}/.well-known/api-catalog
- MCP Server Card (SEP-2127): ${API_SITE}/.well-known/mcp/server-card.json
- LLM index: ${API_SITE}/llms.txt
`

export function GET() {
  return new Response(BODY, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
