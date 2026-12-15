import type { mapLayout } from '@/lib/map-layout'

type Layout = ReturnType<typeof mapLayout>

export function MapGraph({ layout, marks, interactive }: { layout: Layout; marks?: Set<number>; interactive?: boolean }) {
  return (
    <g transform={layout.transform}>
      {layout.paths.map(({ d, contact }, i) => (
        <path key={i} d={d} fill="none" stroke={contact ? 'var(--Cu)' : 'var(--bond)'}
          strokeWidth={layout.unit * 0.11} strokeDasharray={contact ? layout.unit * 0.12 : undefined} />
      ))}
      {marks && Array.from(marks, i => (
        <circle key={i} cx={layout.points[i].x} cy={layout.points[i].y} r={layout.unit * 0.39}
          fill="var(--accent)" fillOpacity="0.13" stroke="var(--accent)" strokeOpacity="0.62" strokeWidth={layout.unit * 0.075} />
      ))}
      {layout.points.map(({ x, y, symbol }, i) => (
        <circle key={i} cx={x} cy={y} r={layout.unit * (symbol === 'Cu' ? 0.43 : 0.22)} fill={'var(--' + symbol + ')'}
          opacity={interactive ? 'var(--atom-' + symbol + ', 1)' : undefined} />
      ))}
      {layout.points.map(({ x, y, methyl, symbol }, i) => {
        if (!methyl && symbol !== 'Cu') return null
        // Counter-rotate labels so they stay upright in both scale modes.
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${-layout.rotation}) scale(${layout.unit})`}
            opacity={interactive ? 'var(--atom-' + symbol + ', 1)' : undefined}
            textAnchor="middle" fontSize="0.44" fontWeight="700">
            {methyl ? <>
              <circle r="0.32" stroke="var(--accent)" strokeWidth="0.06" fill="none" />
              <path d="M-0.32 0.08L-3 0.7" stroke="var(--accent)" strokeWidth="0.05" strokeDasharray="0.11 0.08" />
              <rect x="-3.9" y="0.3" width="1.8" height="0.8" rx="0.2" fill="var(--ink)" />
              <text x="-3" y="0.85" fill="var(--surface)">CH₃</text>
            </> : <text y="0.15" fill="var(--surface)">Cu</text>}
          </g>
        )
      })}
    </g>
  )
}
