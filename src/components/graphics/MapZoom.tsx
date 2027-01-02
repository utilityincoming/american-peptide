'use client'

import LazyMapViewer from './LazyMapViewer'
import { useState, type CSSProperties, type ReactNode } from 'react'
import type { AnyMapIdentity } from '@/lib/map-summary'

// Preserve the server-rendered SVG but send the layout to React once,
// instead of serializing another element description for every atom.
export { MapGraph } from './MapGraph'

export default function MapZoom({ entry, children, elements }: {
  entry: AnyMapIdentity
  children: ReactNode
  elements?: { symbol: string; label: string; count: number }[]
}) {
  const [open, setOpen] = useState(false)
  const [symbol, setSymbol] = useState('')
  const selected = elements?.find(element => element.symbol === symbol)
  const style = selected && elements
    ? Object.fromEntries(elements.map(e => ['--atom-' + e.symbol, e === selected ? 1 : 0.13])) as CSSProperties
    : undefined
  return (
    <>
      <a href={entry.path + '-map.svg'} aria-haspopup="dialog" style={style}
        className="relative block hover:text-accent focus-visible:-outline-offset-4"
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          setOpen(true)
        }}>
        {children}
      </a>
      {elements && (
        <>
          <p className="reader-label" role="status">
            {entry.slug === 'ghk-cu' && 'Anion map · Neutral formula and mass. '}
            {selected
              ? selected.count + ' ' + selected.label.toLowerCase() + (selected.count === 1 ? ' atom' : ' atoms') + ' highlighted. Select again to reset.'
              : 'Select an element to highlight its atoms.'}
          </p>
          <div className="map-legend flex flex-wrap justify-center" role="group" aria-label="Highlight atoms">
            {elements.map(e => (
              <button type="button" key={e.symbol} aria-pressed={selected === e}
                onClick={() => setSymbol(selected === e ? '' : e.symbol)}>
                <span className="size-2 rounded-full" style={{ backgroundColor: 'var(--' + e.symbol + ')' }} />
                {e.label}
              </button>
            ))}
          </div>
        </>
      )}
      {open && <LazyMapViewer entry={entry} monograph onClose={() => setOpen(false)} />}
    </>
  )
}
