'use client'

import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'

// Relative binding activity (0–100) for visualization — not exact Ki/EC50 values
const RADAR_DATA = [
  { receptor: 'MC1R', Setmelanotide: 18, Bremelanotide: 72, Afamelanotide: 95 },
  { receptor: 'MC2R', Setmelanotide: 2,  Bremelanotide: 5,  Afamelanotide: 2  },
  { receptor: 'MC3R', Setmelanotide: 38, Bremelanotide: 52, Afamelanotide: 22 },
  { receptor: 'MC4R', Setmelanotide: 92, Bremelanotide: 82, Afamelanotide: 28 },
  { receptor: 'MC5R', Setmelanotide: 14, Bremelanotide: 42, Afamelanotide: 16 },
]

interface TooltipPayloadItem {
  name: string
  value: number
  color: string
}

function RadarTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-hairline-strong bg-panel p-3 text-xs shadow-xl">
      <p className="mb-2 font-semibold text-ink">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 py-0.5">
          <div className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-ink-subtle">{p.name}:</span>
          <span className="ml-auto pl-3 text-ink">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function ReceptorRadar() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={RADAR_DATA} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="var(--chart-grid)" />
        <PolarAngleAxis
          dataKey="receptor"
          tick={{ fill: 'var(--ink-subtle)', fontSize: 13, fontWeight: 600 }}
        />
        <Radar
          name="Setmelanotide"
          dataKey="Setmelanotide"
          stroke="var(--hue-green)"
          fill="var(--hue-green)"
          fillOpacity={0.13}
          strokeWidth={2}
        />
        <Radar
          name="Bremelanotide"
          dataKey="Bremelanotide"
          stroke="var(--accent-indigo)"
          fill="var(--accent-indigo)"
          fillOpacity={0.13}
          strokeWidth={2}
        />
        <Radar
          name="Afamelanotide"
          dataKey="Afamelanotide"
          stroke="var(--hue-amber)"
          fill="var(--hue-amber)"
          fillOpacity={0.13}
          strokeWidth={2}
        />
        <Tooltip content={<RadarTooltip />} />
        <Legend
          formatter={(value: string) => (
            <span style={{ color: 'var(--ink-subtle)', fontSize: '12px' }}>
              {value}
            </span>
          )}
        />
      </RadarChart>
    </ResponsiveContainer>
  )
}
