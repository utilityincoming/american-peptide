'use client'

import { useRef } from 'react'
import { downloadSvg } from './graphics/export'
import type { useResidueInspection } from './ResidueInspection'
import type { deletionPeaks, massSpectrum } from '@/lib/biophysics/mass'

type Spectrum = NonNullable<ReturnType<typeof massSpectrum>>

export default function MassSpecVerificationSvg({ model, ion, peaks, inspection, observedX }: {
  model: Spectrum
  ion: Spectrum['ions'][number]
  peaks: ReturnType<typeof deletionPeaks>
  inspection: ReturnType<typeof useResidueInspection>
  observedX: number | null
}) {
  const ref = useRef<SVGSVGElement>(null)
  return (
    <figure>
      <svg ref={ref}
        viewBox="0 0 520 105"
        role={peaks.length ? "group" : "img"}
        aria-label="Theoretical positive ESI stick spectrum"
        className="block aspect-[520/105] h-auto w-full max-w-2xl"
      >
        <title>Theoretical ion positions</title>
        <desc>
          Horizontal position represents m/z. Tall sticks are intact ions. Short sticks are
          single-deletion candidates for the selected charge. Heights are schematic.
        </desc>
        <rect width="520" height="105" fill="var(--panel)" />
        <path aria-hidden="true" d="M10 83.5H502" stroke="var(--gfx-muted)" />
        {model.ions.map((i) => {
          const x = 12 + (480 * i.mz) / model.ions[0].mz
          return (
            <g key={i.z}>
              <path
                d={`M${x} 82V26`}
                stroke={ion.z === i.z ? 'var(--gfx-accent)' : 'var(--gfx-ink)'}
                strokeWidth={ion.z === i.z ? 4 : 2}
              />
              <text x={x} y="20" fill="var(--gfx-ink)" textAnchor="middle" fontSize="12">
                {i.z}+
              </text>
            </g>
          )
        })}
        {peaks.map(peak => {
          const x = 12 + (480 * peak.mz) / model.ions[0].mz
          const includes = (index: number) => peak.sites.some(site => site.position === index + 1)
          const active = includes(inspection.active)
          const index = includes(inspection.selected) ? inspection.selected : peak.sites[0].position - 1
          const label = peak.sites.map(site => site.code + site.position).join(' / ') + ` deletion, ${peak.mz.toFixed(5)} m/z`
          return <g key={peak.loss} role="button" tabIndex={0} aria-label={label} aria-pressed={includes(inspection.selected)}
            className="cursor-pointer focus-visible:outline-accent"
            onPointerEnter={event => { if (event.pointerType === 'mouse') inspection.hover(index) }}
            onPointerLeave={() => inspection.hover(null)} onFocus={() => inspection.select(index)}
            onClick={() => inspection.select(index)} onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                inspection.select(index)
              }
            }}>
            <title>{label}</title>
            <path d={`M${x} 82v-28`} stroke="transparent" strokeWidth="8" />
            <path d={`M${x} 82v-${active ? 36 : 18}`} stroke={active ? 'var(--gfx-accent)' : 'var(--gfx-muted)'} strokeWidth={active ? 3 : 1} />
            {active && <circle cx={x} cy="46" r="3" fill="var(--gfx-accent)" />}
          </g>
        })}
        {observedX !== null && (
          <g stroke="var(--residue-special)">
            <path d={`M${observedX} 30v53`} strokeWidth="2" strokeDasharray="3 3" />
            <path d={`M${observedX - 4} 29l4-5 4 5-4 5z`} fill="var(--residue-special)" />
          </g>
        )}
        <text x="12" y="100" fill="var(--gfx-muted)" fontSize="11">
          0
        </text>
        <text x="502" y="100" textAnchor="end" fill="var(--gfx-muted)" fontSize="11">
          {model.ions[0].mz.toFixed(2)} m/z
        </text>
      </svg>
      <button type="button" className="min-h-11 text-xs text-accent underline" onClick={() => ref.current && downloadSvg(ref.current, 'mass-spectrum.svg')}>Export SVG</button>
    </figure>
  )
}
