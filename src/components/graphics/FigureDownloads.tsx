'use client'

import { useRef, useState, type ReactNode } from 'react'

export default function FigureDownloads({ name, label, children, portrait = false, assetUrl }: {
  name: string
  label: string
  children: ReactNode
  portrait?: boolean
  assetUrl?: string
}) {
  const source = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)

  async function save(format: 'svg' | 'png') {
    setError(false)
    try {
      const { saveFigure } = await import('./saveFigure')
      if (source.current) await saveFigure(source.current, format, name, portrait, assetUrl)
    } catch {
      setError(true)
    }
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 text-small ${portrait ? 'pb-2' : 'mt-3 border-t border-hairline pt-2'}`}>
      <div hidden={!portrait} className={portrait ? 'w-full' : undefined} ref={source} data-download={name}>{children}</div>
      <span className="mr-auto min-w-24 flex-1 text-sm font-medium text-ink-muted print:hidden">Download {label}</span>{' '}
      {(['svg', 'png'] as const).map(format => (
        <button key={format} type="button" onClick={() => save(format)}
          aria-label={`Download ${label} as ${format.toUpperCase()}`}
          className="print:hidden min-h-11 rounded-sm border border-hairline px-3 font-semibold text-accent hover:border-accent">
          {format.toUpperCase()}
        </button>
      ))}
      {error && <p role="alert" className="w-full">Could not download the figure. Try again or choose the other format.</p>}
    </div>
  )
}
