import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Loads agent-pass after STRIPE_SECRET_KEY is set. The module reads that key
// once at import, and the suite must not call Stripe.

const SESSION = 'cs_test_paidpass01'
const ORIGIN = 'https://americanpeptide.com'

function paidSession(overrides: Record<string, unknown> = {}) {
  return {
    id: SESSION,
    mode: 'payment',
    currency: 'usd',
    amount_total: 1500,
    payment_status: 'paid',
    created: Math.floor(Date.now() / 1000),
    success_url: `${ORIGIN}/research/pass?session_id={CHECKOUT_SESSION_ID}`,
    ...overrides,
  }
}

describe('Research Pass checkout claim', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_claim')
    vi.stubEnv('AGENT_PASS_PRICE_CENTS', '1500')
    vi.stubEnv('AGENT_PASS_DAYS', '30')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  async function load(body: unknown, status = 200) {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const mod = await import('./agent-pass')
    return { ...mod, fetchMock }
  }

  it('creates a hosted session with the Checkout Studio parameters and the real pass price', async () => {
    const { createCheckout, fetchMock } = await load({ url: 'https://checkout.stripe.com/c/pay/cs_test' })
    const url = await createCheckout(ORIGIN)
    expect(url).toBe('https://checkout.stripe.com/c/pay/cs_test')

    const init = fetchMock.mock.calls[0][1]
    expect(new Headers(init?.headers).get('Stripe-Version')).toBe('2026-09-30.endive')
    expect(init?.body).toEqual(expect.any(String))
    const params = new URLSearchParams(String(init?.body))
    expect(params.get('ui_mode')).toBe('hosted_page')
    expect(params.get('mode')).toBe('payment')
    expect(params.get('billing_address_collection')).toBe('auto')
    expect(params.get('phone_number_collection[enabled]')).toBe('false')
    expect(params.get('automatic_tax[enabled]')).toBe('false')
    expect(params.get('allow_promotion_codes')).toBe('false')
    expect(params.get('submit_type')).toBe('auto')
    expect(params.get('saved_payment_method_options[payment_method_save]')).toBeNull()
    expect(params.get('integration_identifier')).toBe('hosted_mobile_app_0001')
    expect(params.get('origin_context')).toBe('mobile_app')
    expect(params.get('payment_method_collection')).toBeNull()
    expect(params.get('metadata[product]')).toBeNull()
    expect(params.get('success_url')).toBe(`${ORIGIN}/research/pass?session_id={CHECKOUT_SESSION_ID}`)
    expect(params.get('cancel_url')).toBe(`${ORIGIN}/research/pass`)
    expect(params.get('line_items[0][price_data][currency]')).toBe('usd')
    expect(params.get('line_items[0][price_data][unit_amount]')).toBe('1500')
    expect(params.get('line_items[0][quantity]')).toBe('1')
  })

  it('grants a pass for a paid Research Pass session that has no metadata', async () => {
    const { claimSession, lookupPass } = await load(paidSession())
    const result = await claimSession(SESSION)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.code).toMatch(/^APP-[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}$/)
    expect((await lookupPass(result.code))?.expiresAt).toBe(result.expiresAt)
  })

  it('still claims a session paid at the previous $29.99 price', async () => {
    const { claimSession } = await load(paidSession({ amount_total: 2999 }))
    expect((await claimSession(SESSION)).ok).toBe(true)
  })

  it('accepts the success URL after Stripe substitutes the session id', async () => {
    const { claimSession } = await load(
      paidSession({ success_url: `${ORIGIN}/research/pass?session_id=${SESSION}` }),
    )
    const result = await claimSession(SESSION)
    expect(result.ok).toBe(true)
  })

  it('does not grant a pass for a different paid Checkout Session', async () => {
    const other = 'cs_test_otherprod1'
    const { claimSession, lookupPass, codeForSession } = await load(
      paidSession({
        id: other,
        amount_total: 500,
        success_url: `${ORIGIN}/catalog?session_id=${other}`,
      }),
    )
    expect(await claimSession(other)).toEqual({ ok: false, reason: 'invalid' })
    expect(await lookupPass(codeForSession(other))).toBeNull()
  })

  it('refuses an unpaid Research Pass session', async () => {
    const { claimSession } = await load(paidSession({ payment_status: 'unpaid' }))
    expect(await claimSession(SESSION)).toEqual({ ok: false, reason: 'unpaid' })
  })

  it('refuses a session whose pass term has already elapsed', async () => {
    const created = Math.floor(Date.now() / 1000) - 40 * 86_400
    const id = 'cs_test_expiredpass01'
    const { claimSession } = await load(paidSession({ id, created }))
    expect(await claimSession(id)).toEqual({ ok: false, reason: 'expired' })
  })

  it('maps Stripe 404 and 500 to invalid and unavailable', async () => {
    const missing = await load({ error: { message: 'missing' } }, 404)
    expect(await missing.claimSession(SESSION)).toEqual({ ok: false, reason: 'invalid' })

    vi.resetModules()
    const down = await load({ error: { message: 'down' } }, 500)
    expect(await down.claimSession(SESSION)).toEqual({ ok: false, reason: 'unavailable' })
  })

  it('disables production sales without durable storage', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const { createCheckout, passSalesEnabled, fetchMock } = await load({})
    expect(passSalesEnabled).toBe(false)
    expect(await createCheckout(ORIGIN)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('honors the purchased terms and code after configuration changes', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.test')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'redis-test-token')
    vi.stubEnv('AGENT_PASS_CODE_SECRET', 'stable-test-secret')
    vi.stubEnv('AGENT_PASS_PRICE_CENTS', '1799')
    vi.stubEnv('AGENT_PASS_DAYS', '7')

    const id = 'cs_test_durablepass01'
    const session = paidSession({ id, amount_total: 1799 })
    const store = new Map<string, string>()
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (url === 'https://redis.example.test') {
        const [command, key, value] = JSON.parse(String(init?.body)) as string[]
        if (command === 'GET') return Response.json({ result: store.get(key) ?? null })
        if (command === 'SET') {
          store.set(key, value)
          return Response.json({ result: 'OK' })
        }
      }
      return Response.json(init?.method === 'POST'
        ? { id, url: 'https://checkout.stripe.com/c/pay/cs_test' }
        : session)
    }))

    const original = await import('./agent-pass')
    expect(await original.createCheckout(ORIGIN)).toBe('https://checkout.stripe.com/c/pay/cs_test')

    vi.resetModules()
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_rotated')
    vi.stubEnv('AGENT_PASS_PRICE_CENTS', '2500')
    vi.stubEnv('AGENT_PASS_DAYS', '30')
    const current = await import('./agent-pass')
    const claimed = await current.claimSession(id)
    expect(claimed).toEqual({
      ok: true,
      code: current.codeForSession(id, 'stable-test-secret'),
      expiresAt: new Date((session.created + 7 * 86_400) * 1000).toISOString(),
    })
  })

  it('does not call Stripe for a malformed session id', async () => {
    const { claimSession, fetchMock } = await load(paidSession())
    expect(await claimSession('not-a-session')).toEqual({ ok: false, reason: 'invalid' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
