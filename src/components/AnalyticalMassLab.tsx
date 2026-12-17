'use client'

import { useResidueInspection } from './ResidueInspection'
import MassSpecVerificationSvg from './MassSpecVerificationSvg'
import { useMemo, useState } from 'react'
import { activeMass, deletionPeaks, massSpectrum, peakError, saltShift } from '@/lib/biophysics/mass'
import { catalogSequence, toolHref } from '@/lib/tool-handoff'
import { parseBenchNumber } from '@/lib/bench-calculator'
import { useAnalyticalQuery } from './useAnalyticalQuery'

interface Props {
  mw?: number
  raw?: string
  name?: string
  slug?: string
  reportedPurity?: string | null
  reportedContent?: string | null
  editable?: boolean
  /** Outline level of the "Analytical mass lab" heading where it sits on the page. */
  headingLevel?: 2 | 3
}

export default function AnalyticalMassLab({
  mw,
  raw,
  name,
  slug,
  editable,
  reportedPurity,
  reportedContent,
  headingLevel = 3,
}: Props) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const q = useAnalyticalQuery()
  const custom = editable && q.handoff.seq
  const sequence = custom || catalogSequence(raw) || ''
  const model = useMemo(() => massSpectrum(sequence), [sequence])
  const salt = q.handoff.salt ?? 'Free base'
  const [adjust, setAdjust] = useState(false)
  const [gross, setGross] = useState('')
  const [purity, setPurity] = useState('')
  const [content, setContent] = useState('')
  const [deletions, setDeletions] = useState(true)
  const vial = adjust ? activeMass(Number(gross), Number(purity), Number(content)) : null
  const state = {
    seq: sequence, compound: custom ? q.handoff.compound : slug ?? q.handoff.compound, mw: custom ? q.handoff.mw : mw ?? q.handoff.mw,
    salt, vial: adjust ? vial ?? undefined : editable ? q.handoff.vial : undefined,
  }
  const ion = model?.ions[q.z - 1]
  const inspection = useResidueInspection()
  const peaks = useMemo(() => ion ? deletionPeaks(ion) : [], [ion])
  const activeSite = inspection.active + 1
  const activePeak = peaks.find(peak => peak.sites.some(site => site.position === activeSite))
  const expected = q.neutral ? model?.mass : ion?.mz
  const error = expected && q.peak ? peakError(q.peak, expected) : null
  const observedX =
    model && !q.neutral && q.peak > 0 && q.peak <= model.ions[0].mz
      ? 12 + (480 * q.peak) / model.ions[0].mz
      : null
  const unit = q.neutral ? 'Da' : 'm/z'
  const field = 'min-h-11 min-w-11 rounded border border-hairline-strong bg-panel px-2 py-1 text-ink'
  const label = custom ? q.handoff.compound ?? 'Entered sequence' : (name ?? 'Sequence')
  return (
    <section
      id="mass-lab"
      className="bench-well my-4 space-y-3 p-4 sm:p-5 text-small text-ink tabular-nums"
      aria-label="Analytical mass lab"
    >
      <Heading className="text-h3 font-semibold">Analytical mass lab</Heading>
      <nav aria-label="Analytical tools" className="flex flex-wrap gap-x-4 text-accent underline [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
        {!editable && <a href={toolHref('coa', state)}>Verify in COA Decoder</a>}
        {model && <a href={toolHref('forge', state)}>Open in PeptideForge</a>}
        <a href={toolHref('calculator', state)}>Open in Calculator</a>
      </nav>
      {editable && (
        <form
          key={q.handoff.seq}
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            q.update({ seq: String(new FormData(e.currentTarget).get('seq') ?? '').toUpperCase().replace(/^AC-/, 'Ac-'), compound: '', mw: '', vial: '' })
          }}
        >
          <label>
            One-letter sequence (optional Ac- and -NH2 caps)
            <input
              name="seq"
              defaultValue={q.handoff.seq ?? ''}
              maxLength={519}
              pattern="([Aa][Cc]-)?[ACDEFGHIKLMNPQRSTVWYacdefghiklmnpqrstvwy]{1,512}(-[Nn][Hh]2)?"
              className={field + ' block'}
            />
          </label>
          <button className={field}>Analyze sequence</button>
        </form>
      )}
      <p className="text-ink-muted">
        {label} · Linear backbone model with free termini unless Ac- or -NH2 is explicit. Conjugates, disulfides and
        annotated substitutions are excluded. A mass match alone cannot establish identity or purity.
      </p>
      {editable && (q.handoff.mw || q.handoff.vial) && <p className="text-small text-ink">
        {[q.handoff.mw && `Reference molecular weight ${q.handoff.mw} Da`, q.handoff.vial && `Transferred vial mass ${q.handoff.vial} mg`].filter(Boolean).join(' · ')}
      </p>}
      {raw && !custom && raw !== sequence && (
        <p className="break-words text-small text-ink-muted">Catalog notation: {raw}</p>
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
              onChange={(e) => q.update({ salt: e.target.value })}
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
          <figure className="rounded-md border border-hairline bg-panel p-3 sm:p-4">
            <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">Predicted ESI spectrum</span>
              <span className="font-scientific text-accent">
                {ion.z}+ · {ion.mz.toFixed(5)} m/z
              </span>
            </figcaption>
            <MassSpecVerificationSvg model={model} ion={ion} peaks={deletions ? peaks : []} inspection={inspection} observedX={observedX} />
            {deletions && activePeak && (
              <p className="my-2 font-scientific text-small text-ink" aria-live="polite">
                Deletion at {activePeak.sites.map(site => site.code + site.position).join(' / ')} · {activePeak.mz.toFixed(5)} m/z
                {' · '}Neutral loss {activePeak.loss.toFixed(5)} Da · Shift {activePeak.shift.toFixed(5)} m/z ({ion.z}+)
              </p>
            )}
            {q.peak > 0 && !q.neutral && (
              <p className="text-small text-ink-muted">
                {observedX === null ? 'Observed peak above plotted range' : '◆ Observed peak'} · {q.peak} m/z
              </p>
            )}
          {error && expected && (
            <div role="status" className="rounded-md border border-hairline bg-panel p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong>{q.neutral ? 'Neutral mass comparison' : `Peak comparison · ${q.z}+`}</strong>
                <button
                  type="button"
                  className="text-small text-accent underline"
                  onClick={() => {
                    q.update({ peak: '' })
                    requestAnimationFrame(() => document.getElementById('mass-lab-observed')?.focus())
                  }}
                >
                  Clear peak
                </button>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-small sm:grid-cols-4">
                {[
                  ['Observed', `${q.peak} ${unit}`],
                  ['Predicted', `${expected.toFixed(5)} ${unit}`],
                  ['Observed − predicted', `${error.delta.toFixed(5)} ${unit}`],
                  ['Relative error', `${error.ppm.toFixed(1)} ppm`],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-ink-muted">{term === 'Observed' && observedX !== null && <span aria-hidden="true" style={{ color: 'var(--residue-special)' }}>◆ </span>}{term}</dt>
                    <dd className="mt-1 break-words font-scientific">{value}</dd>
                  </div>
                ))}
              </dl>
              {!q.neutral && (
                <p className="mt-2 text-small text-ink-muted">
                  {(error.delta * q.z).toFixed(5)} Da neutral equivalent
                </p>
              )}
            </div>
          )}
          </figure>
          <div className="flex flex-wrap gap-2" role="group" aria-label="ESI charge state">
            {model.ions.map((i) => (
              <button
                key={i.z}
                type="button"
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
          <label className="flex min-h-11 items-center gap-2">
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

          {deletions && peaks.length > 0 && (
            <details>
              <summary className="cursor-pointer py-3">Deletion assignments at {q.z}+</summary>
              <ul className="mt-2 grid gap-1">
                {peaks.map(peak => (
                  <li key={peak.loss} className="flex flex-wrap items-center gap-1 border-t border-hairline py-1">
                    <span className="mr-2 font-scientific">{peak.mz.toFixed(5)} m/z</span>
                    {peak.sites.map(({ position, code }) => (
                      <button type="button" key={position} aria-label={`${code}${position} deletion at ${peak.mz.toFixed(5)} m/z`}
                        aria-pressed={inspection.selected + 1 === position}
                        className={field + (activeSite === position ? ' font-bold underline' : '')}
                        onPointerEnter={event => { if (event.pointerType === 'mouse') inspection.hover(position - 1) }}
                        onPointerLeave={() => inspection.hover(null)}
                        onFocus={() => inspection.select(position - 1)} onClick={() => inspection.select(position - 1)}>
                        {code}{position}
                      </button>
                    ))}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      ) : (
        <p>Mass predictions require a fully identified standard backbone.</p>
      )}
      <label className="flex min-h-11 items-center gap-2">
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
              <a className="text-accent underline" href={toolHref('calculator', state)}>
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
