'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { FlaskConical, X } from 'lucide-react'
import {
  ensureResearchAck,
  hasAcked,
  registerPresenter,
  setAcked,
  subscribe,
} from '@/lib/research-ack'

const TITLE = 'Research & educational use only'

function DisclaimerBody() {
  return (
    <>
      <p>
        AmericanPeptide.com is a computational research and educational
        reference. It is <span className="text-ink-muted">not a medical device</span>{' '}
        and does not provide medical advice, diagnosis, treatment, dosing
        protocols, or an offer to sell any compound.
      </p>
      <p>
        All content — including chemistry data, calculators, and AI-generated
        output — is for informational purposes and requires independent
        validation. Consult a qualified professional and comply with applicable
        laws before any experimental use.
      </p>
    </>
  )
}

/**
 * Renders two surfaces for the research-use disclaimer and wires the shared
 * acknowledgment (see src/lib/research-ack.ts):
 *
 *  1. A slim, non-blocking, dismissible banner for first-time visitors. It never
 *     covers the page or locks scroll, so the viewer sees real content first.
 *  2. A blocking modal raised on demand the first time a viewer starts a
 *     research action (AI chat, peptide analysis) without having acknowledged.
 *
 * Returning visitors who already acknowledged see neither. The banner is
 * server-rendered so first-time visitors get it with the first paint rather
 * than after hydration (it was the largest late-painting element on lighter
 * pages). For visitors who already acknowledged, the root layout's pre-paint
 * script sets `data-research-ack` on <html> and CSS hides the banner, and
 * after hydration it is removed. It is fixed-position, so it never shifts
 * layout either way.
 */
export default function ResearchUseGate() {
  // Ambient banner visibility: shown on the server and during hydration, then
  // follows the stored acknowledgment (and updates when it is granted).
  const showBanner = useSyncExternalStore(subscribe, () => !hasAcked(), () => true)
  // On-demand blocking modal, resolved by the awaiting research action.
  const [modal, setModal] = useState<{ resolve: (v: boolean) => void } | null>(null)
  const bannerRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLButtonElement | null>(null)

  // Reserve the rendered banner height for fixed controls, including after
  // text zoom, wrapping, or a viewport resize. The observer's first callback
  // delivers the initial size after the browser's own layout, so nothing here
  // forces a synchronous layout during hydration (costly on large pages such
  // as /catalog); the property is only rewritten when the height changes.
  useEffect(() => {
    const banner = bannerRef.current
    if (!banner) return
    const root = document.documentElement.style
    const observer = new ResizeObserver(([entry]) => {
      const height = `${Math.round(entry.borderBoxSize?.[0]?.blockSize ?? banner.offsetHeight)}px`
      if (root.getPropertyValue('--research-banner-height') !== height)
        root.setProperty('--research-banner-height', height)
    })
    observer.observe(banner)
    return () => {
      observer.disconnect()
      root.removeProperty('--research-banner-height')
    }
  }, [showBanner, modal])

  // Register the imperative presenter so research actions can raise the modal.
  useEffect(() => {
    registerPresenter(
      () =>
        new Promise<boolean>((resolve) => {
          setModal({ resolve })
        }),
    )
    return () => registerPresenter(null)
  }, [])

  // While the modal is open: lock scroll, focus the primary action, close on
  // Escape (treated as "Not now"), and restore focus to the trigger on close.
  useEffect(() => {
    if (!modal) return
    const prevOverflow = document.body.style.overflow
    const trigger = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    confirmRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        modal.resolve(false)
        setModal(null)
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
      trigger?.focus?.()
    }
  }, [modal])

  // Both the primary button and the "×" acknowledge permanently: dismissing
  // the banner is itself an acknowledgment, so it never reappears.
  const acknowledge = useCallback(() => {
    setAcked() // persists + notifies subscribers (banner hides)
  }, [])

  const confirmModal = useCallback(() => {
    acknowledge()
    modal?.resolve(true)
    setModal(null)
  }, [acknowledge, modal])

  const cancelModal = useCallback(() => {
    modal?.resolve(false)
    setModal(null)
  }, [modal])

  return (
    <>
      {showBanner && !modal && (
        <div
          ref={bannerRef}
          role="region"
          aria-label={TITLE}
          data-research-banner
          className="fixed inset-x-0 bottom-0 z-[60] bg-surface shadow-sm sm:border-t sm:border-hairline"
        >
          <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_auto] items-center h-11 gap-x-1 px-2 sm:h-auto sm:gap-x-3 sm:py-1.5 sm:flex sm:px-6">
            <p className="sr-only sm:not-sr-only min-w-0 text-small text-ink-muted sm:row-auto sm:flex-1 sm:pb-0">
              <span className="sr-only font-semibold text-ink sm:not-sr-only">{TITLE}. </span>
              A computational research &amp; educational reference — not a medical device. No medical
              advice, diagnosis, dosing, or offer to sell; AI output requires independent validation.{' '}
              <a href="/methodology" className="hidden whitespace-nowrap text-ink underline sm:inline underline-offset-2">
                Our methodology
              </a>
            </p>
            <span aria-hidden="true" className="text-micro font-semibold text-ink sm:hidden">{TITLE}</span>
            <button
              type="button"
              onClick={acknowledge}
              className="min-h-11 shrink-0 px-2 text-small font-semibold text-accent underline underline-offset-4"
            >
              I understand
            </button>
            <button
              type="button"
              onClick={acknowledge}
              aria-label="Dismiss notice"
              className="-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-ink-faint hover:text-ink"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="research-ack-title"
          aria-describedby="research-ack-body"
          className="fixed inset-0 z-[70] flex items-center justify-center px-4"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={cancelModal}
            className="absolute inset-0 cursor-default bg-surface-deep/80 backdrop-blur-sm"
          />

          <div className="relative w-full max-w-md overflow-hidden rounded-md border border-hairline bg-panel p-6 shadow-[0_30px_80px_rgba(0,0,0,0.5)] md:p-7">
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md border border-accent/20 bg-accent/10 text-accent">
              <FlaskConical className="h-5 w-5" strokeWidth={1.75} />
            </div>

            <h2
              id="research-ack-title"
              className="mb-3 text-h2 text-ink"
            >
              {TITLE}
            </h2>

            <div
              id="research-ack-body"
              className="space-y-3 text-small text-ink-faint"
            >
              <DisclaimerBody />
              <p className="text-ink-faint">
                Acknowledge to continue with this research tool.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <button
                ref={confirmRef}
                type="button"
                onClick={confirmModal}
                className="w-full rounded-md bg-[#7EE0B5] px-5 py-3 text-small font-semibold text-[#0E1512] transition-colors hover:bg-[#A6F0CC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7EE0B5]/60"
              >
                I understand — continue
              </button>
              <button
                type="button"
                onClick={cancelModal}
                className="w-full rounded-md px-5 py-2.5 text-small font-medium text-ink-faint transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7EE0B5]/60"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export { ensureResearchAck }
