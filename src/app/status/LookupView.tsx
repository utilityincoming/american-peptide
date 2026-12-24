'use client'

import { useMemo, useState } from 'react'
import { ClipboardCopy, ExternalLink } from 'lucide-react'
import Combobox from './Combobox'
import StatusPill from './StatusPill'
import {
  PEPTIDE_RULES,
  STATE_RULES,
  resolveStatus,
  verdictSummary,
} from '@/lib/peptide-status'

const SECTIONS = [
  { key: 'what', title: 'What / Federal pathway' },
  { key: 'where', title: 'Where / State rules' },
  { key: 'who', title: 'Who / Prescriber & pharmacy' },
  { key: 'how', title: 'How / Shipping & carrier notes' },
  { key: 'why', title: 'Why / Primary source' },
] as const

export default function LookupView({
  peptideId,
  stateCode,
  onPeptide,
  onState,
}: {
  peptideId: string
  stateCode: string
  onPeptide: (id: string) => void
  onState: (code: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const verdict = useMemo(
    () => (peptideId && stateCode ? resolveStatus(peptideId, stateCode) : null),
    [peptideId, stateCode],
  )

  async function copySummary() {
    if (!verdict) return
    const text = verdictSummary(verdict)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm md:p-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Lookup matrix</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
          Where, what, when, how, and why a peptide can ship
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
          Choose a tracked peptide and route, then a destination state. The verdict merges the federal
          pathway with that state’s licensing and board posture.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Combobox
            label="Select peptide & route"
            value={peptideId}
            placeholder="Search peptides…"
            options={PEPTIDE_RULES.map((p) => ({
              id: p.id,
              label: p.displayLabel,
              hint: p.federalLabel,
            }))}
            onChange={onPeptide}
          />
          <Combobox
            label="Select destination state"
            value={stateCode}
            placeholder="Search states…"
            options={STATE_RULES.map((s) => ({
              id: s.code,
              label: `${s.name} (${s.code})`,
            }))}
            onChange={onState}
          />
        </div>
      </section>

      {!verdict ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Select a peptide and a state</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-700">
            The verdict card appears after both fields are set. Empty search results stay on this
            prompt rather than guessing a status.
          </p>
        </section>
      ) : (
        <article className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Verdict</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">
                {verdict.peptide.displayLabel}
                <span className="text-slate-500"> → </span>
                {verdict.state.name}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={verdict.tone} label={verdict.badge} />
              <button
                type="button"
                onClick={copySummary}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                <ClipboardCopy className="h-4 w-4" />
                {copied ? 'Copied' : 'Copy Verdict Summary'}
              </button>
            </div>
          </div>

          <dl className="mt-6 grid gap-4">
            {SECTIONS.map(({ key, title }) => (
              <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-600">{title}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-slate-800">{verdict[key]}</dd>
                {key === 'why' && (
                  <dd className="mt-2 text-sm text-slate-700">
                    Effective {verdict.source.effectiveDate}.{' '}
                    <a
                      href={verdict.source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
                    >
                      {verdict.source.label}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </article>
      )}
    </div>
  )
}
