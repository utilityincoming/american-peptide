'use client'

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from 'recharts'
import { chargeCurve, hydropathyWindow } from '@/lib/research-workspace/sequence'

import { CHART_AXIS, CHART_GRID, CHART_TOOLTIP, seriesColor } from './chart-colors'

interface Chain {
  name: string
  codes: string[]
}

export function HydropathyChart({ chains }: { chains: Chain[] }) {
  const usable = chains.filter((c) => c.codes.length > 0)
  if (usable.length === 0) {
    return <EmptyChart label="No parseable sequence to plot." />
  }
  const windows = usable.map((c) => hydropathyWindow(c.codes))
  const max = Math.max(...windows.map((w) => w.length))
  const data = Array.from({ length: max }, (_, i) => {
    const row: Record<string, number | null> = { pos: i + 1 }
    windows.forEach((w, idx) => {
      row[`s${idx}`] = w[i]?.kd ?? null
    })
    return row
  })
  return (
    <ChartFrame title="Hydropathy" caption="Kyte–Doolittle, 7-residue window. Higher is more hydrophobic.">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={CHART_GRID} />
          <XAxis dataKey="pos" stroke={CHART_AXIS} fontSize={11} />
          <YAxis stroke={CHART_AXIS} fontSize={11} width={40} domain={sharedDomain(data, usable.length)} tickFormatter={formatTick} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          {usable.map((c, i) => (
            <Line
              key={c.name}
              type="monotone"
              dataKey={`s${i}`}
              name={c.name}
              stroke={seriesColor(i)}
              dot={false}
              strokeWidth={2}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

export function ChargeChart({ chains }: { chains: Chain[] }) {
  const usable = chains.filter((c) => c.codes.length > 0)
  if (usable.length === 0) return <EmptyChart label="Charge needs a standard-residue sequence." />
  const curves = usable.map((c) => chargeCurve(c.codes))
  const data = curves[0].map((pt, i) => {
    const row: Record<string, number> = { ph: pt.ph }
    curves.forEach((curve, idx) => {
      row[`s${idx}`] = curve[i].charge
    })
    return row
  })
  return (
    <ChartFrame title="Charge vs pH" caption="Henderson–Hasselbalch estimate (Lehninger pKa set). Not a measured titration.">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={CHART_GRID} />
          <XAxis dataKey="ph" stroke={CHART_AXIS} fontSize={11} />
          <YAxis stroke={CHART_AXIS} fontSize={11} width={40} domain={sharedDomain(data, usable.length)} tickFormatter={formatTick} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          {usable.map((c, i) => (
            <Line
              key={c.name}
              type="monotone"
              dataKey={`s${i}`}
              name={c.name}
              stroke={seriesColor(i)}
              dot={false}
              strokeWidth={2}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

export function PropertyBars({
  rows,
}: {
  rows: { name: string; gravy: number | null; charge: number | null; length: number | null }[]
}) {
  const data = rows.map((r, index) => ({
    name: r.name.length > 22 ? `${r.name.slice(0, 18)}… (${index + 1})` : r.name,
    GRAVY: r.gravy,
    'Charge @ 7.4': r.charge,
    Length: r.length,
  }))
  if (data.length === 0) return null
  return (
    <ChartFrame title="Key properties" caption="Length is residue count. Charge is the pH 7.4 estimate.">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={CHART_GRID} />
          <XAxis dataKey="name" stroke={CHART_AXIS} fontSize={11} />
          <YAxis stroke={CHART_AXIS} fontSize={11} width={40} tickFormatter={formatTick} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          <Bar dataKey="GRAVY" fill={seriesColor(0)} />
          <Bar dataKey="Charge @ 7.4" fill={seriesColor(1)} />
          <Bar dataKey="Length" fill={seriesColor(2)} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

function ChartFrame({
  title,
  caption,
  children,
}: {
  title: string
  caption: string
  children: React.ReactNode
}) {
  return (
    <figure className="rounded-2xl border border-hairline bg-fill p-4">
      <figcaption className="mb-2">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="text-xs text-ink-subtle">{caption}</p>
      </figcaption>
      {children}
    </figure>
  )
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex h-[180px] items-center justify-center rounded-2xl border border-dashed border-hairline text-sm text-ink-subtle">
      {label}
    </div>
  )
}

function sharedDomain(data: Record<string, number | null>[], series: number): [number, number] {
  const values: number[] = []
  for (const row of data) {
    for (let i = 0; i < series; i++) {
      const value = row[`s${i}`]
      if (typeof value === 'number') values.push(value)
    }
  }
  if (values.length === 0) return [0, 1]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max(0.2, (max - min) * 0.08)
  return [min - pad, max + pad]
}

const tooltipStyle = CHART_TOOLTIP

/** The padded domains give recharts fractional ticks (0.9999996…); show one decimal, none past 10. */
function formatTick(value: number): string {
  if (!Number.isFinite(value)) return ''
  const text = Math.abs(value) >= 10 ? value.toFixed(0) : value.toFixed(1)
  return text === '-0.0' || text === '-0' ? text.slice(1) : text
}

export function PhaseDistributionChart({ phases }: { phases: { phase: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={phases}>
        <CartesianGrid stroke={CHART_GRID} />
        <XAxis dataKey="phase" stroke={CHART_AXIS} fontSize={11} />
        <YAxis allowDecimals={false} stroke={CHART_AXIS} fontSize={11} width={28} />
        <Tooltip contentStyle={CHART_TOOLTIP} />
        <Bar dataKey="count" fill={seriesColor(0)} />
      </BarChart>
    </ResponsiveContainer>
  )
}
