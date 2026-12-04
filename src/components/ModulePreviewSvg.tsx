import { DESIGN_LAB, RESEARCH_WORKSPACE } from '@/lib/page-meta'

import { sequenceStats } from '@/lib/amino-acids'

import snapshot from '../../data/literature-snapshot.json'

const trials = new Map(Object.values(snapshot.compounds).flatMap(compound =>
  compound.trials.map(trial => [trial.nctId, trial] as const)))
const phaseCounts = [1, 2, 3].map(phase =>
  Array.from(trials.values()).filter(trial => trial.phase.includes(`PHASE${phase}`)).length)
const maxCount = Math.max(1, ...phaseCounts)
const forgeExample = Array.from('GADKS')
const forgeStats = sequenceStats(forgeExample)
const previewSurface = 'bench-well mb-4 aspect-[280/106] w-full tabular-nums'

const previews: Record<string, { label: string; accent: string }> = {
  '/research': { label: 'Citation-linked query trace: a research question connected to PubMed, PubChem, and ClinicalTrials.gov records', accent: 'var(--accent)' },
  '/compounds/builder': { label: 'GADKS sequence with calculated average molecular mass and net charge', accent: 'var(--accent-purple)' },
  '/trials': { label: `Saved trial snapshot, ${snapshot.updatedAt.slice(0, 10)}. Phase 1 through 3 counts: ${phaseCounts.join(', ')}`, accent: 'var(--accent-blue)' },
  '/compounds': { label: 'A compound search field paired with a schematic structure and identifier', accent: 'var(--accent-amber)' },
}

export default function ModulePreviewSvg({ href }: { href: string }) {
  if (href === DESIGN_LAB.href) {
    return (
      <div className={`${previewSurface} grid content-center gap-2 px-3 sm:px-4`} aria-hidden="true">
        <div className="rounded-md border border-hairline bg-panel px-2 py-1 font-scientific text-xs tracking-widest text-accent">GADKS</div>
        <div className="grid grid-cols-3 gap-1.5">
          {['Mass', 'Net charge', 'pI'].map((property) => (
            <span key={property} className="rounded-md border border-hairline bg-panel px-1 py-1 text-center text-[10px] text-ink-muted">
              {property}
            </span>
          ))}
        </div>
      </div>
    )
  }
  if (href === RESEARCH_WORKSPACE.href) {
    return (
      <div className={`${previewSurface} grid content-center justify-center gap-1.5`} aria-hidden="true">
        {['GADKS', 'GAEKS'].map((sequence) => (
          <div key={sequence} className="grid grid-cols-5 gap-1.5 font-scientific text-xs">
            {Array.from(sequence, (residue, index) => (
              <span key={index}
                className={`grid size-6 place-items-center rounded border ${index === 2 ? 'border-accent/40 bg-panel text-accent' : 'border-hairline text-ink-muted'}`}>
                {residue}
              </span>
            ))}
          </div>
        ))}
      </div>
    )
  }

  const preview = previews[href]
  if (!preview) return null

  return (
    <svg
      viewBox="0 0 280 106"
      role="img"
      aria-label={preview.label}
      className={`${previewSurface} block`}
      style={{ color: preview.accent }}
    >
      <title>{preview.label}</title>
      <path d="M0 26.5H280M0 53.5H280M0 79.5H280M56.5 0V106M112.5 0V106M168.5 0V106M224.5 0V106" stroke="var(--hairline)" />
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {href === '/research' && <>
          <rect x="20" y="37" width="94" height="32" rx="5" fill="var(--panel)" />
          <path d="M114 53h28m0-29v58m0-58h25m-25 29h25m-25 29h25" />
          {([['PubMed', 14], ['PubChem', 43], ['Trials', 72]] as const).map(([label, y]) => (
            <g key={label}>
              <rect x="167" y={y} width="92" height="20" rx="4" fill="var(--panel)" />
              <text x="177" y={y + 14} fill="currentColor" stroke="none" fontSize="9" className="font-scientific">{label}</text>
            </g>
          ))}
        </>}
        {href === '/compounds/builder' && <>
          <path d="M34 48h211" strokeOpacity=".55" />
          {forgeExample.map((code, i) => (
            <g key={code}>
              <rect x={24 + i * 49} y="29" width="37" height="38" rx="4" fill={i === 2 ? 'currentColor' : 'var(--panel)'} />
              <text x={42.5 + i * 49} y="53" fill={i === 2 ? 'var(--surface)' : 'currentColor'} stroke="none" textAnchor="middle" fontSize="14" className="font-scientific">{code}</text>
            </g>
          ))}
          <text x="140" y="89" textAnchor="middle" stroke="none" fill="currentColor" fontSize="12">{forgeStats.mass.toFixed(2)} Da · net charge {forgeStats.netCharge}</text>
        </>}
        {href === '/trials' && <>

          <text x="15" y="18" fill="var(--ink-muted)" stroke="none" fontSize="11">Saved trials · {snapshot.updatedAt.slice(0, 10)}</text>
          {phaseCounts.map((count, i) => (
            <g key={i} transform={`translate(16 ${31 + i * 25})`}>
              <text y="7" fill="currentColor" stroke="none" fontSize="11">Phase {i + 1}</text>
              <rect x="56" width="162" height="8" rx="2" />
              {count > 0 && <rect x="56" width={162 * count / maxCount} height="8" rx="2" fill="currentColor" />}
              <text x="239" y="8" fill="currentColor" stroke="none" textAnchor="end" fontSize="12">{count}</text>
            </g>
          ))}
        </>}
        {href === '/compounds' && <>
          <rect x="26" y="15" width="228" height="22" rx="4" fill="var(--panel)" />
          <circle cx="40" cy="25" r="3.5" /><path d="m43 28 4 4m7-7h83" />
          <path d="m52 65 17-10 17 10v19L69 94 52 84zM86 65l17-10 17 10v19l-17 10-17-10M58 68v13m14 7 9-6m14-19 9-5" />
          <rect x="153" y="56" width="100" height="33" rx="4" fill="var(--panel)" />
          <path d="M165 78h74" strokeOpacity=".6" />
          <text x="165" y="71" fill="currentColor" stroke="none" fontSize="10" className="font-scientific">PubChem CID</text>
        </>}
      </g>
      {href === '/research' && <text x="31" y="57" fill="currentColor" fontSize="10" className="font-scientific">Question</text>}
    </svg>
  )
}
