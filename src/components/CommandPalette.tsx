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

export default function CommandPalette({ home }: { home: boolean }) {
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
      <SearchTrigger home={home} onOpen={openPalette} />
      {open && <CommandPaletteDialog onClose={closePalette} />}
    </>
  )
}

const noopSubscribe = () => () => {}

function SearchTrigger({ home, onOpen }: { home: boolean; onOpen: () => void }) {
  const isMac = useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent || navigator.platform || ''),
    () => false,
  )

  if (home) {
    return (
      <button type="button" className="home-search-trigger inline-flex size-9 items-center justify-center rounded-full border border-hairline text-ink"
        onClick={onOpen} onPointerEnter={prefetchDialog} onFocus={prefetchDialog}
        aria-label="Open site search" aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}>
        <Search className="size-4" />
      </button>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        onPointerEnter={prefetchDialog}
        onFocus={prefetchDialog}
        aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
        className="hidden items-center gap-2 rounded-lg border border-hairline bg-fill px-3 py-1.5 text-sm text-ink-subtle transition-colors hover:border-hairline-strong hover:text-ink md:inline-flex"
      >
        <Search className="h-3.5 w-3.5" />
        <span>Search…</span>{' '}
        <kbd className="ml-2 rounded border border-hairline-strong bg-fill px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>

      <button
        type="button"
        onClick={onOpen}
        onPointerDown={prefetchDialog}
        onFocus={prefetchDialog}
        aria-label="Open search"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-fill text-ink/75 transition-colors hover:bg-fill-strong hover:text-ink md:hidden"
      >
        <Search className="h-4 w-4" />
      </button>
    </>
  )
}
