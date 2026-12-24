'use client'

import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import StatusPill from './StatusPill'
import {
  PEPTIDE_RULES,
  POSTURE_LABEL,
  STATE_RULES,
  peptideStatusInState,
  stateByCode,
  type BoardPosture,
  type StateRule,
} from '@/lib/peptide-status'

const TILES: { code: string; col: number; row: number }[] = [
  { code: 'AK', col: 1, row: 1 },
  { code: 'ME', col: 12, row: 1 },
  { code: 'VT', col: 11, row: 2 },
  { code: 'NH', col: 12, row: 2 },
  { code: 'WA', col: 1, row: 3 },
  { code: 'ID', col: 2, row: 3 },
  { code: 'MT', col: 3, row: 3 },
  { code: 'ND', col: 4, row: 3 },
  { code: 'MN', col: 5, row: 3 },
  { code: 'WI', col: 6, row: 3 },
  { code: 'MI', col: 8, row: 3 },
  { code: 'NY', col: 10, row: 3 },
  { code: 'MA', col: 11, row: 3 },
  { code: 'OR', col: 1, row: 4 },
  { code: 'NV', col: 2, row: 4 },
  { code: 'WY', col: 3, row: 4 },
  { code: 'SD', col: 4, row: 4 },
  { code: 'IA', col: 5, row: 4 },
  { code: 'IL', col: 6, row: 4 },
  { code: 'IN', col: 7, row: 4 },
  { code: 'OH', col: 8, row: 4 },
  { code: 'PA', col: 9, row: 4 },
  { code: 'NJ', col: 10, row: 4 },
  { code: 'CT', col: 11, row: 4 },
  { code: 'RI', col: 12, row: 4 },
  { code: 'CA', col: 1, row: 5 },
  { code: 'UT', col: 2, row: 5 },
  { code: 'CO', col: 3, row: 5 },
  { code: 'NE', col: 4, row: 5 },
  { code: 'MO', col: 5, row: 5 },
  { code: 'KY', col: 6, row: 5 },
  { code: 'WV', col: 7, row: 5 },
  { code: 'VA', col: 8, row: 5 },
  { code: 'MD', col: 9, row: 5 },
  { code: 'DE', col: 10, row: 5 },
  { code: 'AZ', col: 2, row: 6 },
  { code: 'NM', col: 3, row: 6 },
  { code: 'KS', col: 4, row: 6 },
  { code: 'AR', col: 5, row: 6 },
  { code: 'TN', col: 6, row: 6 },
  { code: 'NC', col: 7, row: 6 },
  { code: 'SC', col: 8, row: 6 },
  { code: 'OK', col: 4, row: 7 },
  { code: 'LA', col: 5, row: 7 },
  { code: 'MS', col: 6, row: 7 },
  { code: 'AL', col: 7, row: 7 },
  { code: 'GA', col: 8, row: 7 },
  { code: 'HI', col: 1, row: 8 },
  { code: 'TX', col: 4, row: 8 },
  { code: 'FL', col: 9, row: 8 },
]

const TILE_CLASS: Record<BoardPosture, string> = {
  'baseline-federal': 'ps-tile-baseline',
  'strict-nonresident-sterile': 'ps-tile-strict',
  'active-board-restriction': 'ps-tile-restrict',
}

export default function StateMapView({
  selectedCode,
  onSelect,
}: {
  selectedCode: string
  onSelect: (code: string) => void
}) {
  const [open, setOpen] = useState(false)
  const state = selectedCode ? stateByCode(selectedCode) : undefined

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function openState(code: string) {
    onSelect(code)
    setOpen(true)
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm md:p-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">State map</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Compounding and board posture</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
          Each tile is color-coded by the destination state’s licensing posture. Select a state to
          open licensing notes, board actions, and the tracked peptide table.
        </p>
        <ul className="mt-4 flex flex-wrap gap-3 text-xs text-slate-700">
          <li className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm ps-tile-baseline" /> Baseline Federal
          </li>
          <li className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm ps-tile-strict" /> Strict Nonresident Sterile Permit
          </li>
          <li className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm ps-tile-restrict" /> Active Board Restriction / Warning
          </li>
        </ul>

        <ul
          className="mt-6 hidden gap-1.5 md:grid"
          style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}
          aria-label="United States compounding posture map"
        >
          {TILES.map((tile) => {
            const rule = stateByCode(tile.code)!
            return (
              <li key={tile.code} style={{ gridColumn: tile.col, gridRow: tile.row }}>
                <button
                  type="button"
                  onClick={() => openState(tile.code)}
                  className={`min-h-11 w-full rounded-md border border-slate-400/40 text-xs font-semibold ${TILE_CLASS[rule.posture]} ${
                    selectedCode === tile.code ? 'ring-2 ring-slate-900' : ''
                  }`}
                  aria-label={`${rule.name}: ${POSTURE_LABEL[rule.posture]}`}
                >
                  {tile.code}
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 md:hidden">
          {STATE_RULES.map((rule) => (
            <button
              key={rule.code}
              type="button"
              onClick={() => openState(rule.code)}
              className={`min-h-11 rounded-md border border-slate-400/40 px-2 text-left text-sm font-medium ${TILE_CLASS[rule.posture]}`}
            >
              {rule.code} · {rule.name}
            </button>
          ))}
        </div>
      </section>

      {open && state && <StateDrawer state={state} onClose={() => setOpen(false)} />}
    </div>
  )
}

function StateDrawer({ state, onClose }: { state: StateRule; onClose: () => void }) {
  const rows = useMemo(
    () =>
      PEPTIDE_RULES.map((peptide) => ({
        peptide,
        ...peptideStatusInState(peptide, state),
      })),
    [state],
  )

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="state-drawer-title"
        className="ps-drawer-enter flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-slate-300 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">{state.code}</p>
            <h2 id="state-drawer-title" className="text-xl font-semibold text-slate-900">
              {state.name}
            </h2>
            <p className="mt-1 text-sm text-slate-700">{POSTURE_LABEL[state.posture]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-300"
            aria-label="Close state details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <section>
            <h3 className="text-sm font-semibold text-slate-900">Licensing requirements</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {state.licensingNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate-700">{state.telehealthNotes}</p>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-900">Active board actions</h3>
            {state.boardActions.length === 0 ? (
              <p className="mt-2 text-sm text-slate-700">No state-specific board action is recorded in this snapshot.</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {state.boardActions.map((action) => (
                  <li key={action.title} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">{action.date}</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{action.title}</p>
                    <p className="mt-1 text-sm text-slate-700">{action.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-900">Tracked peptides in {state.name}</h3>
            <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Peptide</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ peptide, tone, badge }) => (
                    <tr key={peptide.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-800">{peptide.displayLabel}</td>
                      <td className="px-3 py-2">
                        <StatusPill tone={tone} label={badge} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </aside>
    </div>
  )
}
