'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Save from '../workspace/Save'
import { atlasItem } from '../workspace/collection'
import Link from 'next/link'
import CopyComparison from '@/components/CopyComparison'
import { mapHref, mapSlugs } from '@/lib/map-comparison'
import { pushAtlasView, useAtlasSearch } from '../use-atlas-search'
import { comparisons, pairHref, selectedPair, timelinePath, type Entry } from './models'
import { useTrace } from './use-trace'
import { drawing, frame, project } from './projection'
import { cellFor, deposits, siteHref, type Site } from './fingerprint'
import ExportComparison from './ExportComparison'
import ContactFingerprint from './ContactFingerprint'

type Model = Entry & {
  name: string
  citation: { label: string; href: string }
  targets: string[]
}

const initial = { yaw: 25, tilt: 0 }
const colors = ['#68e0ca', '#ffab85']

function reveal(id: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById(id)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'start' })
  })
}

export default function Viewer({ models, sites }: { models: Model[]; sites: Site[] }) {
  const search = useAtlasSearch()
  const selected = useMemo(() => selectedPair(search).map(i => models[i]), [search, models])
  const ids = useMemo(() => selected.map(m => m.pdb), [selected])
  const left = useTrace(ids[0], true, search)
  const right = useTrace(ids[1], true, search)
  const pending = left.trace === undefined || right.trace === undefined
  const pair = useMemo(() => [
    { ...selected[0], trace: left.trace ?? null },
    { ...selected[1], trace: right.trace ?? null },
  ], [selected, left.trace, right.trace])
  const eligible = ids.every(id => deposits.some(d => d.pdb === id))
  const siteId = new URLSearchParams(search).get('site')
  const site = eligible ? sites.find(s => s.id === siteId && ids.some(id => cellFor(s, id)?.hits.length)) : undefined
  const pairUrl = pairHref(ids)
  const href = site ? pairUrl + '&site=' + site.id : pairUrl
  const compounds = pair.map(m => m.slug)
  const [zoom, setZoom] = useState(1)
  const [expanded, setExpanded] = useState(false)
  const panels = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const fullscreen = useRef<HTMLButtonElement>(null)
  const wasExpanded = useRef(false)
  useEffect(() => {
    if (expanded !== wasExpanded.current) fullscreen.current?.focus()
    wasExpanded.current = expanded
  }, [expanded])
  const [selection, setSelection] = useState<Record<string, number>>({})
  function inspect(id: string, index: number) {
    if (site) pushAtlasView(pairUrl, true)
    setSelection(previous => ({ ...previous, [id]: index }))
  }
  const [angle, setAngle] = useState(initial)
  const [ligandOnly, setIsolated] = useState(false)
  const isolated = ligandOnly && !site
  const pick = useCallback((row: Site, pdb: string) => {
    setIsolated(false)
    const next = siteHref(ids, pdb, row)
    if (next !== window.location.pathname + window.location.search) pushAtlasView(next)
    reveal('model-' + pdb)
  }, [ids])
  const drag = useRef<{ id: number; x: number; y: number; yaw: number; tilt: number } | null>(null)
  const views = useMemo(() => pair.map(m => m.trace && frame(m.trace, isolated)), [pair, isolated])
  const scale = zoom * 144 / Math.max(1, ...views.map(v => v?.radius ?? 0))
  const ruler = scale * 10 > 110 ? (scale * 5 > 110 ? 2 : 5) : 10
  const preset = comparisons.find(c => pairHref(c.pair) === pairUrl)
  const targets = Array.from(new Set(pair.flatMap(m => m.targets)))
  function projectPoint(v: [number, number, number], center: [number, number, number]) {
    // Zoom about the selected residue so it stays in the frame.
    const k = 1 - 1 / zoom
    return project([v[0] - k * center[0], v[1] - k * center[1], v[2] - k * center[2]], angle.yaw, angle.tilt, scale)
  }

  function change(lane: number, pdb: string) {
    const selected = models.find(m => m.pdb === pdb)
    if (!selected) return
    const next = ids[1 - lane] === selected.pdb
      ? [...ids].reverse()
      : ids.map((id, i) => i === lane ? selected.pdb : id)
    pushAtlasView(pairHref(next))
  }

  function reset(next = pairUrl) {
    if (next !== href) pushAtlasView(next, next === pairUrl)
    setAngle(initial)
    setIsolated(false)
    setZoom(1)
    setSelection({})
  }

  const content = (
    <>
      <nav aria-label="Featured structure comparisons" className="mb-3 flex flex-wrap gap-2">
        {comparisons.map(c => (
          <button type="button" key={c.family} aria-pressed={preset === c}
            className="min-h-11 rounded-full border border-hairline-strong px-4 text-sm font-medium hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent"
            onClick={() => reset(pairHref(c.pair))}>{c.family}</button>
        ))}
        {sites.length > 0 && (
          <button type="button" className="min-h-11 px-2 text-sm font-medium text-accent hover:underline"
            onClick={() => {
              if (!eligible) reset(pairHref(comparisons[0].pair))
              reveal('fingerprint')
            }}>{eligible ? 'GLP-1R contacts ↓' : 'Open GLP-1R contacts'}</button>
        )}
      </nav>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-ink-muted" aria-live="polite">
        {preset?.note ?? (pair.some(m => m.receptor === 'GHR')
          ? 'The growth hormone structures show two extracellular GHR domains, chains B and C.'
          : 'Custom comparison. Each model is centered independently at the same scale.')}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-hairline bg-surface py-2 text-sm">
        <button ref={fullscreen} type="button" className="reference-button min-h-11"
          onClick={() => {
            if (expanded) dialog.current?.close()
            else {
              dialog.current?.showModal()
              setExpanded(true)
            }
          }}>{expanded ? 'Exit fullscreen' : 'Fullscreen'}</button>
        <label className="flex min-h-11 items-center gap-2">Zoom
          <input className="min-h-11 w-24" type="range" min="1" max="3" step="0.25" value={zoom}
            aria-valuetext={zoom + ' times'} onChange={e => setZoom(Number(e.target.value))} />
          <span className="w-12 tabular-nums">{zoom}×</span>
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={isolated} onChange={e => {
            if (site) pushAtlasView(pairUrl, true)
            setIsolated(e.target.checked)
          }} />
          Ligand only
        </label>
        <button type="button" className="min-h-11 font-medium text-accent hover:underline"
          onClick={() => reset()}>Reset view</button>
        <Save item={atlasItem(ids)} label="Save comparison" />
        <div className="text-accent sm:ml-auto"><CopyComparison key={href} href={href} subject="structure comparison" /></div>
      </div>
      {site && (
        <div className="flex flex-wrap items-center gap-x-5 text-sm">
          <strong aria-live="polite">GLP-1R · R · {site.label}</strong>
          <button type="button" className="min-h-11 text-accent hover:underline" onClick={() => reveal('fingerprint')}>
            Back to fingerprint ↓
          </button>
          <button type="button" className="min-h-11 text-accent hover:underline" onClick={() => pushAtlasView(pairUrl, true)}>
            Clear highlight
          </button>
        </div>
      )}
      <div ref={panels} className="my-4 grid gap-4 md:grid-cols-2">
        {pair.map((model, lane) => {
          const resource = lane ? right : left
          const view = views[lane]
          const trace = model.trace
          const active = selection[model.pdb] ?? Math.max(0, trace?.contacts.findIndex(list => list.length > 0) ?? 0)
          const contacts = trace?.contacts[active] ?? []
          const cell = site && cellFor(site, model.pdb)
          const rotate = (v: [number, number, number]) =>
            projectPoint(v, cell ? view!.receptor[cell.index] : view!.peptide[active])
          const peptide = view?.peptide.map(rotate) ?? []
          const receptor = view?.receptor.map(rotate) ?? []
          const marker = cell && receptor[cell.index]
          const color = colors[lane]
          return (
            <section key={lane} id={'model-' + model.pdb} tabIndex={-1} aria-label={model.name + ' ' + model.pdb}
              className="min-w-0 scroll-mt-20 overflow-hidden rounded-xl border border-hairline bg-panel">
              <label className="flex items-center gap-3 p-3">
                <span className="grid size-8 place-items-center rounded-full text-sm font-semibold text-[#081928]" style={{ background: color }}>{lane ? 'B' : 'A'}</span>
                <span className="sr-only">Structure</span>
                <select className="min-h-11 min-w-0 flex-1 rounded-md border border-hairline-strong bg-surface px-2 text-base font-medium"
                  value={model.pdb} onChange={e => change(lane, e.target.value)}>
                  {comparisons.map(c => (
                    <optgroup key={c.family} label={c.family}>
                      {models.filter(m => m.family === c.family).map(m => (
                        <option key={m.pdb} value={m.pdb}>{m.name} · {m.receptor} · {m.pdb}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <div className="bg-[#071a2a] text-[#edf6fe]">
                {model.trace && view ? (
                  <svg viewBox="0 0 400 340" role="img" aria-label={model.name + (isolated ? ' ligand backbone' : ' bound to ' + model.receptor) + ', PDB ' + model.pdb}
                    data-focus={site
                      ? 'GLP-1R · R · ' + site.label + (!cell ? ' (unmatched)' : !cell.hits.length ? ' (no contact)' : '')
                      : 'Selected · ' + model.ligand + ' · ' + model.trace.residues[active] + ' ' + model.trace.peptide[active][3]}
                    className={'mx-auto block w-full cursor-grab touch-pan-y select-none active:cursor-grabbing ' + (expanded ? 'max-h-[65dvh]' : 'max-w-[460px]')}
                    onPointerDown={e => {
                      if (!e.isPrimary || e.button !== 0) return
                      e.currentTarget.setPointerCapture(e.pointerId)
                      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ...angle }
                    }}
                    onPointerUp={e => {
                      const start = drag.current
                      if (start?.id !== e.pointerId || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return
                      const matrix = e.currentTarget.getScreenCTM()
                      if (!matrix) return
                      const hit = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
                      let nearest = -1
                      let distance = 12
                      peptide.forEach((p, i) => {
                        const delta = Math.hypot(p.x - hit.x, p.y - hit.y)
                        if (delta < distance) { nearest = i; distance = delta }
                      })
                      if (nearest >= 0) inspect(model.pdb, nearest)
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
                      {!isolated && trace && (
                        <>
                          <path d={drawing(receptor.slice(0, trace.receptorSplit), trace.receptor.slice(0, trace.receptorSplit))}
                            stroke="#9fbace" opacity=".60" strokeWidth="2.4" />
                          {model.chains.length > 1 && (
                            <path d={drawing(receptor.slice(trace.receptorSplit), trace.receptor.slice(trace.receptorSplit))}
                              stroke="#c9b8ff" opacity=".7" strokeWidth="2.4" />
                          )}
                        </>
                      )}
                      <path d={drawing(peptide, model.trace.peptide)} stroke="#071a2a" strokeWidth={model.receptor === 'GHR' ? 3.5 : 7} />
                      <path d={drawing(peptide, model.trace.peptide)} stroke={color} strokeWidth={model.receptor === 'GHR' ? 1.6 : 3} />
                    </g>
                    {!isolated && !site && contacts.map(({ index }) => (
                      <g key={index} stroke="#ffe197">
                        <line x1={peptide[active].x} y1={peptide[active].y} x2={receptor[index].x} y2={receptor[index].y}
                          strokeWidth="1.7" strokeDasharray="3 2" />
                        <circle cx={receptor[index].x} cy={receptor[index].y} r="3.5" fill="#ffe197" />
                      </g>
                    ))}
                    {peptide.map((p, i) => ({ ...p, i })).sort((a,b) => a.z - b.z).map(p => (
                      <circle key={p.i} cx={p.x} cy={p.y} r={(model.receptor === 'GHR' ? 2.6 : isolated ? 6 : 4) + p.z / view.radius} fill={color}
                        opacity={0.78 + 0.21 * p.z / view.radius} stroke="#071a2a" strokeWidth=".8">
                        <title>{model.name} · {model.ligand} {trace?.residues[p.i]} {trace?.peptide[p.i][3]}</title>
                      </circle>
                    ))}
                    {!site && <circle cx={peptide[active].x} cy={peptide[active].y} r="9" fill="none" stroke="white" strokeWidth="1.8" />}
                    {marker && cell && (
                      <g stroke="#ffe197" strokeWidth="2" data-site={site?.id}>
                        {cell.hits.map(({ ligand }) => (
                          <g key={ligand}>
                            <line x1={marker.x} y1={marker.y} x2={peptide[ligand].x} y2={peptide[ligand].y} strokeDasharray="3 2" />
                            <circle cx={peptide[ligand].x} cy={peptide[ligand].y} r="6" fill="none" />
                          </g>
                        ))}
                        <circle cx={marker.x} cy={marker.y} r="10" fill="none" />
                        <circle cx={marker.x} cy={marker.y} r="4" stroke="#071a2a" fill="#ffe197" />
                      </g>
                    )}
                    <path d={'M18 311v6m0 -3h' + scale * ruler + 'v-3v6'} stroke="currentColor" fill="none" />
                    <text x="18" y="302" fontSize="12" fill="currentColor">{ruler} Å</text>
                    <text x="382" y="317" fontSize="13" textAnchor="end" fill="currentColor">{peptide.length} ligand Cα</text>
                  </svg>
                ) : (
                  <div className="mx-auto grid aspect-[400/340] max-w-[460px] place-items-center p-6 text-center">
                    {resource.trace === undefined ? <p role="status">Loading {model.pdb}…</p> : (
                      <div>
                        <p role="status">Coordinates unavailable. Open the deposited model below.</p>
                        <button type="button" className="min-h-11 underline" onClick={resource.retry}>Retry {model.pdb}</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {trace && site && (
                <div className="border-b border-hairline p-4 text-sm" aria-live="polite">
                  <p className="font-semibold">GLP-1R · R · {site.label}</p>
                  {!cell ? <p>Position missing or unmatched.</p> : !cell.hits.length
                    ? <p>No modeled contact within 4 Å.</p>
                    : <ul className="mt-2 flex flex-wrap gap-2">
                      {cell.hits.map(({ ligand, distance }) => (
                        <li key={ligand} className="rounded-md bg-fill px-2 py-1 tabular-nums">
                          {model.ligand} · {trace.residues[ligand]} {trace.peptide[ligand][3]} · {distance.toFixed(2)} Å
                        </li>
                      ))}
                    </ul>}
                </div>
              )}
              {trace && !site && (
                <div className="space-y-2 border-b border-hairline p-4 text-sm">
                  <label className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">Residue {lane ? 'B' : 'A'} · chain {model.ligand}</span>
                    <select className="min-h-11 max-w-full rounded-md border border-hairline-strong bg-surface px-3"
                      value={active} onChange={e => inspect(model.pdb, Number(e.target.value))}>
                      {trace.peptide.map((p, i) => (
                        <option key={p[3]} value={i}>{trace.residues[i]} {p[3]} · {trace.contacts[i].length} nearby</option>
                      ))}
                    </select>
                  </label>
                  <div aria-live="polite" className="leading-relaxed text-ink-muted">
                    <p>{model.receptor} · {model.chains === 'BC' ? 'B (blue) and C (violet)' : 'chain R'} within 4 Å</p>
                    {contacts.length ? (
                      <ul className="mt-1 flex flex-wrap gap-1.5">
                        {contacts.map(c => (
                          <li key={c.index} className="rounded-md bg-fill px-2 py-1 text-xs tabular-nums text-ink">
                            {model.chains[c.index < trace.receptorSplit ? 0 : 1]} · {c.residue} {trace.receptor[c.index][3]} · {c.distance.toFixed(2)} Å
                          </li>
                        ))}
                      </ul>
                    ) : <p>No modeled contacts in range.</p>}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap justify-between gap-2 p-4 text-sm">
                {trace && <p className="w-full tabular-nums">Ligand coverage · {trace.peptide.length} Cα / {model.length} deposited positions</p>}
                <a className="reference-link" href={'https://www.rcsb.org/structure/' + model.pdb}>PDB {model.pdb} ↗</a>
                <span className="text-ink-muted">{model.method} · {model.resolution} Å · Released {model.released}</span>
                <Save item={atlasItem([model.pdb])} label={'Save ' + model.pdb} />
                <Link href={timelinePath + '?pdb=' + model.pdb} prefetch={false} className="reference-link">{model.pdb} timeline →</Link>
                <Link href={'/catalog/' + model.slug} className="reference-link">{model.slug === 'somatropin' ? 'Somatropin' : model.name} profile →</Link>
              </div>
            </section>
          )
        })}
      </div>
      <div className="grid items-center gap-3 text-sm sm:grid-cols-3">
        <p className="text-ink-muted">Drag either model or rotate both with the sliders.</p>
        <label className="flex min-h-11 items-center gap-3">Rotate
          <input className="min-h-11 min-w-0 flex-1" type="range" min="0" max="359" value={angle.yaw} aria-valuetext={angle.yaw + ' degrees'}
            onChange={e => setAngle({ ...angle, yaw: Number(e.target.value) })} />
        </label>
        <label className="flex min-h-11 items-center gap-3">Tilt
          <input className="min-h-11 min-w-0 flex-1" type="range" min="-90" max="90" value={angle.tilt} aria-valuetext={angle.tilt + ' degrees'}
            onChange={e => setAngle({ ...angle, tilt: Number(e.target.value) })} />
        </label>
      </div>
      {!pending && <ExportComparison key={href} pair={pair} panels={panels} view={{ ...angle, zoom, isolated }} />}
      {eligible && (sites.length
        ? <ContactFingerprint sites={sites} active={site} ids={ids} onPick={pick} />
        : <p className="mt-6">No GLP-1R contact data available for the fingerprint.</p>)}
      <section className="mt-7">
        <h2 className="font-serif text-3xl">Receptors in the atlas</h2>
        <p className="my-3 text-sm leading-relaxed text-ink-muted">Shown marks this complex. Listed means another structure in this atlas shows that pairing. An unlisted pairing says nothing about biological activity.</p>
        <div className="overflow-x-auto" role="region" aria-label="Receptor comparison" tabIndex={0}>
        <table className="w-full text-center text-xs sm:text-sm">
          <thead><tr><th scope="col" className="w-[36%] py-3 text-left">Ligand</th>
            {targets.map(target => <th key={target} scope="col">{target}</th>)}</tr></thead>
          <tbody>{pair.map((m, i) => (
            <tr key={m.pdb} className="border-y border-hairline">
              <th scope="row" className="py-3 text-left wrap-anywhere">{m.name} · {m.pdb}
                <a className="reference-link mt-1 block font-normal" href={m.citation.href}>{m.citation.label} ↗</a>
              </th>
              {targets.map(t => <td key={t} className="px-1">{m.targets.includes(t)
                ? <span className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-[#081928]" style={{ background: colors[i] }}>{m.receptor === t ? 'Shown' : 'Listed'}</span>
                : 'Unlisted'}</td>)}
            </tr>
          ))}</tbody>
        </table>
        </div>
        {compounds[0] !== compounds[1] && compounds.every(slug => mapSlugs.has(slug)) && (
          <Link href={mapHref(compounds)} className="reference-link mt-4 inline-flex min-h-11 items-center">Compare these molecular maps →</Link>
        )}
      </section>
    </>
  )

  return (
    <div className="mt-5">
      {!expanded && content}
      <dialog ref={dialog} aria-label="Fullscreen structure comparison" onClose={() => setExpanded(false)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-auto overscroll-contain bg-surface px-4 text-ink sm:px-8">
        {expanded && content}
      </dialog>
    </div>
  )
}
