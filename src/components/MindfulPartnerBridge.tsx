'use client'

import { useEffect, useRef, useState } from 'react'
import { handoffUrl, partnerCode, partnerRoute, type PartnerSurface } from '@/config/partnerRoutes'
import { trackHandoff } from '@/lib/handoffAnalytics'

import { IS_APP_BUILD } from '@/lib/platform'

interface Props {
  variant: PartnerSurface
  slug?: string
  compoundName?: string
  vialSize?: number
  /** Ruled entry for the compound-page sidebar instead of the boxed well. */
  ruled?: boolean
}

export default function MindfulPartnerBridge(props: Props) {
  return IS_APP_BUILD ? null : <PartnerCard {...props} />
}

function PartnerCard({ variant, slug, compoundName, vialSize, ruled }: Props) {
  const card = useRef<HTMLElement>(null)
  const [online, setOnline] = useState(true)
  const [notice, setNotice] = useState('')
  const route = partnerRoute(slug)
  const compound = route.inPartnerCatalog ? compoundName : undefined
  const archive = variant === 'coa-decoder'

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  useEffect(() => {
    if (!card.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= 0.5)) {
        trackHandoff('partner_card_viewed', variant, slug)
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    observer.observe(card.current)
    return () => observer.disconnect()
  }, [variant, slug])

  async function copy() {
    try {
      await navigator.clipboard.writeText(partnerCode)
      setNotice('✓ Code copied.')
      trackHandoff('partner_code_copied', variant, slug)
    } catch {
      setNotice('Select the code to copy it manually.')
    }
  }

  const action = archive ? 'Compare public COAs' : compound
    ? `View ${route.coaVerified ? 'verified ' : ''}${compound} supply` : 'Browse the partner catalog'
  return (
    <aside ref={card} aria-label="Amino Club research partner" className={ruled ? 'grid gap-3 border-t-2 border-ink pt-3 text-small text-ink tabular-nums' : 'bench-well my-4 grid gap-3 p-4 text-small text-ink tabular-nums'}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {ruled ? <strong className="text-small font-semibold uppercase tracking-[0.14em]">Partner · Amino Club</strong> : <strong>Amino Club</strong>}
        <details className="text-small text-ink-muted">
          <summary className="cursor-pointer py-3 underline">Partner disclosure</summary>
          <p className="mt-1 max-w-xs">American Peptide may earn a commission when you use this link or code.</p>
        </details>
      </div>
      <p>{archive ? 'Compare the lot identifier, test method, and reported purity with certificates in the partner archive.'
        : variant === 'calculator' && vialSize ? `Working with a ${vialSize} mg vial? Check available sizes and the lot-specific COA at Amino Club.`
        : 'Match the vial lot to its third-party certificate and review the reported purity before sourcing.'}</p>
      <div className={ruled ? 'flex flex-col items-start' : 'flex flex-wrap items-center gap-3'}>
        {online ? <a className={ruled ? 'inline-flex min-h-11 items-center font-semibold text-accent underline' : 'font-semibold text-accent underline'} href={handoffUrl(variant, slug)}
          target="_blank" rel="sponsored noopener noreferrer" onClick={() => trackHandoff('partner_redirect_clicked', variant, slug)}>
          {action} <span aria-hidden="true">↗</span>
        </a> : <span>Offline. Reconnect to open Amino Club.</span>}
        <button type="button" onClick={copy} className={ruled ? 'min-h-11 text-left underline decoration-hairline underline-offset-4 hover:decoration-current' : 'min-h-11 rounded-sm border border-hairline px-3 py-1.5'}>
          Copy code: <span className="select-all font-scientific">{partnerCode}</span>
        </button>
        <span role="status" className="text-small">{notice}</span>
      </div>
      <small className="text-ink-muted">Research &amp; Educational Use Only</small>
    </aside>
  )
}
