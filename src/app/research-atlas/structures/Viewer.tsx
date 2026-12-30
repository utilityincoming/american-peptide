'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import CopyComparison from '@/components/CopyComparison'
import { mapHref } from '@/lib/map-comparison'
import { pushAtlasView, useAtlasSearch } from '../use-atlas-search'
import { connected, pairHref, selectedPair, type Entry, type Point, type Trace } from './models'
import { frame, project } from './projection'

type Model = Entry & {
  name: string
  citation: { label: string; href: string }
  trace: Trace | null
  targets: string[]
}

const initial = { yaw: 25, tilt: 0 }
const colors = ['#68e0ca', '#ffab85']

function drawing(points: ReturnType<typeof project>[], residues: Point[]) {
  return points.map((p, i) => (i && connected(residues[i - 1], residues[i]) ? 'L' : 'M') + p.x + ' ' + p.y).join(' ')
}

export default function Viewer({ models }: { models: Model[] }) {
  const indexes = selectedPair(useAtlasSearch())
  const pair = indexes.map(i => models[i])
  const ids = pair.map(m => m.slug)
  const [angle, setAngle] = useState(initial)
  const [isolated, setIsolated] = useState(false)
  const drag = useRef<{ id: number; x: number; y: number; yaw: number; tilt: number } | null>(null)
  const views = pair.map(m => m.trace && frame(m.trace, isolated))
  const scale = 144 / Math.max(1, ...views.map(v => v?.radius ?? 0))
  const href = pairHref(ids)
  const targets = Array.from(new Set(pair.flatMap(m => m.targets)))
  const rotate = (v: [number, number, number]) => project(v, angle.yaw, angle.tilt, scale)

  function change(lane: number, slug: string) {
    const selected = models.find(m => m.slug === slug)
    if (!selected) return
    const next = ids[1 - lane] === selected.slug
      ? [...ids].reverse()
      : ids.map((id, i) => i === lane ? selected.slug : id)
    pushAtlasView(pairHref(next))
  }

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-hairline py-2 text-sm">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={isolated} onChange={e => setIsolated(e.target.checked)} />
          Peptide only
        </label>
        <button type="button" className="min-h-11 font-medium text-accent hover:underline"
          onClick={() => { setAngle(initial); setIsolated(false) }}>Reset view</button>
        <div className="text-accent sm:ml-auto"><CopyComparison key={href} href={href} subject="structure comparison" /></div>
      </div>
      <div className="my-4 grid gap-4 md:grid-cols-2">
        {pair.map((model, lane) => {
          const view = views[lane]
          const peptide = view?.peptide.map(rotate) ?? []
          const receptor = view?.receptor.map(rotate) ?? []
          const color = colors[lane]
          return (
            <section key={lane} className="min-w-0 overflow-hidden rounded-xl border border-hairline bg-panel">
              <label className="flex items-center gap-3 p-3">
                <span className="grid size-8 place-items-center rounded-full text-sm font-semibold text-[#081928]" style={{ background: color }}>{lane ? 'B' : 'A'}</span>
                <span className="sr-only">Peptide</span>
                <select className="min-h-11 min-w-0 flex-1 rounded-md border border-hairline-strong bg-surface px-2 text-base font-medium"
                  value={model.slug} onChange={e => change(lane, e.target.value)}>
                  {models.map(m => <option key={m.slug} value={m.slug}>{m.name}</option>)}
                </select>
              </label>
              <div className="bg-[#071a2a] text-[#edf6fe]">
                {model.trace && view ? (
                  <svg viewBox="0 0 400 340" role="img" aria-label={model.name + (isolated ? ' peptide backbone' : ' bound to GLP-1R') + ', PDB ' + model.pdb}
                    className="mx-auto block w-full max-w-[460px] cursor-grab touch-pan-y select-none active:cursor-grabbing"
                    onPointerDown={e => {
                      if (!e.isPrimary || e.button !== 0) return
                      e.currentTarget.setPointerCapture(e.pointerId)
                      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ...angle }
                    }}
                    onLostPointerCapture={() => { drag.current = null }}
                    onPointerMove={e => {
                      const start = drag.current
                      if (start?.id !== e.pointerId) return
                      const yaw = start.yaw + Math.round(e.clientX - start.x)
                      const tilt = Math.round(start.tilt + e.clientY - start.y)
                      setAngle({ yaw: ((yaw % 360) + 360) % 360, tilt: Math.min(90, Math.max(-90, tilt)) })
                    }}>
                    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                      {!isolated && <path d={drawing(receptor, model.trace.receptor)} stroke="#9fbace" opacity=".58" strokeWidth="2.4" />}
                      <path d={drawing(peptide, model.trace.peptide)} stroke="#071a2a" strokeWidth="7" />
                      <path d={drawing(peptide, model.trace.peptide)} stroke={color} strokeWidth="3" />
                    </g>
                    {peptide.map((p, i) => ({ ...p, i })).sort((a,b) => a.z - b.z).map(p => (
                      <circle key={p.i} cx={p.x} cy={p.y} r={(isolated ? 6 : 4) + p.z / view.radius} fill={color}
                        opacity={0.78 + 0.21 * p.z / view.radius} stroke="#071a2a" strokeWidth=".8">
                        <title>{model.name} · P{model.trace?.peptide[p.i][3]}</title>
                      </circle>
                    ))}
                    <path d={'M18 311v6m0 -3h' + scale * 10 + 'v-3v6'} stroke="currentColor" fill="none" />
                    <text x="18" y="302" fontSize="12" fill="currentColor">10 Å</text>
                    <text x="382" y="317" fontSize="13" textAnchor="end" fill="currentColor">{peptide.length} peptide Cα</text>
                  </svg>
                ) : (
                  <p className="grid aspect-[400/340] place-items-center p-6 text-center">Coordinates unavailable. Open the deposited model below.</p>
                )}
              </div>
              <div className="flex flex-wrap justify-between gap-2 p-4 text-sm">
                <a className="reference-link" href={'https://www.rcsb.org/structure/' + model.pdb}>PDB {model.pdb} ↗</a>
                <span className="text-ink-muted">Cryo-EM · {model.resolution} Å</span>
                <Link href={'/catalog/' + model.slug} className="reference-link">{model.name} profile →</Link>
              </div>
            </section>
          )
        })}
      </div>
      <div className="grid items-center gap-3 text-sm sm:grid-cols-3">
        <p className="text-ink-muted">Drag either model or rotate both with the sliders.</p>
        <label className="flex min-h-11 items-center gap-3">Rotate
          <input className="min-w-0 flex-1" type="range" min="0" max="359" value={angle.yaw} aria-valuetext={angle.yaw + ' degrees'}
            onChange={e => setAngle({ ...angle, yaw: Number(e.target.value) })} />
        </label>
        <label className="flex min-h-11 items-center gap-3">Tilt
          <input className="min-w-0 flex-1" type="range" min="-90" max="90" value={angle.tilt} aria-valuetext={angle.tilt + ' degrees'}
            onChange={e => setAngle({ ...angle, tilt: Number(e.target.value) })} />
        </label>
      </div>
      <section className="mt-7">
        <h2 className="font-serif text-3xl">Receptor targets</h2>
        <p className="my-3 text-sm leading-relaxed text-ink-muted">Only GLP-1R appears in these complexes. The table shows the broader target list from each profile.</p>
        <table className="w-full table-fixed text-center text-xs sm:text-sm">
          <thead><tr><th scope="col" className="w-[36%] py-3 text-left">Peptide</th>
            {targets.map(target => <th key={target} scope="col">{target}</th>)}</tr></thead>
          <tbody>{pair.map((m, i) => (
            <tr key={m.slug} className="border-y border-hairline">
              <th scope="row" className="py-3 text-left wrap-anywhere">{m.name}
                <a className="reference-link mt-1 block font-normal" href={m.citation.href}>{m.citation.label} ↗</a>
              </th>
              {targets.map(t => <td key={t}>{m.targets.includes(t)
                ? <span className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-[#081928]" style={{ background: colors[i] }}>Listed</span>
                : 'Unlisted'}</td>)}
            </tr>
          ))}</tbody>
        </table>
        <Link href={mapHref(ids)} className="reference-link mt-4 inline-flex min-h-11 items-center">Compare these molecular maps →</Link>
      </section>
    </>
  )
}
