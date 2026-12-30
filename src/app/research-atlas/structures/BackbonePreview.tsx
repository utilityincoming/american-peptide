'use client'

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useTrace } from './use-trace'
import type { Entry } from './models'

const Preview = lazy(() => import('./PreviewDrawing'))

export default function BackbonePreview({ pdb, label, compact = false }: { pdb: Entry['pdb']; label: string; compact?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const element = box.current
    if (!element || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(rows => {
      if (rows.some(row => row.isIntersecting)) {
        setVisible(true)
        observer.disconnect()
      }
    }, { rootMargin: '240px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const { trace, retry } = useTrace(pdb, visible)
  const placeholder = (
    <div ref={box} className="rounded-md bg-[#071a2a] p-3 text-center text-sm text-[#edf6fe]">
      {!compact && <p>{label}</p>}
      <div className={'mx-auto grid aspect-[400/320] w-full place-items-center ' + (compact ? 'max-w-52' : 'max-w-80')}>
        {trace === null ? <p role="status">Preview unavailable. Open the PDB record or try again.</p>
          : visible && <p role="status">Loading {pdb}…</p>}
      </div>
      <div className="grid min-h-16 place-items-center">
        {(!visible || trace === null) && (
          <button type="button" className="min-h-11 underline" onClick={() => { setVisible(true); retry() }}>
            {trace === null ? 'Retry ' : 'Load '}{pdb} preview
          </button>
        )}
      </div>
    </div>
  )
  if (!trace) return placeholder
  return <Suspense fallback={placeholder}><Preview trace={trace} label={label} compact={compact} /></Suspense>
}
