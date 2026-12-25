// Cloudflare Turnstile server verification. Completely dormant unless a secret
// is configured; no key means no token requirement and no upstream call.
export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!secret) return true
  if (!token) return false

  for (const attempt of [0, 1]) {
    try {
      const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret, response: token, remoteip: ip }),
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
      })
      if (!response.ok) {
        if (attempt === 0 && response.status >= 500) continue
        return false
      }
      const data = await response.json() as { success?: unknown }
      return data.success === true
    } catch {
      if (attempt === 1) return false
    }
  }
  return false
}
