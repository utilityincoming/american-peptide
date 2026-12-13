'use client'

import { useRef, useState, type ReactNode } from 'react'

async function rasterize(svg: string) {
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth * 2
  canvas.height = image.naturalHeight * 2
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas unavailable')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(), 'image/png')
  })
}

export default function FigureDownloads({ name, label, children }: {
  name: string
  label: string
  children: ReactNode
}) {
  const source = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)

  async function save(format: 'svg' | 'png') {
    setError(false)
    try {
      const figure = source.current?.querySelector('svg')
      if (!figure) throw new Error('Missing figure')
      const svg = new XMLSerializer().serializeToString(figure)
      const file = format === 'png' ? await rasterize(svg) : new Blob([svg], { type: 'image/svg+xml' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = `americanpeptide-${name}.${format}`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch {
      setError(true)
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-hairline pt-2 text-sm print:hidden">
      <div hidden ref={source}>{children}</div>
      <span className="mr-auto text-ink-muted">Download {label}</span>
      {(['svg', 'png'] as const).map(format => (
        <button key={format} type="button" onClick={() => save(format)}
          aria-label={`Download ${label} as ${format.toUpperCase()}`}
          className="min-h-11 rounded-lg border border-hairline px-3 font-semibold text-accent hover:border-accent">
          {format.toUpperCase()}
        </button>
      ))}
      {error && <p role="alert" className="w-full">Could not download the figure. Try again or choose the other format.</p>}
    </div>
  )
}
