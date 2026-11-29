import { formatBenchValue } from '@/lib/bench-calculator'
import { u100Scale, u100UnitsToMl } from '@/lib/reconstitution'

const START = 65
const END = 530
const WIDTH = END - START

export default function U100Syringe({ units }: { units: number }) {
  const { draw, capacity, fraction, warning } = u100Scale(units)
  const offset = fraction * WIDTH
  const mark = START + offset
  const badge = Math.min(448, Math.max(142, mark))
  const readout = draw
    ? `${formatBenchValue(draw)} units · ${formatBenchValue(u100UnitsToMl(draw), 6, 2)} mL`
    : 'Enter values to calculate a draw'
  const warningText = warning === 'overflow'
    ? 'Over capacity: a single 1.0 mL barrel cannot hold this volume. Multiple draws or a smaller diluent volume would be needed.'
    : warning === 'precision'
      ? 'Low-volume draw: below 5 units, small reading errors have a larger effect on the measured volume.'
      : ''
  const tone = warning === 'overflow' ? 'text-rose-400' : warning === 'precision' ? 'text-amber-400' : 'text-accent'

  return (
    <figure className="bench-well min-w-0 p-2 sm:p-4">
      <svg viewBox="0 0 600 168" className={`block h-auto w-full ${tone}`} role="img"
        aria-label={`U-100 syringe. ${readout}. ${capacity} unit barrel. ${warningText}`.trim()}>
        <g fill="none" stroke="var(--ink-muted)" strokeWidth="1.5">
          <path d="M5 100h35m0-7h12l13-8v30l-13-8H40Zm490-5h17v40h-17m17-11h28v-19h-28m28-8h10v35h-10Z" />
          <path d="M530 76v48" />
        </g>
        <rect x={START} y="79" width={WIDTH} height="42" rx="5" fill="var(--panel)" />
        <g transform={`translate(${START} 0)`}>
          <rect y="84" width={WIDTH} height="32" rx="3" fill="currentColor" fillOpacity=".28"
            className="syringe-fill" style={{ transform: `scaleX(${fraction})` }} />
        </g>
        <rect x={START} y="79" width={WIDTH} height="42" rx="5" fill="none" stroke="var(--ink-muted)" />
        {Array.from({ length: capacity + 1 }, (_, tick) => {
          const x = START + tick * WIDTH / capacity
          const major = tick % 10 === 0
          return (
            <g key={tick}>
              <path d={`M${x} 121v${major ? 13 : tick % 5 === 0 ? 9 : 5}`}
                fill="none" stroke={major ? 'var(--ink)' : 'var(--ink-muted)'} strokeWidth={major ? 1.6 : 1} />
              {major && <text x={x} y="153" textAnchor="middle" className="font-scientific tabular-nums"
                fontSize="15" fill="var(--ink)">{tick}</text>}
            </g>
          )
        })}
        {draw > 0 && (
          <>
            <path d={`M${badge} 44 L${mark} 65 V79`} fill="none" stroke="currentColor" strokeWidth="1.8" />
            <g className="motion-safe:transition-transform motion-safe:duration-200" style={{ transform: `translateX(${offset}px)` }}>
              <path d={`M${START - 4} 86q-4 14 0 29`} stroke="currentColor" fill="none" opacity=".7" />
              <path d={`M${START} 82h7v36h-7z`} fill="var(--ink)" />
              <path d={`M${START} 73v64`} stroke="currentColor" strokeWidth="2.2" />
            </g>
          </>
        )}
        <rect x={badge - 136} y="8" width="272" height="36" rx="8" fill="var(--panel)" stroke="currentColor" />
        <text x={badge} y="31" textAnchor="middle" fontSize="17" fontWeight="650"
          className="font-scientific tabular-nums" fill="var(--ink)">{readout}</text>
      </svg>
      <figcaption className="border-t border-hairline px-2 pt-2 text-xs text-ink-muted">
        <span className="tabular-nums">{(capacity / 100).toFixed(1)} mL barrel · 1 unit = 0.01 mL</span>
        {warningText && <p role="status" className={`mt-1 font-medium ${tone}`}>{warningText}</p>}
      </figcaption>
    </figure>
  )
}
