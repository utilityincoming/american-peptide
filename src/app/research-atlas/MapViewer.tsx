import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Download, Minus, Plus, X } from 'lucide-react'
import { MapLegend } from '@/components/graphics/MapLegend'
import type { AnyMapIdentity } from '@/lib/map-summary'

export function MapViewer({ entry, onClose, monograph }: { entry: AnyMapIdentity; onClose: () => void; monograph?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [downloadError, setDownloadError] = useState(false)
  const asset = entry.path + '-map.svg'
  const name = entry.slug + '-map'

  async function savePng() {
    setDownloadError(false)
    try {
      const { saveFigure } = await import('@/components/graphics/saveFigure')
      if (viewport.current) await saveFigure(viewport.current, 'png', name, true, asset)
    } catch {
      setDownloadError(true)
    }
  }

  useEffect(() => { dialog.current?.showModal() }, [])

  function resize(next: number) {
    const el = viewport.current!
    const x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth
    const y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight
    setZoom(next)
    requestAnimationFrame(() => {
      el.scrollTo(el.scrollWidth * x - el.clientWidth / 2, el.scrollHeight * y - el.clientHeight / 2)
    })
  }

  return (
    <dialog ref={dialog} aria-label="Molecular map detail" onClose={onClose}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(96vw,1000px)] overscroll-contain rounded-lg border border-hairline bg-panel text-ink backdrop:bg-black/70">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div>
          {entry.cid === null
            ? <a className="reference-label hover:underline" href={'https://pubchem.ncbi.nlm.nih.gov/substance/' + entry.substance}>CID pending · SID {entry.substance} ↗</a>
            : <a className="reference-label hover:underline" href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + entry.cid}>PubChem CID {entry.cid} ↗</a>}
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">{entry.name}</h2>
        </div>
        <button aria-label="Close map" className="reference-link" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </div>
      <div className="bg-[#fffcf4]">
        <div ref={viewport} tabIndex={0} role="region" aria-label="Enlarged structure"
          className="mx-auto aspect-[420/280] w-full max-w-[72dvh] overflow-auto overscroll-contain focus-visible:-outline-offset-4">
          <div className="relative aspect-[420/280] overflow-hidden" style={{ width: zoom * 100 + '%' }}>
            <Image src={asset} width={420} height={540} unoptimized alt={`Molecular map of ${entry.name}, ${entry.cid === null ? 'drawn from ' + entry.drawnFrom : 'PubChem CID ' + entry.cid}`} className="absolute -top-[35.714%] w-full" />
          </div>
        </div>
      </div>
      <MapLegend formula={entry.formula} />
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
        <div>
          <strong>{entry.mass} Da</strong>
          <p className="font-scientific text-sm break-all">{entry.formula}</p>
        </div>
        <div className="flex gap-1">
          <button className="reference-link disabled:opacity-40" disabled={zoom === 1} aria-label="Zoom out" onClick={() => resize(zoom - 0.5)}><Minus size={16} /></button>
          <button className="reference-link tabular-nums" aria-label="Reset zoom" onClick={() => resize(1)}>{zoom * 100}%</button>
          <button className="reference-link disabled:opacity-40" disabled={zoom === 5} aria-label="Zoom in" onClick={() => resize(zoom + 0.5)}><Plus size={16} /></button>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={asset} download={`americanpeptide-${name}.svg`} className="reference-button"><Download size={16} /> Save SVG</a>
          <button onClick={savePng} className="reference-button"><Download size={16} /> Save PNG</button>
        </div>
        {downloadError && <p role="alert" className="text-sm">Could not save the PNG. Try the SVG instead.</p>}
      </div>
      <div className="border-t border-hairline px-4 py-3 text-sm sm:px-6">
        {!monograph && <Link href={'/catalog/' + entry.slug} className="font-semibold text-accent hover:underline">View {entry.name} monograph →</Link>}
        <p className="mt-2 text-ink-muted">
          {entry.slug === 'ghk-cu' && 'Anion map with dashed copper contacts. Formula and mass refer to the neutral form. '}
          Heavy atoms only. Bond order and stereochemistry omitted. Research use only.
        </p>
      </div>
    </dialog>
  )
}
