'use client'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import {
  bounds,
  fields,
  keys,
  normalize,
  project,
  query,
  readScenario,
  turnkey,
  wholesale,
  csv,
  type Scenario,
  type Key,
} from './model'
import { download } from '../download'
import ui from '../utility.module.css'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const money = (value: number | null) => (value === null ? '—' : dollars.format(value))
type Projection = ReturnType<typeof project>
function metrics(p: Projection) {
  return {
    'Landed / sellable unit': money(p.landed),
    'Contribution / unit': money(p.margin),
    'Contribution margin': p.marginPercent === null ? '—' : p.marginPercent.toFixed(1) + '%',
    'Peak cash deficit': money(Math.abs(p.trough)),
    'Cash break-even': p.breakEven ? `Month ${p.breakEven}` : 'Beyond year 1',
    'Stockout · first to last': p.firstShortage ? `Day ${p.firstShortage}–${p.lastShortage}` : 'None',
    'Closing cash': money(p.schedule[11].cash),
    'Closing inventory': p.schedule[11].stock.toLocaleString('en-US'),
  }
}
function Chart({ model }: { model: Projection }) {
  const series = [{ cash: model.start, withoutReserve: model.start }, ...model.schedule]
  const values = series.flatMap((row) => [row.cash, row.withoutReserve])
  const low = Math.min(0, ...values),
    high = Math.max(0, ...values)
  const y = (value: number) => 210 - (190 * (value - low)) / (high - low || 1)
  const x = (i: number) => 70 + i * 44
  return (
    <section>
      <h2>Month-end cash</h2>
      <p>
        <span style={{ color: 'var(--chart-1)' }}>━ With reserve</span>　
        <span style={{ color: 'var(--chart-2)' }}>┄ Without reserve</span>
      </p>
      <svg
        viewBox="0 0 620 250"
        role="img"
        aria-label="Cash balances from opening through month twelve. Exact values in schedule below."
      >
        {Array.from(new Set([low, low + (high - low) / 2, high, 0])).map((v) => (
          <g key={v}>
            <line
              x1={70}
              x2={598}
              y1={y(v)}
              y2={y(v)}
              stroke={v === 0 ? 'var(--ink-subtle)' : 'var(--hairline-strong)'}
            />
            {(v === 0 || Math.abs(y(v) - y(0)) > 16) && (
              <text fill="currentColor" textAnchor="end" x="62" y={y(v) + 5}>
                {compact.format(v)}
              </text>
            )}
          </g>
        ))}
        {(['cash', 'withoutReserve'] as const).map((key, i) => (
          <polyline
            key={key}
            fill="none"
            stroke={`var(--chart-${i + 1})`}
            strokeWidth={i ? 2 : 4}
            strokeDasharray={i ? '7 5' : undefined}
            points={series.map((r, j) => `${x(j)},${y(r[key])}`).join(' ')}
          />
        ))}
        {series.map((r, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(r.cash)} r="4" fill="var(--chart-1)">
              <title>{money(r.cash)}</title>
            </circle>
            <text fill="currentColor" x={x(i)} y="238" textAnchor="middle">
              {i || 'Start'}
            </text>
          </g>
        ))}
      </svg>
      <p>
        Opening inventory of {model.opening} units leaves a cash position of {money(model.start)} after
        commitment and testing.
      </p>
    </section>
  )
}
const sections: [string, Key[]][] = [
  ['Capital & catalog', keys.slice(0, 5)],
  ['Fulfillment & testing', keys.slice(5, 11)],
  ['Processing & reserves', keys.slice(11, 16)],
  ['Replenishment', keys.slice(16)],
]
const columns = [
  'Month',
  'Requested',
  'Shipped',
  'Missed',
  'Received',
  'On hand',
  'On order',
  'Revenue',
  'Fees & handling',
  'Reorders',
  'Withheld',
  'Released',
  'Held',
  'Net flow',
  'Cash',
  'No reserve',
]
export default function Sandbox() {
  const params = useSearchParams()
  const [s, setScenario] = useState(() => readScenario(params))
  const model = project(s)
  const [pinned, pin] = useState<Scenario | null>(null)
  const [revision, resetInputs] = useState(0)
  function update(next: Scenario, reset = false) {
    setScenario(next)
    window.history.replaceState(null, '', '?' + query(next))
    if (reset) resetInputs((n) => n + 1)
  }
  function input(key: Key | 'volume', label: string, index = 0) {
    const value = key === 'volume' ? s.volume[index] : s[key]
    return (
      <label key={label}>
        {label}
        <input
          type="number"
          {...bounds(key)}
          defaultValue={value}
          onChange={(e) => {
            const n = e.target.valueAsNumber
            if (!Number.isFinite(n)) return
            const valid = normalize(key, n)
            update(
              key === 'volume'
                ? { ...s, volume: s.volume.map((v, i) => (i === index ? valid : v)) }
                : { ...s, [key]: valid },
            )
          }}
          onBlur={(e) => {
            e.target.value = String(value)
          }}
        />
      </label>
    )
  }
  const summary = metrics(model)
  const baseline = pinned && metrics(project(pinned))
  return (
    <>
      <div className={ui.bar}>
        <button aria-pressed={query(s) === query(wholesale)} onClick={() => update(wholesale, true)}>
          A · White-Label Wholesale · $10,000 MOQ
        </button>
        <button aria-pressed={query(s) === query(turnkey)} onClick={() => update(turnkey, true)}>
          B · Done-For-You Turnkey Storefront · $25,000
        </button>
        <button
          onClick={() => {
            update(wholesale, true)
            pin(null)
          }}
        >
          Reset
        </button>
        <button aria-pressed={!!pinned} onClick={() => pin(pinned ? null : s)}>
          {pinned ? 'Remove comparison' : 'Pin for comparison'}
        </button>
      </div>
      <div className={ui.metrics}>
        {Object.entries(summary)
          .slice(0, 6)
          .map(([k, v]) => (
            <div key={k}>
              {k}
              <strong>{v}</strong>
            </div>
          ))}
      </div>
      <div className={ui.dashboard}>
        <section key={revision}>
          <h2>Assumptions</h2>
          <p>Share the current inputs by copying the page URL. Pinned values stay in this tab.</p>
          {sections.map(([title, list], i) => (
            <details key={title} open={i === 0}>
              <summary>{title}</summary>
              <div className={ui.fields}>{list.map((key) => input(key, fields[key]))}</div>
              {i === 0 && (
                <p>
                  Inventory {money((s.initial_commitment_usd * s.inventory) / 100)} · Setup{' '}
                  {money((s.initial_commitment_usd * (100 - s.inventory)) / 100)}
                </p>
              )}
            </details>
          ))}
          <details>
            <summary>Monthly unit demand</summary>
            <div className={ui.fields}>
              {s.volume.map((_, i) => input('volume', 'Month ' + (i + 1), i))}
            </div>
          </details>
        </section>
        <div>
          {baseline && (
            <section>
              <h2>Scenario comparison</h2>
              <table style={{ minWidth: 0 }}>
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Pinned</th>
                    <th>Current</th>
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(summary) as (keyof typeof summary)[]).map((k) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{baseline[k]}</td>
                      <td>{summary[k]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <Chart model={model} />
          <section>
            <h2>Model assumptions</h2>
            <p>
              Each month has 30 days. Demand is evenly distributed across SKUs. Unfilled demand is lost.
              Transit losses reduce billable units. Each delivered unit incurs one fixed fee. Disputes
              reduce gross receipts.
            </p>
            <p>
              Sellable cost spreads landed cost, handling and prorated testing over surviving units.
              Margin also deducts fees and disputes. A dash means the denominator is zero.
            </p>
            <p>
              Opening stock is available immediately. Reorders cover lead time plus safety stock in whole
              lots per SKU, prepaid with testing. Month 12 demand continues for forecasting. Reserves on
              gross sales release after the stated days. Break-even is the first nonnegative month-end
              cash balance after sales.
            </p>
          </section>
        </div>
      </div>
      <section>
        <div className={ui.bar}>
          <h2>Cash flow & inventory</h2>
          <div className={ui.bar}>
            <button onClick={() => download('launch.csv', csv(s), 'text/csv')}>Export CSV</button>
            <button
              onClick={() =>
                download(
                  'launch.json',
                  JSON.stringify({ inputs: s, ...model }, null, 2),
                  'application/json',
                )
              }
            >
              Export JSON
            </button>
          </div>
        </div>
        <div className={ui.scroll}>
          <table className={ui.numeric}>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {model.schedule.map((row) => (
                <tr key={row.month}>
                  {Object.values(row).map((n, i) => (
                    <td key={i}>{i < 7 ? n : money(n)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
