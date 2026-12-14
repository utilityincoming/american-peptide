'use client'

import Image from 'next/image'
import { ArrowLeftRight, Download, Maximize2, Minus, Plus } from 'lucide-react'
import { memo, useEffect, useRef, useState } from 'react'
import { atoms, type MapIdentity } from '@/lib/map-summary'
import type { mapLayout } from '@/lib/map-layout'
import { MapViewer } from './MapViewer'
import styles from './LinkedMaps.module.css'

type Layout = ReturnType<typeof mapLayout>
type Props = {
  entries: MapIdentity[]
  pair: MapIdentity[]
  onChange: (ids: string[]) => void
}

const Graph = memo(function Graph({ layout }: { layout: Layout }) {
  return (
    <g transform={layout.transform}>
      {layout.paths.map(({ d, contact }, i) => (
        <path key={i} d={d} fill="none" stroke={contact ? 'var(--Cu)' : 'var(--bond)'}
          strokeWidth={layout.unit * 0.11} strokeDasharray={contact ? layout.unit * 0.12 : undefined} />
      ))}
      {layout.points.map(({ x, y, symbol }, i) => (
        <circle key={i} cx={x} cy={y} r={layout.unit * (symbol === 'Cu' ? 0.3 : 0.22)} fill={'var(--' + symbol + ')'} />
      ))}
    </g>
  )
})

const origin = { zoom: 1, x: 0, y: 0 }
const control = 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-sm font-medium hover:bg-wash disabled:opacity-40'

export default function LinkedMaps({ entries, pair, onChange }: Props) {
  const [a, b] = pair
  const key = a.slug + ',' + b.slug
  const [result, setResult] = useState<{ key: string; maps?: Layout[] }>()
  const [matched, setMatched] = useState(true)
  const [detail, setDetail] = useState<MapIdentity>()
  const [position, setPosition] = useState({ ...origin, key })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const { zoom, x, y } = position.key === key ? position : origin
  const maps = result?.key === key ? result.maps : undefined
  const elements = new Set((a.formula + b.formula).match(/[A-Z][a-z]?/g))
  const swap = () => onChange([b.slug, a.slug])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    import('@/lib/map-layout')
      .then(({ loadMap }) => Promise.all([loadMap(a.path, signal), loadMap(b.path, signal)]))
      .then(maps => { if (!signal.aborted) setResult({ key, maps }) })
      .catch(() => { if (!signal.aborted) setResult({ key }) })
    return () => controller.abort()
  }, [a.path, b.path, key])

  function resize(next: number) {
    setPosition({ key, zoom: next, x: x * next / zoom, y: y * next / zoom })
  }

  function pan(dx: number, dy: number) {
    const limit = (v: number, size: number) => Math.sign(v) * Math.min(Math.abs(v), size * (zoom - 1))
    setPosition(previous => ({ key, zoom, x: limit(previous.x + dx, 240), y: limit(previous.y + dy, 140) }))
  }

  return (
    <div className={styles.board + ' bg-panel'}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline p-2 sm:px-5">
        <div className="flex rounded-lg border border-hairline p-0.5">
          {['Match bond lengths', 'Fit each map'].map((label, i) => (
            <button key={label} disabled={!maps} aria-pressed={matched === !i}
              className={control + ' px-2 text-xs aria-pressed:bg-ink aria-pressed:text-surface sm:px-4 sm:text-sm'}
              onClick={() => { setMatched(!i); resize(1) }}>{label}</button>
          ))}
        </div>
        <button className={control + ' gap-2 px-3 text-accent'} aria-label="Swap compounds" onClick={swap}>
          <ArrowLeftRight size={17} /> Swap
        </button>
      </div>
      <div className="grid divide-y divide-hairline sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {pair.map((entry, i) => {
          const layout = maps?.[i]
          const scale = layout && maps ? (matched ? Math.min(maps[0].fit, maps[1].fit) : layout.fit) / layout.unit : 1
          const lane = i ? 'B' : 'A'
          return (
            <div key={lane} className="min-w-0">
              <div className="flex items-center gap-3 border-b border-hairline px-3 py-1 sm:px-5 sm:py-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-wash text-sm font-semibold text-accent">{lane}</span>
                <select aria-label={'Compound ' + lane} value={entry.slug}
                  className="min-h-11 min-w-0 flex-1 bg-panel font-serif text-xl font-medium sm:text-2xl"
                  onChange={event => {
                    const next = event.target.value
                    if (next === pair[1 - i].slug) swap()
                    else onChange(i ? [a.slug, next] : [next, b.slug])
                  }}>
                  {entries.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
                <button className={control} aria-label={'Enlarge ' + entry.name + ' map'} aria-haspopup="dialog" onClick={() => setDetail(entry)}>
                  <Maximize2 size={17} />
                </button>
              </div>
              <div className={styles.frame} data-zoomed={zoom > 1} tabIndex={zoom > 1 ? 0 : undefined}
                role="group" aria-label={entry.name + ' map viewport'}
                onKeyDown={event => {
                  const arrows: Record<string, number[]> = { ArrowUp: [0, -24], ArrowDown: [0, 24], ArrowLeft: [-24, 0], ArrowRight: [24, 0] }
                  const delta = arrows[event.key]
                  if (delta) { event.preventDefault(); pan(delta[0], delta[1]) }
                }}
                onPointerDown={event => {
                  if (zoom === 1 || !event.isPrimary) return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
                }}
                onPointerMove={event => {
                  const point = drag.current
                  if (!point || point.id !== event.pointerId || !event.currentTarget.hasPointerCapture(point.id)) return
                  const ratio = 480 / event.currentTarget.clientWidth
                  pan((event.clientX - point.x) * ratio, (event.clientY - point.y) * ratio)
                  point.x = event.clientX
                  point.y = event.clientY
                }}
                onLostPointerCapture={() => { drag.current = null }}>
                {layout ? (
                  <svg viewBox="0 0 480 280" role="img" aria-label={entry.name + ' heavy atom map'}>
                    <g transform={`translate(${240 + x} ${140 + y}) scale(${scale * zoom})`}>
                      <Graph layout={layout} />
                    </g>
                  </svg>
                ) : (
                  <Image unoptimized src={entry.path + '-map.svg'} width={420} height={540} alt={entry.name + ' heavy atom map'} className="absolute top-1/2 w-full -translate-y-1/2" />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-hairline px-3 text-xs sm:px-5 sm:text-sm">
                <strong>{entry.mass} Da</strong>
                <a className="py-3 text-accent hover:underline" href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + entry.cid}>CID {entry.cid} ↗</a>
                <a className="inline-flex min-h-11 items-center gap-1 text-accent hover:underline" href={entry.path + '-map.svg'} download aria-label={'Save SVG for ' + entry.name}><Download size={15} /> SVG</a>
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-wash px-3 py-2 sm:px-5">
        <div className="flex flex-wrap gap-3 text-xs">
          {atoms.filter(([symbol]) => elements.has(symbol)).map(([symbol, label]) => (
            <span key={symbol} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ backgroundColor: 'var(--' + symbol + ')' }} />{label}</span>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm">
          Linked zoom
          <div className="flex rounded-lg border border-hairline bg-panel">
            <button className={control} disabled={!maps || zoom === 1} aria-label="Zoom both out" onClick={() => resize(zoom - 0.5)}><Minus size={16} /></button>
            <button className={control + ' w-16 tabular-nums'} aria-label={'Reset linked zoom · ' + zoom * 100 + '%'} onClick={() => resize(1)}>{zoom * 100}%</button>
            <button className={control} disabled={!maps || zoom === 5} aria-label="Zoom both in" onClick={() => resize(zoom + 0.5)}><Plus size={16} /></button>
          </div>
        </div>
      </div>
      <p className="px-3 py-3 text-xs leading-relaxed text-ink-muted sm:px-5" role="status">
        {!maps ? (result?.key === key ? 'Linked view unavailable. Original maps use independent scales.' : 'Loading linked maps…')
          : matched ? 'Median bond lengths match across drawings.' : 'Each map fits its own frame.'}
        {zoom > 1 && ' Drag or use the arrow keys on either map to pan both.'}
        {' '}Drawings do not represent physical dimensions. Hydrogen atoms, bond order and stereochemistry are omitted.
        {elements.has('Cu') && ' GHK-Cu shows the anion with dashed copper contacts. The mass refers to the neutral form.'}
      </p>
      {detail && <MapViewer entry={detail} onClose={() => setDetail(undefined)} />}
    </div>
  )
}
