'use client'

import { useMemo, useState } from 'react'
import { listedBackbone, modifiedSolutionProfile } from '@/lib/biophysics/model'
import { globalAlignment } from '@/lib/biophysics/alignment'
import { useAnalyticalQuery } from './useAnalyticalQuery'

interface Entry {
  name: string
  slug: string
  sequence?: string
}
const colors = ['var(--gfx-accent)', 'var(--residue-acidic)', 'var(--residue-special)', 'var(--residue-basic)']
const dashes = [undefined, '6 2', '2 2', '8 2 2 2']

export default function CompareBiophysicsPanel({ entries }: { entries: Entry[] }) {
  const q = useAnalyticalQuery()
  const [window, setWindow] = useState(7)
  const models = useMemo(
    () =>
      entries.flatMap((e) => {
        const seq = listedBackbone(e.sequence)
        return seq ? [{ ...e, seq, ...modifiedSolutionProfile(seq, window, {
          acetylN: /^Ac\s*-/i.test(e.sequence ?? ''), amideC: /-\s*NH2$/i.test(e.sequence ?? ''),
        }) }] : []
      }),
    [entries, window],
  )
  const pairs = useMemo(
    () =>
      models.flatMap((a, i) =>
        models.slice(i + 1).map((b) => ({ a, b, diff: globalAlignment(a.seq, b.seq) })),
      ),
    [models],
  )
  if (!models.length)
    return <p className="my-4 text-sm">No standard backbones available for titration or alignment.</p>
  const chargeLimit = Math.max(
    1,
    ...models.map((m) => Math.ceil(Math.max(m.curve[0].charge, -m.curve[140].charge))),
  )
  const x = (fraction: number) => 28 + 444 * fraction
  const y = (value: number, limit: number) => 66 - (52 * value) / limit
  return (
    <section
      aria-label="Biophysical comparator"
      className="bench-well my-4 space-y-3 p-4 text-sm text-ink tabular-nums"
    >
      <h2 className="text-xl font-semibold">Biophysical comparator</h2>
      <p>
        Estimates include explicit Ac- and -NH2 termini on the listed backbone. Other modifications can change
        charge and pI.
      </p>
      {entries
        .filter((e) => !models.some((m) => m.slug === e.slug))
        .map((e) => (
          <p key={e.slug}>{e.name} · Standard backbone unavailable</p>
        ))}
      <label>
        pH cursor {q.ph.toFixed(1)}{' '}
        <input
          type="range"
          min="0"
          max="14"
          step="0.1"
          value={q.ph}
          onChange={(e) => q.update({ ph: e.target.value })}
        />
      </label>
      <label className="block">
        Hydropathy window{' '}
        <select
          className="rounded border border-hairline-strong bg-panel p-1"
          value={window}
          onChange={(e) => setWindow(Number(e.target.value))}
        >
          {[1, 3, 5, 7, 9].map((n) => (
            <option key={n} value={n}>
              {n} residues
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        {(['charge', 'hydropathy'] as const).map((kind) => {
          const charge = kind === 'charge'
          const limit = charge ? chargeLimit : 4.5
          const title = charge ? 'Net charge across pH' : 'Mean Kyte–Doolittle hydropathy'
          return (
            <figure key={kind}>
              <figcaption>{title}</figcaption>
              <svg viewBox="0 0 500 145" className="w-full" role="img" aria-label={title}>
                <title>{title}</title>
                <desc>
                  {charge
                    ? 'pH 0 to 14. Circles mark isoelectric points.'
                    : 'Position normalized from first to last residue. Edge windows contain fewer residues.'}
                </desc>
                <path d="M28 14v104h444M28 66h444" fill="none" stroke="var(--gfx-muted)" />
                {[limit, 0, -limit].map((v) => (
                  <text key={v} x="25" y={y(v, limit) + 4} fontSize="11" textAnchor="end" fill="var(--gfx-ink)">
                    {v}
                  </text>
                ))}
                {charge && (
                  <path d={`M${x(q.ph / 14)} 14v104`} stroke="var(--gfx-muted)" strokeDasharray="2 2" />
                )}
                {models.map((m, i) => {
                  const values = charge ? m.curve.map((pt) => pt.charge) : m.hydropathy.map((pt) => pt.kd)
                  const coords = values
                    .map((v, j) =>
                      [x(values.length === 1 ? 0.5 : j / (values.length - 1)), y(v, limit)].join(','),
                    )
                    .join(' ')
                  return (
                    <g key={m.slug} stroke={colors[i]} fill="none">
                      <polyline points={coords} strokeWidth="2" strokeDasharray={dashes[i]} />
                      {charge && m.pi !== null && <circle cx={x(m.pi / 14)} cy={66} r="3" fill="var(--panel)" />}
                      {values.length === 1 && <circle cx={x(0.5)} cy={y(values[0], limit)} r="2" />}
                    </g>
                  )
                })}
                <text x="28" y="137" fill="var(--gfx-ink)" fontSize="12">
                  {charge ? 'pH 0' : 'First residue'}
                </text>
                <text x="472" y="137" textAnchor="end" fill="var(--gfx-ink)" fontSize="12">
                  {charge ? 'pH 14' : 'Last residue'}
                </text>
              </svg>
            </figure>
          )
        })}
      </div>
      <ul>
        {models.map((m, i) => (
          <li key={m.slug}>
            <svg width="24" height="8" className="mr-2 inline" aria-hidden="true">
              <path d="M0 4h24" stroke={colors[i]} strokeWidth="2" strokeDasharray={dashes[i]} />
            </svg>
            {m.name} · pI {m.pi?.toFixed(2) ?? 'no unique crossing'} · charge {m.curve[Math.round(q.ph * 10)].charge.toFixed(2)} at pH{' '}
            {q.ph.toFixed(1)}
          </li>
        ))}
      </ul>
      <details>
        <summary>Hydropathy values by residue</summary>
        {models.map((m) => (
          <p className="break-words" key={m.slug}>
            {m.name} · {m.hydropathy.map((pt) => `${pt.pos}: ${pt.kd.toFixed(2)}`).join(' · ')}
          </p>
        ))}
      </details>
      {pairs.map(({ a, b, diff }) => (
        <details key={a.slug + '/' + b.slug}>
          <summary>
            {a.name} / {b.name} · {diff.identity.toFixed(1)}% identity
          </summary>
          <p>
            Global BLOSUM62 alignment · linear gap −5 · score {diff.score}. | identical, : positive
            substitution, · gap.
          </p>
          <pre tabIndex={0} className="overflow-x-auto rounded bg-panel p-2">
            {[diff.left, diff.marks, diff.right].join('\n')}
          </pre>
          <p>
            Identical runs of ≥2 alignment columns:{' '}
            {diff.spans.map((s) => `${s.start}–${s.end}`).join(', ') || 'None'}
          </p>
        </details>
      ))}
    </section>
  )
}
