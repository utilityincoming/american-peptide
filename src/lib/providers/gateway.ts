// Vercel AI Gateway — one key, one bill, one dashboard for the paid rungs of the
// provider ladder (xAI Grok and Anthropic Claude).
//
// The gateway speaks both wire formats this app already uses, so routing through
// it is a base-URL + auth + model-id change and nothing else:
//   • OpenAI chat completions → {GATEWAY}/v1/chat/completions   (Grok)
//   • Anthropic Messages      → {GATEWAY}/v1/messages           (Claude: adaptive
//     thinking, output_config, tools and cache_control pass through unchanged)
// Model ids take a provider prefix: grok-4.3 → xai/grok-4.3,
// claude-opus-4-8 → anthropic/claude-opus-4-8. An id that already has a "/" is
// sent as-is, so GROK_MODELS / AGENT_MODEL can name any gateway slug.
//
// Venice is NOT on the gateway (it is not one of its providers), so the
// uncensored primary rung keeps calling Venice directly with VENICE_API_KEY.
//
// Credentials, first match wins:
//   1. AI_GATEWAY_API_KEY   — a gateway API key (Vercel dashboard → AI Gateway → API Keys)
//   2. VERCEL_OIDC_TOKEN    — the project's OIDC token, e.g. from `vercel env pull`
//                             for local dev (it expires; deployments should use 1.)
//   3. neither              — fall back to the direct provider keys
//                             (XAI_API_KEY, ANTHROPIC_API_KEY) and endpoints.
// AI_GATEWAY=off forces the direct path even when a gateway credential is set.

export const GATEWAY_BASE_URL = (process.env.AI_GATEWAY_BASE_URL?.trim() || 'https://ai-gateway.vercel.sh').replace(
  /\/$/,
  '',
)

const ANTHROPIC_VERSION = '2023-06-01'

/** The gateway credential, or undefined when the gateway is not configured / disabled. */
export function gatewayToken(): string | undefined {
  if (process.env.AI_GATEWAY === 'off') return undefined
  return process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim() || undefined
}

/** Prefix a bare provider model id with the gateway's provider slug. */
export function gatewayModelId(provider: 'anthropic' | 'xai', model: string): string {
  return model.includes('/') ? model : `${provider}/${model}`
}

/** Where one provider's requests go: URL, auth headers, and model-id mapping. */
export interface ProviderEndpoint {
  via: 'gateway' | 'direct'
  url: string
  headers: Record<string, string>
  /** Map an app-level model id to what this endpoint expects. */
  model: (id: string) => string
}

/**
 * Anthropic Messages endpoint: the gateway when a gateway credential is set,
 * else api.anthropic.com with ANTHROPIC_API_KEY, else null (not configured).
 */
export function anthropicEndpoint(): ProviderEndpoint | null {
  const token = gatewayToken()
  if (token) {
    return {
      via: 'gateway',
      url: `${GATEWAY_BASE_URL}/v1/messages`,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      model: (id) => gatewayModelId('anthropic', id),
    }
  }
  const key = process.env.ANTHROPIC_API_KEY?.trim()
  if (!key) return null
  return {
    via: 'direct',
    url: 'https://api.anthropic.com/v1/messages',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': ANTHROPIC_VERSION },
    model: (id) => id,
  }
}

/** OpenAI-compatible chat-completions target for xAI Grok, or null when unconfigured. */
export interface OaiTarget {
  via: 'gateway' | 'direct'
  url: string
  apiKey: string
  model: (id: string) => string
}

export function grokEndpoint(): OaiTarget | null {
  const token = gatewayToken()
  if (token) {
    return {
      via: 'gateway',
      url: `${GATEWAY_BASE_URL}/v1/chat/completions`,
      apiKey: token,
      model: (id) => gatewayModelId('xai', id),
    }
  }
  const key = process.env.XAI_API_KEY?.trim()
  if (!key) return null
  const base = (process.env.GROK_BASE_URL?.trim() || 'https://api.x.ai/v1').replace(/\/$/, '')
  return { via: 'direct', url: `${base}/chat/completions`, apiKey: key, model: (id) => id }
}
