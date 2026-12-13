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
// Credentials. Each provider gets an ordered list of routes:
//   1. the gateway, when AI_GATEWAY_API_KEY (or VERCEL_OIDC_TOKEN, e.g. from
//      `vercel env pull` for local dev; it expires) is set and AI_GATEWAY != off;
//   2. the direct endpoint, when that provider's own key (XAI_API_KEY,
//      ANTHROPIC_API_KEY) is set.
//
// Gateway refusal fallback. When the gateway refuses a request for account
// reasons — 401 (bad/revoked key), 402 (no credit / budget reached) or 403
// (e.g. free tier has no access to the model) — routedFetch retries the SAME
// request on the direct route, and trips a short breaker so the next calls in
// this instance skip the gateway instead of paying a refused round-trip each
// time. Model-level failures (404, 429, 5xx) are NOT gateway refusals: they come
// back to the caller, whose own model chain decides what to do. With no direct
// key configured, the refusal is returned as-is.

export const GATEWAY_BASE_URL = (process.env.AI_GATEWAY_BASE_URL?.trim() || 'https://ai-gateway.vercel.sh').replace(
  /\/$/,
  '',
)

const ANTHROPIC_VERSION = '2023-06-01'

/** Statuses that mean "the gateway account can't serve this", not "the model failed". */
const GATEWAY_REFUSALS = new Set([401, 402, 403])

/** How long to skip the gateway after a refusal (when a direct route exists). */
export const GATEWAY_COOLDOWN_MS = 5 * 60_000

let gatewayRefusedUntil = 0

/** The gateway credential, or undefined when the gateway is not configured / disabled. */
export function gatewayToken(): string | undefined {
  if (process.env.AI_GATEWAY === 'off') return undefined
  return process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim() || undefined
}

/** Prefix a bare provider model id with the gateway's provider slug. */
export function gatewayModelId(provider: 'anthropic' | 'xai', model: string): string {
  return model.includes('/') ? model : `${provider}/${model}`
}

/** One place a provider's requests can go: URL, auth headers, model-id mapping. */
export interface Route {
  via: 'gateway' | 'direct'
  url: string
  headers: Record<string, string>
  /** Map an app-level model id to what this route expects. */
  model: (id: string) => string
}

/** Anthropic Messages routes, gateway first. Empty when nothing is configured. */
export function anthropicRoutes(): Route[] {
  const routes: Route[] = []
  const token = gatewayToken()
  if (token) {
    routes.push({
      via: 'gateway',
      url: `${GATEWAY_BASE_URL}/v1/messages`,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      model: (id) => gatewayModelId('anthropic', id),
    })
  }
  const key = process.env.ANTHROPIC_API_KEY?.trim()
  if (key) {
    routes.push({
      via: 'direct',
      url: 'https://api.anthropic.com/v1/messages',
      headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': ANTHROPIC_VERSION },
      model: (id) => id,
    })
  }
  return routes
}

/** xAI Grok chat-completions routes, gateway first. Empty when nothing is configured. */
export function grokRoutes(): Route[] {
  const routes: Route[] = []
  const token = gatewayToken()
  if (token) {
    routes.push({
      via: 'gateway',
      url: `${GATEWAY_BASE_URL}/v1/chat/completions`,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      model: (id) => gatewayModelId('xai', id),
    })
  }
  const key = process.env.XAI_API_KEY?.trim()
  if (key) {
    const base = (process.env.GROK_BASE_URL?.trim() || 'https://api.x.ai/v1').replace(/\/$/, '')
    routes.push({
      via: 'direct',
      url: `${base}/chat/completions`,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      model: (id) => id,
    })
  }
  return routes
}

/**
 * POST `body` (with `model` mapped per route) to the first usable route. A
 * gateway refusal (401/402/403) falls through to the next route and trips the
 * breaker; any other response — success or failure — is returned to the caller.
 * Network errors throw, as fetch does.
 */
export async function routedFetch(
  routes: Route[],
  model: string,
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<Response> {
  if (!routes.length) throw new Error('No provider route configured')
  // While the breaker is tripped, skip the gateway — but only if something else can serve.
  const hasDirect = routes.some((r) => r.via !== 'gateway')
  const usable = hasDirect && Date.now() < gatewayRefusedUntil ? routes.filter((r) => r.via !== 'gateway') : routes

  let res: Response | undefined
  for (const [i, route] of usable.entries()) {
    res = await fetch(route.url, {
      method: 'POST',
      headers: route.headers,
      body: JSON.stringify({ ...body, model: route.model(model) }),
      signal,
    })
    const more = i < usable.length - 1
    if (route.via === 'gateway' && GATEWAY_REFUSALS.has(res.status) && more) {
      gatewayRefusedUntil = Date.now() + GATEWAY_COOLDOWN_MS
      const detail = await res.text().catch(() => '')
      console.warn(
        `[gateway] refused ${res.status}; using the direct provider for ${GATEWAY_COOLDOWN_MS / 60_000} min: ${detail.slice(0, 200)}`,
      )
      continue
    }
    return res
  }
  return res as Response
}

/** Test hook: clear the refusal breaker. */
export function resetGatewayBreaker(): void {
  gatewayRefusedUntil = 0
}
