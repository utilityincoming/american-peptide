// Google Analytics 4 without an inline script. gtag.js reads commands from
// window.dataLayer, and only accepts `arguments` objects (not arrays), so gtag()
// below pushes its own `arguments`, the same as Google's snippet. Setting the
// queue up from JavaScript instead of an inline <script> keeps GA working under
// the nonce CSP (src/lib/csp.ts), which allows no inline script it didn't stamp.

type DataLayerWindow = Window & { dataLayer?: unknown[] }

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the signature; the body forwards `arguments`
export function gtag(..._args: unknown[]): void {
  const w = window as DataLayerWindow
  w.dataLayer = w.dataLayer || []
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments)
}

/** Queue GA4's bootstrap commands; gtag.js runs them whenever it loads. */
export function initGA(gaId: string): void {
  gtag('js', new Date())
  gtag('config', gaId)
}

/** Send an event once GA is configured (drop-in for @next/third-parties' sendGAEvent). */
export function sendGAEvent(...args: unknown[]): void {
  if (!(window as DataLayerWindow).dataLayer) return
  gtag(...args)
}
