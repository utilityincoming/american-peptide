import { useMemo, useState } from 'react'
import type { Trace } from './models'
import { drawing, frame, project } from './projection'

type Backbone = Pick<Trace, 'peptide' | 'receptor' | 'receptorSplit'>

export default function Preview({ trace, label, compact = false }: { trace: Backbone; label: string; compact?: boolean }) {
  const [angle, setAngle] = useState(25)
  const view = useMemo(() => frame(trace, false), [trace])
  const rotate = (v: [number, number, number]) => project(v, angle, 0, 144 / view.radius)
  const ligand = drawing(view.peptide.map(rotate), trace.peptide)
  const receptor = view.receptor.map(rotate)
  const split = trace.receptorSplit
  const twoChains = split < receptor.length

  return (
    <figure className="flex min-w-0 flex-col justify-center rounded-md bg-[#071a2a] p-3 text-[#edf6fe]">
      <figcaption className={compact ? 'sr-only' : 'text-center text-sm font-medium'}>{label}</figcaption>
      <svg viewBox="0 0 400 320" role="img" aria-label={label + ' backbone traces'}
        className={'mx-auto block w-full ' + (compact ? 'max-w-52' : 'max-w-80')} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={drawing(receptor.slice(0, split), trace.receptor.slice(0, split))} stroke="#9fbace" strokeWidth="2.8" />
        {twoChains && (
          <path d={drawing(receptor.slice(split), trace.receptor.slice(split))} stroke="#c9b8ff" strokeWidth="2.8" />
        )}
        <path d={ligand} stroke="#071a2a" strokeWidth={twoChains ? 6 : 10} />
        <path d={ligand} stroke="#68e0ca" strokeWidth={twoChains ? 3 : 6} />
      </svg>
      <p className="text-center text-xs">
        <span className="text-[#68e0ca]">Ligand</span> · <span className="text-[#9fbace]">{twoChains ? 'GHR B' : 'Receptor'}</span>
        {twoChains && <span className="text-[#c9b8ff]"> · GHR C</span>}
      </p>
      <label className="mt-1 flex min-h-11 items-center gap-3 px-1 text-sm">
        Rotate
        <input type="range" aria-label={compact ? 'Rotate ' + label : undefined} min="0" max="359" value={angle} aria-valuetext={angle + ' degrees'}
          className="min-h-11 min-w-0 flex-1 accent-[#68e0ca]" onChange={event => setAngle(Number(event.target.value))} />
        <span aria-hidden className="w-10 text-right tabular-nums">{angle}°</span>
      </label>
    </figure>
  )
}
