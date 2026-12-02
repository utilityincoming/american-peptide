import { useId } from 'react'
import SyringePrecisionSvg from './SyringePrecisionSvg'
import { overDeliveryNote, type BlendResult } from '@/lib/blend'

const formatMass = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 })

export default function BlendDrawVisualizer({ result }: { result: BlendResult }) {
  const hatch = useId()
  if (!result.drawMl || !result.doses) return null

  const rows = result.components.flatMap((component, index) => component.valid
    ? [{ ...component, name: component.name || `Component ${index + 1}` }]
    : [])
  const maximum = Math.max(...rows.map(row => Math.max(row.doseMcg, row.deliveredMcg)))
  if (!Number.isFinite(maximum) || maximum <= 0) return null
  const coordinate = (mass: number) => (mass / maximum) * 100

  return (
    <figure className="bench-well my-4 p-4 text-sm text-ink tabular-nums">
      <figcaption className="font-semibold">Shared U-100 draw and component delivery</figcaption>
      <SyringePrecisionSvg units={result.units} />
      <div className="mt-4 border-t border-hairline pt-4">
        <h3 className="font-semibold">Mass per draw</h3>
        <p className="mt-1 text-xs text-ink-muted">Each tick marks the target. Stripes mark delivery more than 2% above target.</p>
        <ol className="mt-3 space-y-4">
          {rows.map((row, index) => {
            const target = formatMass.format(row.doseMcg)
            const delivered = formatMass.format(row.deliveredMcg)
            const flagged = Boolean(overDeliveryNote(row.overFraction))
            const marker = coordinate(row.doseMcg)
            const end = coordinate(row.deliveredMcg)
            const label = `${row.name}: ${delivered} mcg delivered, ${target} mcg target${flagged ? ', more than 2% above target' : ''}`
            return (
              <li key={index} className="min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <strong className="break-words [overflow-wrap:anywhere]">{row.name}</strong>
                  <span className="text-xs text-ink-muted">{delivered} mcg delivered / {target} mcg target</span>
                </div>
                <svg role="img" aria-label={label} width="100%" height="22">
                  <title>{label}</title>
                  {flagged && <defs><pattern id={hatch + index} width="6" height="6" patternUnits="userSpaceOnUse">
                    <rect width="6" height="6" fill="var(--panel)" />
                    <path d="M-1 1l2-2M0 6l6-6M5 7l2-2" stroke="var(--measurement-caution)" strokeWidth="2" />
                  </pattern></defs>}
                  <svg x="1%" width="98%" overflow="visible">
                    <line y1="12" y2="12" x2="100%" stroke="var(--hairline-strong)" />
                    <rect y="8" height="8" width={end + '%'} rx="2" fill="var(--accent)" />
                    {flagged && <rect y="8" height="8" x={marker + '%'} width={Math.max(0, end - marker) + '%'} fill={`url(#${hatch + index})`} />}
                    <line x1={marker + '%'} x2={marker + '%'} y1="3" y2="20" stroke="var(--ink)" strokeWidth="2" />
                  </svg>
                </svg>
                {flagged && <span className="text-xs font-semibold text-ink">Above target by more than 2%</span>}
              </li>
            )
          })}
        </ol>
        <div className="mt-1 flex justify-between px-[1%] text-xs text-ink-muted"><span>0 mcg</span><span>{formatMass.format(maximum)} mcg</span></div>
      </div>
    </figure>
  )
}
