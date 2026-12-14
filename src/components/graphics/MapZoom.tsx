'use client'

import LazyMapViewer from './LazyMapViewer'
import { useState, type ReactNode } from 'react'
import type { MapIdentity } from '@/lib/map-summary'

export default function MapZoom({ entry, children }: { entry: MapIdentity; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <a href={entry.path + '-map.svg'} aria-haspopup="dialog" aria-label={'Enlarge ' + entry.name + ' map'}
        className="relative block bg-[#fffcf4] text-[#102e4b] hover:text-[#00617c] focus-visible:-outline-offset-4"
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          setOpen(true)
        }}>
        {children}
      </a>
      {open && <LazyMapViewer entry={entry} monograph onClose={() => setOpen(false)} />}
    </>
  )
}
