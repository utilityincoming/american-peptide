'use client'

import Link from 'next/link'
import { ArrowLeft, X } from 'lucide-react'
import { clearProfileOrigin, useProfileOrigin } from '@/lib/profile-origin'
import { returnParam, returnTarget } from '@/lib/return-trail'
import { pushAtlasView, useAtlasSearch } from '@/app/research-atlas/use-atlas-search'

// Shown on a monograph opened from an atlas view. It names where the reader came from,
// returns them to that exact URL (pair, topic, filters) and can be dismissed. Nothing is
// rendered for a direct visit, so static monographs keep their server markup. It is docked
// to the bottom of the viewport: inserted after hydration, it must not push content down
// (layout shift), and on a phone it sits under the thumb.
export default function ReturnTrail({ name }: { name: string }) {
  const params = new URLSearchParams(useAtlasSearch())
  const origin = useProfileOrigin()
  const back = returnTarget(params.get(returnParam) ?? origin)
  if (!back) return null

  function dismiss() {
    clearProfileOrigin()
    if (!params.has(returnParam)) return
    params.delete(returnParam)
    pushAtlasView(location.pathname + (params.size ? '?' + params : '') + location.hash, true)
  }

  return (
    <div role="region" aria-label="Return to research atlas"
      className="fixed inset-x-0 bottom-[var(--research-banner-height,0px)] z-40 flex flex-wrap items-center justify-between gap-x-4 border-t border-hairline-strong bg-surface px-4 pb-[env(safe-area-inset-bottom)] text-sm shadow-md md:px-6">
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex flex-wrap items-center gap-x-1.5 text-ink-muted">
          <li className="flex items-center gap-x-1.5">
            <Link className="inline-flex min-h-11 items-center text-accent hover:underline" href="/research-atlas">Research atlas</Link>
            <span aria-hidden="true">/</span>
          </li>
          <li className="flex items-center gap-x-1.5">
            <Link className="inline-flex min-h-11 items-center text-accent hover:underline" href={back.href}>{back.label[0].toUpperCase() + back.label.slice(1)}</Link>
            <span aria-hidden="true">/</span>
          </li>
          <li><span aria-current="page" className="inline-flex min-h-11 items-center text-ink">{name}</span></li>
        </ol>
      </nav>
      <div className="flex items-center gap-1">
        <Link href={back.href} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-accent hover:underline">
          <ArrowLeft aria-hidden="true" size={16} />Back to {back.label}
        </Link>
        <button type="button" onClick={dismiss} aria-label={'Dismiss link back to ' + back.label}
          className="inline-flex size-11 items-center justify-center rounded-md text-ink-muted hover:bg-fill hover:text-ink">
          <X aria-hidden="true" size={18} />
        </button>
      </div>
    </div>
  )
}
