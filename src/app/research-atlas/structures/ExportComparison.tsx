import { useState, type RefObject } from 'react'
import type { ExportModel } from './researchExport'

const formats = {
  csv: ['Comparison CSV', 'text/csv'],
  bib: ['BibTeX', 'application/x-bibtex'],
  ris: ['RIS', 'application/x-research-info-systems'],
  svg: ['Figure SVG', 'image/svg+xml'],
} as const
type Format = keyof typeof formats

export default function ExportComparison({ pair, panels, view }: {
  pair: ExportModel[]
  panels: RefObject<HTMLDivElement | null>
  view: { yaw: number; tilt: number; zoom: number; isolated: boolean }
}) {
  const [status, setStatus] = useState('')
  const available = pair.every(m => m.trace)
  const count = new Set(pair.map(m => m.pmid)).size

  async function download(format: Format) {
    const [label, mime] = formats[format]
    const filename = 'american-peptide-' + pair.map(m => m.pdb).join('-') + '.' + format
    setStatus('Preparing ' + label + '…')
    try {
      let content: string
      if (format === 'svg') {
        if (!panels.current) throw new Error('Viewer closed')
        // Keep this click's orientation and selection even if the user moves
        // a slider while the export code is loading.
        const snapshot = panels.current.cloneNode(true) as HTMLDivElement
        const { comparisonFigure } = await import('./comparisonFigure')
        content = comparisonFigure(pair, snapshot, view)
      } else {
        const { comparisonCSV, citations } = await import('./researchExport')
        content = format === 'csv' ? '\uFEFF' + comparisonCSV(pair) : citations(pair, format)
      }
      const url = URL.createObjectURL(new Blob([content], { type: mime + ';charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 30000)
      setStatus('Download requested for ' + filename)
    } catch {
      setStatus('Could not prepare ' + label + '. Please try again.')
    }
  }

  return (
    <section aria-label="Research export" className="mt-4 border-y border-hairline py-4 text-sm">
      <h2 className="font-serif text-2xl">Export comparison</h2>
      <p className="mt-1 leading-relaxed text-ink-muted">
        {pair.map(m => m.pdb).join(' and ')} · 2 structures · {count === 1 ? '1 shared paper' : '2 primary papers'}.
        {' '}The CSV lists both deposits. BibTeX and RIS include each paper once.
      </p>
      <div className="my-2 flex flex-wrap gap-2">
        {(Object.keys(formats) as Format[]).map(format => (
          <button key={format} type="button" disabled={format === 'svg' && !available}
            className="min-h-11 rounded-md border border-hairline-strong px-3 font-medium text-accent hover:border-accent disabled:cursor-not-allowed disabled:text-ink-muted"
            onClick={() => download(format)}>{formats[format][0]}</button>
        ))}
      </div>
      <p className="leading-relaxed text-ink-muted">{available
        ? 'The SVG captures the current view, including zoom and highlights. Reset the view to fit both structures.'
        : 'The figure requires both coordinate sets. Missing coverage values are blank in the CSV.'}</p>
      <p role="status" className="wrap-anywhere">{status}</p>
    </section>
  )
}
