'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { useResidueInspection } from './ResidueInspection'
import SequenceTopologyPlot from './SequenceTopologyPlot'
import { Copy } from 'lucide-react'
import { inspectSequence, residueClasses } from '@/lib/sequence-visualizer'

interface Props {
  grid?: ReturnType<typeof import('@/lib/incretin-sequence').sequenceGrid>
  showProjection?: boolean
  features?: readonly string[]
  sequence?: string | null
  cTerm?: string
  structureHref?: string
}

export default function SequencePropertyStrip({ grid, sequence, cTerm, structureHref, showProjection = false, features = [] }: Props) {
  const [mode, setMode] = useState<'Sequence' | 'Chemistry' | 'Hydropathy'>('Sequence')
  const strip = useRef<HTMLDivElement>(null)
  const id = useId()
  const { selected, active: activeIndex, select, hover: setHovered } = useResidueInspection()
  const [notice, setNotice] = useState('')
  const chain = useMemo(() => inspectSequence(sequence), [sequence])

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(`${label} copied.`)
    } catch {
      setNotice('Clipboard unavailable. Select and copy the source notation below.')
    }
  }

  if (!chain) {
    return (
      <div className="bench-well p-4 text-small text-ink-muted">
        <p>No linear unmodified sequence available.</p>
        {structureHref && <a className="mt-1 inline-flex min-h-11 items-center text-accent underline underline-offset-4" href={structureHref}>View molecular structure &amp; formula</a>}
        {sequence?.trim() && <code className="mt-2 block break-words font-scientific text-small">{sequence}</code>}
      </div>
    )
  }

  const { residues, threeCopy } = chain
  const structural = features.filter((feature) =>
    /disulfide|cyclic|amide|acetylation|acylation|linker|glycosylated/i.test(feature),
  )
  const bridge = structural.some((feature) => /disulfide|cyclic/i.test(feature)) || chain.nonlinear
  const selectedIndex = Math.min(selected, residues.length - 1)
  const index = Math.min(activeIndex, residues.length - 1)
  const active = residues[index]
  const neighborhood = residues.slice(Math.max(0, index - 2), index + 3)
  const localHydropathy = neighborhood.every((residue) => residue.hydropathy !== null)
    ? neighborhood.reduce((sum, residue) => sum + (residue.hydropathy ?? 0), 0) / neighborhood.length
    : null
  const terminal = cTerm && chain.annotation?.split('; ').at(-1)
  const reportedBridge = chain.annotation?.match(/(\d+\s*[–-]\s*\d+)\s+disulfide/i)?.[1]
  const describe = (i: number) => {
    const residue = residues[i]
    return `${i + 1}. ${residue.name} (${residue.three}) · ${residueClasses[residue.category].label}${residue.mass === null ? '' : ` · ${residue.mass.toFixed(5)} Da`}`
  }
  const map = mode === 'Sequence' ? grid : undefined
  const endpoint = chain.nonlinear ? ['First listed', 'Last listed'] : ['N-terminus', 'C-terminus']

  return (
    <div className="bench-well p-3 tabular-nums sm:p-4">
      <dl className={`mb-3 grid ${chain.charge == null ? 'grid-cols-2' : 'grid-cols-3'} gap-2 border-b border-hairline pb-3 text-small text-ink-muted`}>
        <div><dt>Residues</dt><dd className="font-scientific text-ink">{residues.length}</dd></div>
        {chain.charge != null && <div><dt>Est. charge at pH 7.4</dt><dd className="font-scientific text-ink">{chain.charge.toFixed(2)}</dd></div>}
        <div><dt>Hydrophobic</dt><dd className="font-scientific text-ink">{chain.hydrophobicRatio === null ? '—' : `${(chain.hydrophobicRatio * 100).toFixed(0)}%`}</dd></div>
      </dl>
      <div className="mb-2 flex flex-wrap justify-between gap-1 font-scientific text-micro text-ink-muted">
        <span>{endpoint[0]}{chain.nCap && ` · ${chain.nCap}`}</span>
        <span>{endpoint[1]}{chain.cCap && ` · ${chain.cCap}`}</span>
      </div>
      {(bridge || structural.length > 0) && (
        <div className="mb-2 flex flex-wrap items-center gap-2" aria-label="Catalog structural features">
          {bridge && <svg viewBox="0 0 36 15" className="h-4 w-9 text-accent-blue" role="img" aria-label="Bridge or cyclic topology reported">
            <title>Reported bridge or cyclic topology</title><desc>The arc denotes a structural feature listed for this entry.</desc>
            <path d="M3 12Q18-7 33 12" fill="none" stroke="currentColor" strokeDasharray="3 2" />
            <circle cx="3" cy="12" r="2" fill="currentColor" /><circle cx="33" cy="12" r="2" fill="currentColor" />
          </svg>}
          {reportedBridge && <span className="scientific-badge">Disulfide {reportedBridge}</span>}
          {structural.map((feature) => <span key={feature} className="scientific-badge">{feature}</span>)}
        </div>
      )}
      <div role="group" aria-label="Residue coloring" className="mb-3 flex flex-wrap gap-1">
        {(['Sequence', 'Chemistry', 'Hydropathy'] as const).map(option =>
          <button type="button" key={option} aria-pressed={mode === option} onClick={() => setMode(option)}
            className="min-h-11 rounded-md border border-hairline px-3 py-1 text-small text-ink aria-pressed:border-accent aria-pressed:font-bold">{option}</button>)}
      </div>
      <div className={map ? 'grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]' : 'contents'}>
        <div ref={strip} className={map ? 'residue-strip sequence-grid' : 'min-w-0 residue-strip flex flex-wrap gap-1.5'} role="group" aria-label={chain.nonlinear ? 'Listed backbone residues' : 'Primary sequence, N to C'} aria-describedby={id}>
          {residues.map((residue, i) => (
            <button
              key={i}
              type="button"
              data-site={i + 1 === map?.lysine ? 'acylated' : map?.positions.includes(i + 1) ? 'annotated' : undefined}
              data-active={i === index || undefined}
              data-residue={mode === 'Sequence' ? 'neutral' : mode === 'Chemistry' ? residue.category
                : residue.hydropathy === null ? 'unknown' : residue.hydropathy > 0 ? 'hydrophobic' : 'polar'}
              className="residue-key font-scientific"
              tabIndex={i === selectedIndex ? 0 : -1}
              // The accessible name starts with the key's visible text (letter and
              // position) so voice-control users can say what they see.
              aria-label={`${residue.label} ${String(i + 1).padStart(2, '0')}: ${describe(i)}${residue.hydropathy === null ? '' : ` · Kyte–Doolittle ${residue.hydropathy.toFixed(1)}`}`}
              aria-pressed={i === selectedIndex}
              title={residue.hydropathy === null ? describe(i) : `${describe(i)} · Kyte–Doolittle ${residue.hydropathy.toFixed(1)}`}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(i) }}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => select(i)}
              onClick={() => select(i)}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
                event.preventDefault()
                setHovered(null)
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? residues.length - 1
                  : (i + (event.key === 'ArrowRight' ? 1 : -1) + residues.length) % residues.length
                event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
              }}
            >
              <span className="text-micro" aria-hidden="true">{mode === 'Hydropathy' ? residue.hydropathy?.toFixed(1) ?? '?' : mode === 'Sequence' ? '·' : residueClasses[residue.category].mark}</span>
              <span className="break-all">{residue.label}</span>{' '}
              <span className="text-micro text-ink-muted">{String(i + 1).padStart(2, '0')}</span>
            </button>
          ))}
        </div>
        {map && (
          <dl className="space-y-3 border-l border-hairline pl-4 text-small text-ink-muted">
            <div><dt className="font-semibold text-accent">Annotated residues</dt><dd>{map.annotations.join(' · ')}</dd></div>
            <div><dt className="font-semibold text-action">{map.site}</dt><dd>{map.acylation}</dd></div>
            <div><dt className="font-semibold text-ink">C-terminus</dt><dd>{map.terminal}</dd></div>
          </dl>
        )}
      </div>
      {showProjection && <SequenceTopologyPlot residues={residues} active={index} hover={setHovered}
        select={select} />}
      <p id={id} className="mt-3 rounded-md border border-hairline bg-panel px-2.5 py-2 font-scientific text-small text-ink-muted">
        <span className="font-semibold text-ink">{active.name} ({active.three})</span>
        {' · '}{residueClasses[active.category].label}
        {active.mass === null ? ' · Reference mass unavailable' : ` · ${active.mass.toFixed(5)} Da monoisotopic residue mass`}
        {active.hydropathy !== null && <> · Kyte–Doolittle {active.hydropathy.toFixed(1)}</>}
        {localHydropathy !== null && <> · Local mean {localHydropathy.toFixed(1)} ({neighborhood.length} residues)</>}
        {chain.pI !== null && <> · Estimated pI {chain.pI.toFixed(2)}</>}
      </p>
      {chain.annotation && (
        <p className="mt-2 text-small text-ink-muted">
          {chain.nonlinear ? 'Listed backbone: ' : 'Catalog note: '}
          {terminal
            ? <>{chain.annotation.slice(0, -terminal.length)}<abbr title={cTerm}>{terminal}</abbr></>
            : chain.annotation}
        </p>
      )}
      <details className="mt-3 text-small text-ink-muted">
        <summary className="w-fit cursor-pointer py-3 underline underline-offset-2">Residue class legend</summary>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {Object.entries(residueClasses).map(([category, group]) => (
            <li key={category} data-residue={category} className="flex gap-1.5">
              <span className="residue-mark font-scientific" aria-hidden="true">{group.mark}</span>
              {group.label}{group.codes && ` (${group.codes})`}
            </li>
          ))}
        </ul>
      </details>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="scientific-badge min-h-11 text-accent" onClick={() => void copy(chain.rawCopy, 'Sequence')}>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />{chain.rawCopyLabel}
        </button>
        <button type="button" className="scientific-badge min-h-11 text-accent" onClick={async () => {
          const { downloadSequence } = await import('./graphics/sequence-export')
          if (strip.current) downloadSequence(strip.current, chain.rawCopy + ' · ' + mode)
        }}>Export SVG</button>
        {threeCopy && (
          <button type="button" className="scientific-badge min-h-11 text-accent" onClick={() => void copy(threeCopy, '3-letter sequence')}>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />Copy 3-letter sequence
          </button>
        )}
      </div>
      <p role="status" className="mt-1 min-h-4 text-small text-ink-muted">{notice}</p>
      {sequence && <code className="block break-all font-scientific text-small text-ink-muted">{sequence}</code>}
    </div>
  )
}
