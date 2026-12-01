'use client'

import { useMemo, useState } from 'react'
import { activeMass, massSpectrum, peakError, saltShift } from '@/lib/biophysics/mass'
import { listedBackbone } from '@/lib/biophysics/model'
import { parseBenchNumber } from '@/lib/bench-calculator'
import { useAnalyticalQuery } from './useAnalyticalQuery'

interface Props {
  raw?: string
  name?: string
  slug?: string
  reportedPurity?: string | null
  reportedContent?: string | null
  editable?: boolean
}

export default function AnalyticalMassLab({
  raw,
  name,
  slug,
  editable,
  reportedPurity,
  reportedContent,
}: Props) {
  const q = useAnalyticalQuery()
  const custom = editable && q.seq
  const sequence = custom || listedBackbone(raw)
  const model = useMemo(() => massSpectrum(sequence), [sequence])
  const [salt, setSalt] = useState<keyof typeof saltShift>('Free base')
  const [adjust, setAdjust] = useState(false)
  const [gross, setGross] = useState('')
  const [purity, setPurity] = useState('')
  const [content, setContent] = useState('')
  const [deletions, setDeletions] = useState(true)
  const vial = adjust ? activeMass(Number(gross), Number(purity), Number(content)) : null
  const bench = new URLSearchParams({ vial: vial === null ? '' : String(Number(vial.toPrecision(12))) })
  if (slug && !custom) bench.set('compound', slug)
  const ion = model?.ions[q.z - 1]
  const expected = q.neutral ? model?.mass : ion?.mz
  const error = expected && q.peak ? peakError(q.peak, expected) : null
  const observedX =
    model && !q.neutral && q.peak > 0 && q.peak <= model.ions[0].mz
      ? 12 + (480 * q.peak) / model.ions[0].mz
      : null
  const unit = q.neutral ? 'Da' : 'm/z'
  const field = 'rounded border border-hairline-strong bg-panel px-2 py-1 text-ink'
  const label = custom ? 'Entered sequence' : (name ?? 'Sequence')
  return (
    <section
      id="mass-lab"
      className="bench-well my-4 space-y-3 p-4 text-sm text-ink tabular-nums"
      aria-label="Analytical mass lab"
    >
      <h3 className="text-lg font-semibold">Analytical mass lab</h3>
      {editable && (
        <form
          key={q.seq}
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            q.update({ seq: String(new FormData(e.currentTarget).get('seq') ?? '').toUpperCase() })
          }}
        >
          <label>
            Standard one-letter sequence
            <input
              name="seq"
              defaultValue={q.seq}
              maxLength={512}
              pattern="[ACDEFGHIKLMNPQRSTVWYacdefghiklmnpqrstvwy]*"
              className={field + ' block'}
            />
          </label>
          <button className={field}>Analyze sequence</button>
        </form>
      )}
      <p className="text-ink-muted">
        {label} · Linear, unmodified backbone model with free termini. Caps, conjugates, disulfides and
        annotated substitutions are excluded. A mass match alone cannot establish identity or purity.
      </p>
      {raw && !custom && raw !== sequence && (
        <p className="break-words text-xs text-ink-muted">Catalog notation: {raw}</p>
      )}
      {model && ion ? (
        <>
          <p className="break-all font-scientific">{sequence}</p>
          <p>
            {model.formula} · Monoisotopic {model.mass.toFixed(5)} Da · Average {model.average.toFixed(3)} Da
          </p>
          <label>
            Salt model{' '}
            <select
              className={field}
              value={salt}
              onChange={(e) => setSalt(e.target.value as keyof typeof saltShift)}
            >
              {Object.keys(saltShift).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <p>
            One-equivalent formula mass {(model.mass + saltShift[salt]).toFixed(5)} Da (shift +
            {saltShift[salt].toFixed(5)} Da). ESI predictions use the desalted backbone.
          </p>
          <figure className="rounded-xl border border-hairline bg-panel p-3 sm:p-4">
            <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">Predicted ESI spectrum</span>
              <span className="font-scientific text-accent">
                {ion.z}+ · {ion.mz.toFixed(5)} m/z
              </span>
            </figcaption>
            <svg
              viewBox="0 0 520 105"
              role="img"
              aria-label="Theoretical positive ESI stick spectrum"
              className="w-full max-w-2xl"
            >
              <title>Theoretical ion positions</title>
              <desc>
                Horizontal position represents m/z. Tall sticks are intact ions. Short sticks are
                single-deletion candidates for the selected charge. Heights are schematic.
              </desc>
              <path d="M10 83H502" stroke="var(--ink-muted)" />
              {deletions &&
                ion.deletions.map((d) => {
                  const x = 12 + (480 * d.mz) / model.ions[0].mz
                  return <path key={d.code} d={`M${x} 82v-18`} stroke="var(--ink-muted)" />
                })}
              {model.ions.map((i) => {
                const x = 12 + (480 * i.mz) / model.ions[0].mz
                return (
                  <g key={i.z}>
                    <path
                      d={`M${x} 82V26`}
                      stroke={q.z === i.z ? 'var(--accent)' : 'var(--ink)'}
                      strokeWidth={q.z === i.z ? 4 : 2}
                    />
                    <text x={x} y="20" fill="var(--ink)" textAnchor="middle" fontSize="12">
                      {i.z}+
                    </text>
                  </g>
                )
              })}
              {observedX !== null && (
                <g stroke="var(--residue-special)">
                  <path d={`M${observedX} 30v53`} strokeWidth="2" strokeDasharray="3 3" />
                  <path d={`M${observedX - 4} 29l4-5 4 5-4 5z`} fill="var(--residue-special)" />
                </g>
              )}
              <text x="12" y="100" fill="var(--ink-muted)" fontSize="11">
                0
              </text>
              <text x="502" y="100" textAnchor="end" fill="var(--ink-muted)" fontSize="11">
                {model.ions[0].mz.toFixed(2)} m/z
              </text>
            </svg>
            {q.peak > 0 && !q.neutral && (
              <p className="text-xs text-ink-muted">
                {observedX === null ? 'Observed peak above plotted range' : '◆ Observed peak'} · {q.peak} m/z
              </p>
            )}
          </figure>
          <div className="flex flex-wrap gap-2" role="group" aria-label="ESI charge state">
            {model.ions.map((i) => (
              <button
                key={i.z}
                aria-pressed={q.z === i.z}
                className={
                  field +
                  ' min-h-10 aria-pressed:border-accent aria-pressed:font-bold aria-pressed:text-accent'
                }
                onClick={() => q.update({ z: String(i.z) })}
              >
                {i.z}+ · {i.mz.toFixed(4)}
              </button>
            ))}
          </div>
          <label className="block">
            <input type="checkbox" checked={deletions} onChange={(e) => setDeletions(e.target.checked)} />{' '}
            Show single-residue deletion candidates
          </label>
          <form
            key={q.peak}
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const value = new FormData(e.currentTarget).get('peak')
              q.update({
                peak: value ? String(Number(value)) : '',
                ...(editable && sequence ? { seq: sequence } : {}),
              })
            }}
          >
            <label>
              Observed peak
              <input
                id="mass-lab-observed"
                name="peak"
                type="number"
                min="0.000001"
                max="1000000000"
                step="any"
                defaultValue={q.peak || ''}
                className={field + ' block'}
              />
            </label>
            <label>
              Observation type{' '}
              <select
                className={field}
                value={q.neutral ? 'Da' : 'mz'}
                onChange={(e) => q.update({ unit: e.target.value })}
              >
                <option value="mz">Ion m/z</option>
                <option value="Da">Neutral mass (Da)</option>
              </select>
            </label>
            <button className={field}>Check peak</button>
          </form>
          {error && expected && (
            <div role="status" className="rounded-lg border border-hairline bg-panel p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong>{q.neutral ? 'Neutral mass comparison' : `Peak comparison · ${q.z}+`}</strong>
                <button
                  type="button"
                  className="text-xs text-accent underline"
                  onClick={() => {
                    q.update({ peak: '' })
                    requestAnimationFrame(() => document.getElementById('mass-lab-observed')?.focus())
                  }}
                >
                  Clear peak
                </button>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {[
                  ['Observed', `${q.peak} ${unit}`],
                  ['Predicted', `${expected.toFixed(5)} ${unit}`],
                  ['Observed − predicted', `${error.delta.toFixed(5)} ${unit}`],
                  ['Relative error', `${error.ppm.toFixed(1)} ppm`],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-ink-muted">{term}</dt>
                    <dd className="mt-1 break-words font-scientific">{value}</dd>
                  </div>
                ))}
              </dl>
              {!q.neutral && (
                <p className="mt-2 text-xs text-ink-muted">
                  {(error.delta * q.z).toFixed(5)} Da neutral equivalent
                </p>
              )}
            </div>
          )}
          {deletions && (
            <details>
              <summary className="cursor-pointer">Deletion assignments at {q.z}+</summary>
              <ul>
                {ion.deletions.map((d) => (
                  <li key={d.code}>
                    {d.code} at {d.sites.join(', ')} · {d.mz.toFixed(5)} m/z
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      ) : (
        <p>Mass predictions require a fully identified standard backbone.</p>
      )}
      <label className="block">
        <input type="checkbox" checked={adjust} onChange={(e) => setAdjust(e.target.checked)} /> Estimate
        purity-adjusted active mass
      </label>
      {adjust && (
        <div className="space-y-2">
          <p>
            Use independent HPLC purity and net peptide content percentages. Confirm their reporting basis on
            the lot certificate before multiplying.
          </p>
          {reportedPurity &&
            reportedContent &&
            /^\d+(?:\.\d+)?$/.test(reportedPurity) &&
            /^\d+(?:\.\d+)?$/.test(reportedContent) && (
              <button
                className={field}
                onClick={() => {
                  setPurity(reportedPurity)
                  setContent(reportedContent)
                }}
              >
                Use reported HPLC purity ({reportedPurity}%) and peptide content ({reportedContent}%)
              </button>
            )}
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Gross vial mass (mg)', value: gross, set: setGross },
              { label: 'HPLC purity (%)', value: purity, set: setPurity },
              { label: 'Net peptide content (%)', value: content, set: setContent },
            ].map((f) => (
              <label key={f.label}>
                {f.label}
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  className={field + ' block w-28'}
                />
              </label>
            ))}
          </div>
          {vial !== null && parseBenchNumber(String(vial)) > 0 ? (
            <p>
              {vial.toPrecision(6)} mg ·{' '}
              <a className="text-accent underline" href={'/tools/reconstitution-calculator?' + bench}>
                Use adjusted mass in calculator
              </a>
            </p>
          ) : (
            <p>Enter a positive vial mass and percentages up to 100.</p>
          )}
        </div>
      )}
    </section>
  )
}
