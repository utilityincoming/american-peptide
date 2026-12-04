'use client'

import { snapTick } from './graphics/geometry'
import { useState } from 'react'
import { formatBenchValue } from '@/lib/bench-calculator'
import { u100UnitsToMl, type U100Capacity } from '@/lib/reconstitution'

import { barrelStart as START, barrelWidth as WIDTH, formatFillPercent, syringeTelemetry } from '@/lib/peptide-visuals'

export default function SyringePrecisionSvg({ units }: { units: number }) {
  const [selected, setSelected] = useState<U100Capacity | undefined>()
  const { draw, capacity, fraction, warning, ticks, betweenTicks, fillPercent } = syringeTelemetry(units, selected)
  const scaleLabel = `${(capacity / 100).toFixed(1)} mL / ${capacity} units`
  const offset = fraction * WIDTH
  const mark = START + offset
  const badge = Math.min(448, Math.max(142, mark))
  const readout = draw
    ? `${formatBenchValue(draw)} units · ${formatBenchValue(u100UnitsToMl(draw), 6, 2)} mL`
    : 'Enter values to calculate a draw'
  const warningText = warning === 'overflow'
    ? `Over capacity: the displayed draw exceeds this ${capacity}-unit barrel.`
    : draw > 0 && draw < 1
      ? 'Below the first graduation (1 unit). This draw is outside the readable scale.'
      : warning === 'precision'
      ? 'Low-volume draw: below 5 units, small reading errors have a larger effect on the measured volume.'
      : ''
  const tone = warning === 'overflow' ? 'text-[var(--measurement-overflow)]' : warning === 'precision' ? 'text-[var(--measurement-caution)]' : 'text-[var(--measurement-ok)]'

  return (
    <figure className="bench-well min-w-0 p-2 tabular-nums sm:p-4">
      <label className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-medium text-ink-muted">
        Barrel size
        <select value={selected ?? ''} className="scientific-badge min-h-8 bg-panel text-ink"
          onChange={(event) => setSelected(event.target.value ? Number(event.target.value) as U100Capacity : undefined)}>
          <option value="">Auto</option>
          <option value="30">0.3 mL / 30 units</option>
          <option value="50">0.5 mL / 50 units</option>
          <option value="100">1.0 mL / 100 units</option>
        </select>
      </label>
      <svg viewBox="0 0 600 168" className={`block aspect-[600/168] h-auto w-full ${tone}`} role="img"
        aria-label={`U-100 syringe. ${readout}. ${capacity} unit barrel. ${warningText}`.trim()}>
        <title>U-100 barrel graduations and meniscus</title>
        <desc>{`Scale in single units. Displayed fill: ${formatFillPercent(fillPercent)}.`}</desc>
        <g fill="none" stroke="var(--gfx-muted)" strokeWidth="1.5">
          <path d="M5 100h35m0-7h12l13-8v30l-13-8H40Zm490-5h17v40h-17m17-11h28v-19h-28m28-8h10v35h-10Z" />
          <path d="M530 76v48" />
        </g>
        <rect x={START} y="79" width={WIDTH} height="42" rx="5" fill="var(--panel)" />
        <g transform={`translate(${START} 0)`}>
          <rect y="84" width={WIDTH} height="32" rx="3" fill="currentColor" fillOpacity=".28"
            className="syringe-fill" style={{ transform: `scaleX(${fraction})` }} />
        </g>
        <rect x={START} y="79" width={WIDTH} height="42" rx="5" fill="none" stroke="var(--gfx-muted)" />
        <path aria-hidden="true" vectorEffect="non-scaling-stroke" d={ticks.filter(t => t.unit % 10 !== 0).map(t => `M${snapTick(t.x)} 121v${t.length}`).join(' ')}
          fill="none" stroke="var(--gfx-muted)" />
        {ticks.filter(t => t.unit % 10 === 0).map(({ x, unit: tick }) => (
          <g key={tick}>
            <path aria-hidden="true" vectorEffect="non-scaling-stroke" d={`M${snapTick(x)} 121v13`} fill="none" stroke="var(--gfx-ink)" strokeWidth="1.6" />
            <text x={snapTick(x)} y="153" textAnchor="middle" className="font-scientific"
              fontSize="15" fill="var(--gfx-ink)">{tick}</text>
          </g>
        ))}
        {draw > 0 && (
          <>
            <path d={`M${badge} 44 L${mark} 65 V79`} fill="none" stroke="currentColor" strokeWidth="1.8" />
            <g className="syringe-fill" style={{ transform: `translateX(${offset}px)` }}>
              <path d={`M${START - 4} 86q-4 14 0 29`} stroke="currentColor" fill="none" opacity=".7" />
              <path d={`M${START} 82h7v36h-7z`} fill="var(--gfx-ink)" />
              <path d={`M${START} 73v64`} stroke="currentColor" strokeWidth="2.2" />
            </g>
          </>
        )}
        <rect x={badge - 136} y="8" width="272" height="36" rx="8" fill="var(--panel)" stroke="currentColor" />
        <text x={badge} y="31" textAnchor="middle" fontSize="17" fontWeight="650"
          className="font-scientific tabular-nums" fill="var(--gfx-ink)">{readout}</text>
      </svg>
      <figcaption className="border-t border-hairline px-2 pt-2 text-xs text-ink-muted">
        <span className="tabular-nums">{scaleLabel} barrel · 1 unit = 0.01 mL · Fill {formatFillPercent(fillPercent)}</span>
        {betweenTicks && <p>Between printed 1-unit graduations.</p>}
        {warningText && <p role="status" className={`mt-1 font-medium ${tone}`}>{warningText}</p>}
      </figcaption>
    </figure>
  )
}
