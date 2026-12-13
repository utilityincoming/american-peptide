'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { parseComparisonIds } from '@/lib/comparison-ids'
import { COMPARE, DESIGN_LAB } from '@/lib/page-meta'
import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import WorkspaceErrorBoundary from './WorkspaceErrorBoundary'
import ResearchDisclaimer from './ResearchDisclaimer'
import { filtersFromSearchParams, filtersToSearchParams, type PulseArea } from '@/lib/research-workspace/pulse'
import type { PulseFilters, WorkspaceTool } from '@/lib/research-workspace/types'

const ClinicalPulse = dynamic(() => import('./ClinicalPulse'))
const CompareDashboard = dynamic(() => import('./CompareDashboard'))
const PeptideForge = dynamic(() => import('./PeptideForge'))

const TOOLS: { id: WorkspaceTool; label: string; blurb: string }[] = [
  { id: 'compare', label: 'Sequence Alignment & Exports', blurb: 'Two to four catalog peptides, side by side.' },
  { id: 'pulse', label: 'Trial Monitor', blurb: 'Peptide-related trials from ClinicalTrials.gov.' },
  { id: 'forge', label: 'Substitution Explorer', blurb: 'Live sequence properties and substitution deltas.' },
]

function toolOf(raw: string | null): WorkspaceTool {
  if (raw === 'pulse' || raw === 'forge' || raw === 'compare') return raw
  return 'compare'
}

export default function ResearchWorkspace({ areas }: { areas: PulseArea[] }) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const tool = toolOf(params.get('tool'))
  const ids = parseComparisonIds(params.get('ids') ?? undefined)

  const replace = useCallback(
    (next: URLSearchParams) => {
      const q = next.toString()
      router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false })
    },
    [pathname, router],
  )

  function setTool(next: WorkspaceTool) {
    const sp = new URLSearchParams(params.toString())
    sp.set('tool', next)
    replace(sp)
  }

  function setIds(next: string[]) {
    const sp = new URLSearchParams(params.toString())
    sp.set('tool', 'compare')
    if (next.length) sp.set('ids', next.join(','))
    else sp.delete('ids')
    replace(sp)
  }

  function setFilters(filters: PulseFilters) {
    replace(new URLSearchParams(filtersToSearchParams(filters, 'pulse')))
  }

  function setSequence(seq: string) {
    const sp = new URLSearchParams(params.toString())
    sp.set('tool', 'forge')
    if (seq) sp.set('seq', seq)
    else sp.delete('seq')
    replace(sp)
  }

  return (
    <>
      <nav aria-label="Standalone research tools" className="flex flex-wrap gap-2">
        <Link className="reference-link" href={COMPARE.href}>{COMPARE.label}</Link>
        <Link className="reference-link" href="/trials">Clinical Trials</Link>
        <Link className="reference-link" href={DESIGN_LAB.href}>{DESIGN_LAB.label}</Link>
      </nav>
      <div className="mt-5">
        <ResearchDisclaimer />
      </div>
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Workspace tools">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tool === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTool(t.id)}
            className="reference-tab"
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-subtle">{TOOLS.find((t) => t.id === tool)?.blurb}</p>
      <div className="mt-6" role="tabpanel" id={`panel-${tool}`} aria-labelledby={`tab-${tool}`}>
        <WorkspaceErrorBoundary key={tool}>
          {tool === 'compare' && <CompareDashboard ids={ids} onIds={setIds} areas={areas} />}
          {tool === 'pulse' && <ClinicalPulse filters={filtersFromSearchParams(params)} onChange={setFilters} areas={areas} />}
          {tool === 'forge' && <PeptideForge initial={(params.get('seq') ?? '').toUpperCase()} onSequence={setSequence} />}
        </WorkspaceErrorBoundary>
      </div>
    </>
  )
}
