'use client'

import { useId, useMemo, useState } from 'react'
import { AA_BY_CODE } from '@/lib/amino-acids'
import { isoelectricPoint, parseCatalogChain } from '@/lib/peptide-properties'

const classes = {
  nonpolar: 'Hydrophobic',
  polar: 'Polar',
  acidic: 'Acidic',
  basic: 'Basic',
}

// Monoisotopic neutral residue masses in Da (free amino acid minus H₂O).
const exactMass: Record<string, number> = {
  A: 71.03711, R: 156.10111, N: 114.04293, D: 115.02694, C: 103.00919,
  E: 129.04259, Q: 128.05858, G: 57.02146, H: 137.05891, I: 113.08406,
  L: 113.08406, K: 128.09496, M: 131.04049, F: 147.06841, P: 97.05276,
  S: 87.03203, T: 101.04768, W: 186.07931, Y: 163.06333, V: 99.06841,
}

export default function SequenceGlyph({ sequence }: { sequence: string }) {
  const id = useId()
  const [selected, setSelected] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const { residues, pi } = useMemo(() => {
    const plain = /^[ACDEFGHIKLMNPQRSTVWY]+$/.test(sequence)
    const residues = plain ? Array.from(sequence) : parseCatalogChain(sequence).codes
    return { residues, pi: plain ? isoelectricPoint(residues).toFixed(2) : null }
  }, [sequence])
  if (!residues.length) return null

  const active = Math.min(hovered ?? selected, residues.length - 1)
  const residue = AA_BY_CODE[residues[active]]
  const describe = (index: number) => {
    const aa = AA_BY_CODE[residues[index]]
    return `${index + 1}. ${aa.name} (${aa.three}) · ${classes[aa.category]} · ${exactMass[aa.code].toFixed(5)} Da`
  }

  return (
    <div className="bench-well p-3 sm:p-4">
      <div className="residue-strip flex flex-wrap gap-1.5" role="group" aria-label="Primary sequence, N to C" aria-describedby={id}>
        {residues.map((code, i) => (
          <button
            key={i}
            type="button"
            data-residue={AA_BY_CODE[code].category}
            className="residue-key font-scientific"
            tabIndex={i === selected ? 0 : -1}
            aria-label={describe(i)}
            aria-pressed={i === selected}
            title={pi ? `${describe(i)} · Estimated backbone pI ${pi}` : describe(i)}
            onPointerEnter={() => setHovered(i)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setSelected(i)}
            onClick={() => setSelected(i)}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              setHovered(null)
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? residues.length - 1
                : (i + (event.key === 'ArrowRight' ? 1 : -1) + residues.length) % residues.length
              event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
            }}
          >
            <span>{code}</span>
            <span className="text-[9px] text-ink-muted">{i + 1}</span>
          </button>
        ))}
      </div>
      <p id={id} className="mt-3 border-t border-hairline pt-2 font-scientific text-xs leading-relaxed text-ink-muted">
        <span className="font-semibold text-ink">{active + 1} {residue.three}</span>
        {' · '}{classes[residue.category]}{' · '}{exactMass[residue.code].toFixed(5)} Da residue
        {pi && <> · Estimated backbone pI {pi}</>}
      </p>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-muted" aria-label="Residue classes">
        {Object.entries(classes).map(([category, label]) => (
          <li key={category} data-residue={category} className="residue-legend">{label}</li>
        ))}
      </ul>
    </div>
  )
}
