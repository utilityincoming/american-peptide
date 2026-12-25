// Invisible Turnstile, loaded only for a configured site's second question.
// With no public site key this is a total no-op: no script, container, or fetch.
interface TurnstileApi {
  render: (container: HTMLElement, options: { sitekey: string; size: 'invisible'; callback: (token: string) => void; 'error-callback': () => void }) => string
  execute: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window { turnstile?: TurnstileApi }
}

export async function turnstileToken(): Promise<string | null> {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
  if (!siteKey || typeof window === 'undefined') return null

  if (!window.turnstile) {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('Turnstile timed out')), 15_000)
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      script.onload = () => {
        clearTimeout(timer)
        resolve()
      }
      script.onerror = () => {
        clearTimeout(timer)
        reject(new Error('Turnstile unavailable'))
      }
      document.head.appendChild(script)
    })
  }

  return new Promise<string>((resolve, reject) => {
    // Offscreen and aria-hidden: verification never renders a widget or an
    // interstitial in the research UI.
    const container = document.createElement('div')
    container.setAttribute('aria-hidden', 'true')
    container.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none'
    document.body.appendChild(container)
    let settled = false
    let widgetId: string | undefined
    const finish = (error: Error | null, token?: string) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        if (widgetId) window.turnstile?.remove(widgetId)
      } catch {
        // Cleanup must never prevent promise settlement.
      }
      try {
        container.remove()
      } catch {
        // The offscreen container may already be detached.
      }
      if (error) reject(error)
      else resolve(token as string)
    }
    const timer = window.setTimeout(() => finish(new Error('Turnstile timed out')), 15_000)
    try {
      widgetId = window.turnstile!.render(container, {
        sitekey: siteKey,
        size: 'invisible',
        callback: (token) => finish(null, token),
        'error-callback': () => finish(new Error('Turnstile unavailable')),
      })
      window.turnstile!.execute(widgetId)
    } catch (error) {
      finish(error instanceof Error ? error : new Error('Turnstile unavailable'))
    }
  })
}
