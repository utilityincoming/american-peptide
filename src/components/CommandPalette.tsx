'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import { Search } from 'lucide-react'
import { loadSearchIndex } from '@/lib/search-index-client'

// The dialog and its search index (slim catalog cards from /api/search-index)
// load on first open, or on hover/focus of the search button, instead of with
// every page: this shell, mounted in the site header, holds only the triggers
// and shortcuts.
const loadDialog = () => import('./CommandPaletteDialog')
const CommandPaletteDialog = dynamic(loadDialog, { ssr: false })

/** Start fetching the dialog when the visitor signals intent (hover, focus, touch). */
const prefetchDialog = () => {
  void loadDialog()
  void loadSearchIndex()
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  // The element focused before the dialog opened gets focus back on close
  // (WCAG 2.4.3); the dialog unmounts, so the browser would drop it to <body>.
  const opener = useRef<HTMLElement | null>(null)
  const openPalette = useCallback(() => {
    const el = document.activeElement
    opener.current = el instanceof HTMLElement && el !== document.body ? el : null
    setOpen(true)
  }, [])
  const closePalette = useCallback(() => {
    setOpen(false)
    const el = opener.current
    opener.current = null
    if (el?.isConnected) requestAnimationFrame(() => el.focus())
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const field = document.querySelector<HTMLInputElement>('#home-search:not([data-away])')
        if (open) closePalette()
        else if (field) {
          field.focus()
          field.select()
        } else openPalette()
        return
      }
      if (e.key === '/' && !open) {
        const target = e.target as HTMLElement | null
        const tag = target?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable)
          return
        e.preventDefault()
        openPalette()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, openPalette, closePalette])

  return (
    <>
      <SearchTrigger onOpen={openPalette} />
      {open && <CommandPaletteDialog onClose={closePalette} />}
    </>
  )
}

const noopSubscribe = () => () => {}

function SearchTrigger({ onOpen }: { onOpen: () => void }) {
  const isMac = useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent || navigator.platform || ''),
    () => false,
  )

  return (
    <button type="button" className="home-search-trigger inline-flex size-9 items-center justify-center rounded-full border border-hairline text-ink"
      onClick={onOpen} onPointerEnter={prefetchDialog} onFocus={prefetchDialog}
      aria-label="Open site search" aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}>
      <Search className="size-4" />
    </button>
  )
}
