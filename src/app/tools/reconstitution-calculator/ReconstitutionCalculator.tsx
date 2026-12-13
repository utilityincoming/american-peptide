'use client'

import { track } from '@vercel/analytics'
import { parseToolState, toolHref, type ToolState } from '@/lib/tool-handoff'
import CitationExportBar from '@/components/CitationExportBar'
import MindfulPartnerBridge from '@/components/MindfulPartnerBridge'
import { formatBenchValue, parseBenchNumber, parseBenchQuery, serializeBenchQuery } from '@/lib/bench-calculator'
import SyringePrecisionSvg from '@/components/SyringePrecisionSvg'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLoadOnHydrate } from '@/lib/use-hydrated'
import Link from 'next/link'
import { Syringe, AlertTriangle, ArrowRight, Link2, ClipboardCopy, Sparkles } from 'lucide-react'
import OfflineStatus from '@/components/OfflineStatus'
import FaqAccordion from '@/components/FaqAccordion'
import { RECON_FAQS } from './faqs'
import { mgToMcg, reconstitute } from '@/lib/reconstitution'
import PresetReview from '@/components/PresetReview'
import { RECON_PRESETS } from '@/lib/reconstitution-presets'
import { SCOPE_NOTES } from '@/lib/evidence/types'
import { refLookup, type PeptideRef } from '@/lib/peptide-ref'

const VIAL_PRESETS = [2, 5, 10, 15]
const WATER_PRESETS = [1, 2, 3]
const DOSE_PRESETS = [100, 250, 500, 1000, 2000, 2500, 5000]
const REF_VIALS = [2, 5, 10]
const REF_WATERS = [1, 2, 3, 5]

export default function ReconstitutionCalculator({ peptides }: { peptides: PeptideRef[] }) {
  const getPeptideBySlug = useMemo(() => refLookup(peptides), [peptides])
  const [source, setSource] = useState<ToolState>({})
  const [vialMg, setVialMg] = useState('5')
  const [doseMcg, setDoseMcg] = useState('250')
  const [concentrationDraft, setConcentrationDraft] = useState<string | null>(null)
  const [waterMl, setWaterMl] = useState('2')
  const [compoundCtx, setCompoundCtx] = useState<{
    slug: string
    name: string
    mw?: number
  } | null>(null)

  // Only start writing the URL after the user actually changes something, so a
  // freshly-opened page keeps a clean URL. Hydration from a shared link does not
  // set this flag; the incoming params are simply consumed.
  const dirty = useRef(false)

  const markDirty = () => {
    dirty.current = true
  }
  const changeVial = (v: string) => {
    markDirty()
    setVialMg(v)
  }
  const changeDose = (v: string) => {
    markDirty()
    setDoseMcg(v)
  }
  const changeWater = (v: string) => {
    markDirty()
    setWaterMl(v)
  }

  // Hydrate state from the URL once, on mount, from explicit compound/mw and
  // vial/dose/water params. This does not mark the page dirty, so an unshared
  // visit leaves the URL untouched.
  useLoadOnHydrate(() => {
    setSource(parseToolState(window.location.search))
    const state = parseBenchQuery(window.location.search)
    const compoundSlug = state.compound
    if (compoundSlug) {
      const pep = getPeptideBySlug(compoundSlug)
      const preset = RECON_PRESETS.find((x) => x.slug === compoundSlug)
      if (preset) {
        setVialMg(String(preset.vialMg))
        setDoseMcg(String(preset.doseMcg))
        setWaterMl(String(preset.waterMl))
      }
      setCompoundCtx({
        slug: compoundSlug,
        name: pep?.name ?? preset?.name ?? compoundSlug,
        mw: state.mw ?? pep?.molecularWeight,
      })
    }
    if (state.vial !== undefined) setVialMg(state.vial)
    if (state.dose !== undefined) setDoseMcg(state.dose)
    if (state.water !== undefined) setWaterMl(state.water)
  })

  const params = new URLSearchParams(serializeBenchQuery({
    vial: vialMg, dose: doseMcg, water: waterMl,
    compound: compoundCtx?.slug, mw: compoundCtx?.mw,
  }))
  if (source.seq) params.set('seq', source.seq)
  if (source.salt) params.set('salt', source.salt)
  if (source.mw) params.set('mw', String(source.mw))
  const query = params.toString()

  // The Agent hand-off: /research auto-asks ?q= and scopes to ?ctx= (see
  // src/components/AgentPrompt.tsx for the same contract).
  const agentQuestion = compoundCtx
    ? `How stable is ${compoundCtx.name} after reconstitution, and how should the solution be stored?`
    : 'How stable are research peptides after reconstitution with bacteriostatic water, and how should they be stored?'
  const agentHandoffHref = `/research?q=${encodeURIComponent(agentQuestion)}${
    compoundCtx ? `&ctx=${encodeURIComponent(`compound:${compoundCtx.slug}`)}` : ''
  }`
  useEffect(() => {
    if (dirty.current) window.history.replaceState(null, '', `?${query}${window.location.hash}`)
  }, [query])

  const calc = useMemo(() => {
    const vial = parseBenchNumber(vialMg)
    const dose = parseBenchNumber(doseMcg)
    const water = parseBenchNumber(waterMl)
    const vialMcg = mgToMcg(vial)
    return {
      vial,
      dose,
      water,
      vialMcg,
      ...reconstitute({ vialAmount: vialMcg, dose, waterMl: water }),
    }
  }, [vialMg, doseMcg, waterMl])

  const hasDraw = calc.unitsPerInjection > 0
  const completionSent = useRef(false)
  useEffect(() => {
    if (!dirty.current || completionSent.current || !hasDraw) return
    // Allow multi-character edits to settle before counting one completed calculation.
    const timer = window.setTimeout(() => {
      completionSent.current = true
      track('reconstitution_calculation_completed')
    }, 750)
    return () => window.clearTimeout(timer)
  }, [hasDraw, vialMg, waterMl, doseMcg])

  const benchSummary = hasDraw
    ? `${formatBenchValue(calc.vial)} mg vial + ${formatBenchValue(calc.water, 6, 1)} mL diluent = ${formatBenchValue(calc.concentrationPerMl)} mcg/mL → ${formatBenchValue(calc.dose)} mcg = ${formatBenchValue(calc.unitsPerInjection)} units (${formatBenchValue(calc.volumePerInjectionMl, 6, 2)} mL), ${formatBenchValue(calc.dosesPerVial)} doses/vial`
    : ''

  const onConcentrationEdit = (raw: string) => {
    setConcentrationDraft(raw)
    const concentration = parseBenchNumber(raw)
    const water = concentration && calc.vialMcg ? String(Number((calc.vialMcg / concentration / 10).toPrecision(12))) : ''
    if (parseBenchNumber(water)) changeWater(water)
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* ── Page identity ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-accent/15">
          <Syringe className="h-4 w-4 text-accent" strokeWidth={1.75} />
        </div>
        <span className="text-sm font-medium">Reconstitution Calculator</span>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-8 md:px-6">
        {/* ── Offline status / install ── */}
        <OfflineStatus />

        {/* ── Beta calculator link ── */}
        <Link
          href="/tools/calculator-beta"
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-hairline bg-fill px-4 py-2.5 text-xs transition-colors hover:border-accent/25 hover:bg-fill-strong"
        >
          <span className="text-ink-subtle">
            <span className="font-semibold text-accent">New ·</span> Try the
            beta calculator — GLP-1 pen mode, peptide presets &amp; a reverse-dose solver
          </span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" />
        </Link>

        {/* ── Page heading (SEO) ── */}
        <div className="mb-8">
          <h1 className="mb-3 text-3xl font-bold tracking-tight md:text-4xl">
            Peptide Reconstitution Calculator
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-subtle md:text-base">
            Calculate bacteriostatic water volume, peptide concentration, and dose volume on
            a U-100 insulin syringe. Inputs and results update in real time — installable as
            an app for offline bench use.
          </p>
        </div>

        {/* ── Inputs ── */}
        <section className="mb-6 rounded-2xl border border-hairline bg-fill p-5 md:p-6 [&_:is(button,input):focus-visible]:outline-2 [&_:is(button,input):focus-visible]:outline-offset-2 [&_:is(button,input):focus-visible]:outline-accent">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-accent">
              Inputs
            </h2>
            <div className="flex flex-wrap gap-2">
              <CopyButton label="Copy Share Link" icon={Link2} text={() => {
                const url = new URL(window.location.href)
                url.search = query
                return url.href
              }} />
              <CopyButton label="Copy Bench Summary" icon={ClipboardCopy} text={() => benchSummary} disabled={!hasDraw} />
            </div>
          </div>

          {compoundCtx && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent/[0.06] px-3.5 py-2.5 text-xs text-ink/70">
              <span>
                Compound handoff:{' '}
                <Link
                  href={`/catalog/${compoundCtx.slug}`}
                  className="font-semibold text-accent hover:underline"
                >
                  {compoundCtx.name}
                </Link>
                {compoundCtx.mw ? (
                  <span className="ml-2 font-mono text-ink/60">
                    MW {compoundCtx.mw.toLocaleString()} Da
                  </span>
                ) : null}
              </span>
              <Link
                href={`/catalog/${compoundCtx.slug}`}
                className="text-[11px] font-medium text-accent hover:underline"
              >
                Back to monograph →
              </Link>
              <PresetReview slug={compoundCtx.slug} />
            </div>
          )}

          {/* ── Research-use disclaimer ── */}
          <p className="mb-6 text-[10px] leading-relaxed text-ink-subtle">
            Preset vial sizes and volumes reflect how these compounds are commonly supplied and
            dissolved for laboratory research. Amounts are calculation reference points only — not
            dosing guidance or medical advice. Adjust any field freely.
          </p>

          <div className="grid gap-6 md:grid-cols-2">
            <NumberField
              label="Peptide amount in vial"
              unit="mg"
              value={vialMg}
              onChange={changeVial}
              presets={VIAL_PRESETS}
              presetLabel={(n) => `${n} mg`}
              onPreset={(n) => changeVial(String(n))}
            />
            <NumberField
              label="Desired dose per injection"
              unit="mcg"
              value={doseMcg}
              onChange={changeDose}
              presets={DOSE_PRESETS}
              presetLabel={(n) => (n >= 1000 ? `${n / 1000}mg` : `${n}mcg`)}
              onPreset={(n) => changeDose(String(n))}
            />
            <NumberField
              label="Bacteriostatic water to add"
              unit="mL"
              value={waterMl}
              onChange={changeWater}
              presets={WATER_PRESETS}
              presetLabel={(n) => `${n} mL`}
              onPreset={(n) => changeWater(String(n))}
              hint="Water volume and concentration update together."
            />
            <NumberField
              label="Desired concentration"
              unit="mcg per 0.1 mL"
              value={concentrationDraft ?? (calc.concentrationPerTick ? String(Number(calc.concentrationPerTick.toPrecision(10))) : '')}
              onChange={onConcentrationEdit}
              onBlur={() => setConcentrationDraft(null)}
              hint="Auto-calculated from water volume; type to override."
            />
          </div>
        </section>

        {source.seq && <p className="mb-4 text-sm text-ink tabular-nums">
          Analytical sequence · {source.salt ?? 'Free base'} ·{' '}
          <Link className="underline" href={toolHref('coa', { ...source, vial: parseBenchNumber(vialMg) })}>Inspect mass spectrum</Link>
        </p>}
        <CitationExportBar snapshot={{ title: 'Reconstitution calculator', path: '/tools/reconstitution-calculator?' + query,
          references: [{ label: 'U-100 conversion methodology', href: 'https://americanpeptide.com/tools/reconstitution-calculator' }], summary: { vialMg, waterMl, doseMcg, ...calc } }} />
        <section aria-label="Bench results" className="mb-6 grid gap-3 sm:grid-cols-3">
          <ResultCard label="Concentration" value={calc.concentrationPerMl ? formatBenchValue(calc.concentrationPerMl) : '—'} unit="mcg/mL"
            detail={calc.concentrationPerMl ? `${formatBenchValue(calc.concentrationPerMl / 100)} mcg/unit` : undefined} />
          <ResultCard label="Draw volume" value={hasDraw ? formatBenchValue(calc.unitsPerInjection) : '—'} unit="units"
            detail={hasDraw ? `${formatBenchValue(calc.volumePerInjectionMl, 6, 2)} mL` : undefined} highlight />
          <ResultCard label="Total doses per vial" value={hasDraw ? formatBenchValue(calc.dosesPerVial) : '—'} unit="whole doses" />
        </section>
        <p className="-mt-3 mb-6 text-[10px] leading-relaxed text-ink-subtle">
          {SCOPE_NOTES.reference} Laboratory research use only.
        </p>

        {/* Hand-off to the Peptide Agent: the follow-up question people have
            once the numbers are done. One click asks it, scoped to the compound
            when the calculator was opened from a monograph. */}
        <Link
          href={agentHandoffHref}
          onClick={() => track('calculator_agent_handoff', { compound: compoundCtx?.slug ?? 'none' })}
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent/[0.06] px-4 py-3 text-sm transition-colors hover:border-accent/40"
        >
          <span className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              <span className="font-semibold text-accent">Ask the Peptide Agent: </span>
              <span className="text-ink">{agentQuestion}</span>
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        </Link>

        <section className="bench-panel mb-6 p-4 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.15em] text-accent">
            U-100 syringe units to mL
          </h2>
          <p className="mb-3 text-sm text-ink-muted">On a U-100 scale, divide units by 100 to get milliliters. For example, a 25-unit research sample occupies 0.25 mL. Its peptide mass depends on the solution concentration.</p>
          <SyringePrecisionSvg units={calc.unitsPerInjection} />
        </section>

        <MindfulPartnerBridge variant="calculator" slug={compoundCtx?.slug} compoundName={compoundCtx?.name} vialSize={parseBenchNumber(vialMg)} />

        {/* ── Reference table ── */}
        <section className="mb-10 rounded-2xl border border-hairline bg-fill p-5 md:p-6">
          <h2 id="quick-reference" className="mb-1 text-sm font-semibold uppercase tracking-[0.15em] text-accent">
            Quick Reference
          </h2>
          <p className="mb-4 text-xs text-ink-subtle">
            Concentration in mcg per 0.1 mL by vial size and water volume. Your current
            selection is highlighted.
          </p>
          <ReferenceTable currentVial={calc.vial} currentWater={calc.water} />
        </section>

        {/* ── Literacy: choosing water volume ── explains the one judgement call
            the calculator can't make for the reader. Pure prose, no new math. */}
        <section className="mb-10 rounded-2xl border border-accent/20 bg-accent/[0.03] p-5 md:p-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-accent">
            Choosing your water volume
          </h2>
          <p className="mb-3 text-sm leading-relaxed text-ink/65">
            There is no single &ldquo;correct&rdquo; amount of bacteriostatic water — it is a
            trade-off you set. The water volume decides the concentration, and the
            concentration decides how many syringe units your dose becomes. The peptide mass
            you draw is identical either way; only the ease of measuring it changes.
          </p>
          <ul className="space-y-2.5 text-sm leading-relaxed text-ink/65">
            <li className="flex gap-2">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-accent/60" />
              <span>
                <span className="font-medium text-ink/85">More water → lower
                concentration</span> spreads a small dose across more units, so it lands on
                readable tick marks instead of a sliver below the first line.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-accent/60" />
              <span>
                <span className="font-medium text-ink/85">Less water → higher
                concentration</span> keeps the injection volume tiny, but a dose can shrink
                to a few units that are hard to measure precisely.
              </span>
            </li>
            <li className="flex gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
              <span>
                A draw that exceeds <span className="font-medium text-ink/85">100 units
                (1 mL)</span> will not fit a single U-100 syringe — if the volume-per-injection
                reads above 1 mL, use less water or split the draw.
              </span>
            </li>
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-ink/65">
            A practical target is a draw that lands between roughly 10 and 50 units: large
            enough to read confidently, small enough to inject comfortably. Adjust the water
            field above until the <span className="font-medium text-ink/85">volume per
            injection</span> sits in that range.
          </p>
        </section>

        {/* ── Educational content ── */}
        <section className="mb-10 rounded-2xl border border-hairline bg-fill p-5 md:p-6">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">
            How to Reconstitute Peptides
          </h2>
          <ol className="space-y-3 text-sm leading-relaxed text-ink/65">
            <li className="flex gap-3">
              <Step n={1} />
              <span>Clean the vial stopper with an alcohol swab.</span>
            </li>
            <li className="flex gap-3">
              <Step n={2} />
              <span>Draw the calculated amount of bacteriostatic water into a syringe.</span>
            </li>
            <li className="flex gap-3">
              <Step n={3} />
              <span>
                Inject water slowly into the vial, aiming the stream against the glass wall
                — never directly onto the peptide powder.
              </span>
            </li>
            <li className="flex gap-3">
              <Step n={4} />
              <span>Gently swirl the vial — do not shake.</span>
            </li>
            <li className="flex gap-3">
              <Step n={5} />
              <span>Allow to dissolve completely (may take 1–5 minutes).</span>
            </li>
            <li className="flex gap-3">
              <Step n={6} />
              <span>Store reconstituted peptide refrigerated at 2–8°C.</span>
            </li>
            <li className="flex gap-3">
              <Step n={7} />
              <span>
                Note the date of reconstitution — most reconstituted peptides are stable for
                4–6 weeks refrigerated.
              </span>
            </li>
          </ol>
        </section>

        <section className="mb-10 rounded-2xl border border-hairline bg-fill p-5 md:p-6">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">Storage Guidelines</h2>
          <ul className="space-y-2.5 text-sm leading-relaxed text-ink/65">
            <li className="flex gap-2">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-accent/60" />
              <span>
                <span className="font-medium text-ink/85">Unreconstituted:</span> room
                temperature or refrigerated, away from light.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-accent/60" />
              <span>
                <span className="font-medium text-ink/85">Reconstituted:</span> refrigerated
                at 2–8°C, use within 4–6 weeks.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-accent/60" />
              <span>
                <span className="font-medium text-ink/85">Protect from light:</span> keep
                vials in their box or away from direct light — some peptides are
                photosensitive.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-accent/60" />
              <span>
                <span className="font-medium text-ink/85">Bacteriostatic vs. sterile
                water:</span> bacteriostatic water contains ~0.9% benzyl alcohol, a
                preservative that allows repeated entry over weeks; sterile water has no
                preservative and is single-use.
              </span>
            </li>
            <li className="flex gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
              <span>
                <span className="font-medium text-ink/85">Never freeze</span> reconstituted
                peptides — a freeze–thaw cycle can shear the peptide and destroy activity.
              </span>
            </li>
            <li className="flex gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
              <span>
                <span className="font-medium text-ink/85">Discard if in doubt:</span>
                cloudiness, visible particles, or discoloration in a previously clear
                solution are signs of degradation or contamination.
              </span>
            </li>
          </ul>
        </section>

        {/* ── FAQ ── long-tail question capture; FAQPage JSON-LD ships from
            layout.tsx off the same RECON_FAQS, so the two never drift. */}
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">
            Reconstitution FAQ
          </h2>
          <FaqAccordion items={RECON_FAQS} />
        </section>

      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────

function CopyButton({ label, icon: Icon, text, disabled }: {
  label: string
  icon: typeof Link2
  text: () => string
  disabled?: boolean
}) {
  const [status, setStatus] = useState('')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    const value = text()
    let copied = false
    try {
      await navigator.clipboard.writeText(value)
      copied = true
    } catch {
      const input = document.createElement('textarea')
      input.value = value
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()
      try {
        copied = document.execCommand('copy')
      } catch {
        copied = false
      } finally {
        input.remove()
      }
    }
    setStatus(copied ? 'Copied' : 'Copy unavailable')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus(''), 2000)
  }

  return (
    <button type="button" onClick={copy} disabled={disabled} aria-label={label}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-hairline-strong bg-fill px-3 text-xs font-medium text-ink hover:border-accent/40 disabled:opacity-50">
      <Icon className="h-3.5 w-3.5" aria-hidden />
      <span aria-live="polite">{status || label}</span>
    </button>
  )
}

function NumberField({
  label,
  unit,
  value,
  onChange,
  onBlur,
  hint,
  presets,
  presetLabel,
  onPreset,
}: {
  label: string
  unit: string
  value: string
  onChange: (v: string) => void
  onBlur?: () => void
  hint?: string
  presets?: number[]
  presetLabel?: (n: number) => string
  onPreset?: (n: number) => void
}) {
  const inputId = useId()
  const hintId = hint ? `${inputId}-hint` : undefined

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-xs font-medium text-ink-muted">
        {label} ({unit})
      </label>
      {presets && presetLabel && onPreset && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {presets.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === parseBenchNumber(value)}
              onClick={() => onPreset(n)}
              className={`min-h-10 rounded-full border px-3 text-xs transition-colors ${
                n === parseBenchNumber(value)
                  ? 'border-accent/30 bg-accent/[0.08] text-accent'
                  : 'border-hairline bg-fill text-ink-subtle hover:border-hairline-strong hover:text-ink/85'
              }`}
            >
              {presetLabel(n)}
            </button>
          ))}
        </div>
      )}
      <input
        id={inputId}
        aria-describedby={hintId}
        type="number"
        inputMode="decimal"
        aria-invalid={(value !== '' && !parseBenchNumber(value)) || undefined}
        onBlur={onBlur}
        min={0}
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-hairline bg-fill px-4 py-2.5 font-scientific text-base text-ink transition-colors focus:border-accent/40"
      />
      {hint && <p id={hintId} className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  )
}

function ResultCard({
  label,
  value,
  unit,
  detail,
  highlight,
}: {
  label: string
  value: string
  unit: string
  detail?: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${
        highlight
          ? 'border-accent/25 bg-accent/[0.04]'
          : 'border-hairline bg-fill'
      }`}
    >
      <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-subtle">
        {label}
      </p>
      <p
        className={`mt-1.5 break-words font-mono text-2xl font-semibold tabular-nums leading-tight md:text-3xl ${
          highlight ? 'text-accent' : 'text-ink'
        }`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-xs tabular-nums text-ink/65">{unit}</p>
      {detail && <p className="mt-2 text-xs tabular-nums text-ink-muted">{detail}</p>}
    </div>
  )
}

function ReferenceTable({
  currentVial,
  currentWater,
}: {
  currentVial: number
  currentWater: number
}) {
  return (
    <div
      role="region"
      aria-labelledby="quick-reference"
      tabIndex={0}
      className="overflow-x-auto rounded-xl border border-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <table className="w-full border-collapse text-xs">
        <caption className="sr-only">Concentration in mcg per 0.1 mL by vial size and water volume</caption>
        <thead>
          <tr className="bg-fill-strong">
            <th scope="col" className="px-3 py-2.5 text-left font-medium text-ink-subtle">Vial \ Water</th>
            {REF_WATERS.map((w) => (
              <th
                key={w}
                scope="col"
                className="px-3 py-2.5 text-right font-mono font-medium text-ink-subtle"
              >
                {w} mL
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {REF_VIALS.map((v) => (
            <tr key={v} className="border-t border-hairline">
              <th scope="row" className="px-3 py-2.5 text-left font-scientific font-normal text-ink/65">{v} mg</th>
              {REF_WATERS.map((w) => {
                const conc = (v * 100) / w
                const isCurrent = v === currentVial && w === currentWater
                return (
                  <td
                    key={w}
                    className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                      isCurrent
                        ? 'bg-accent/[0.1] font-semibold text-accent'
                        : 'text-ink/65'
                    }`}
                  >
                    {conc % 1 === 0 ? conc : conc.toFixed(1)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Step({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-accent/25 bg-accent/[0.08] font-mono text-[11px] font-semibold text-accent">
      {n}
    </span>
  )
}
