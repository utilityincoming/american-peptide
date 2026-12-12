'use client'

import { useMemo, useState } from 'react'
import { illustrativeTrace, integrateCut } from '@/lib/monograph-plots'
import { formatFillPercent } from '@/lib/peptide-visuals'

export default function HplcCutSimulator({ residues }: { residues: number }) {
  const [width, setWidth] = useState(25)
  const trace = useMemo(() => illustrativeTrace(residues), [residues])
  const cut = integrateCut(trace, width)
  const path = (key: 'target' | 'impurity') => trace.map(({bin, [key]: height}, i) =>
    `${i ? 'L' : 'M'}${10 + bin * 2} ${(92 - height * 76).toFixed(2)}`).join(' ')
  return <section className="mt-4 border-t border-hairline pt-4 text-sm tabular-nums">
    <h3 className="font-semibold">Prep-HPLC collection window</h3>
    <p className="text-xs text-ink-muted">The solid curve shows the target. The dashed curve sums modeled deletion signals across {residues - 1} coupling steps. Widen the shaded cut to collect more target and more impurity. Retention and peak areas are illustrative.</p>
    <figure data-figure="hplc">
    <svg className="block w-full max-w-xl" viewBox="0 0 420 100" role="img" aria-label="Simulated chromatogram with selected collection window">
      <title>Target and impurity signal within the shaded cut</title>
      <desc>The solid target and dashed impurity curves overlap within a collection window spanning {width}% of the modeled retention time.</desc>
      <rect x={210 - width * 2} width={width * 4} y="6" height="86" fill="var(--gfx-accent)" fillOpacity=".13" stroke="var(--gfx-muted)" />
      <path d={path('target')} fill="none" stroke="var(--gfx-accent)" strokeWidth="2"/>
      <path d={path('impurity')} fill="none" stroke="var(--gfx-ink)" strokeDasharray="4 2"/>
    </svg>
    <figcaption className="mb-2 text-xs text-ink-muted">Illustrative prep-HPLC trace. The shaded cut marks the fraction collected, including any impurities that elute with the target.</figcaption>
    </figure>
    <label className="grid max-w-xl gap-1">Collection window cut · {width}% of retention span
      <input type="range" min="5" max="100" value={width} onChange={e => setWidth(Number(e.target.value))} aria-valuetext={width + '% of retention span'} />
    </label>
    <output className="mt-2 block font-scientific">Collected purity {formatFillPercent(cut.purity)} · Recovered yield {formatFillPercent(cut.yield)}</output>
  </section>
}
