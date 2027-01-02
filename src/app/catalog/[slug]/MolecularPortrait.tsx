import { AA_BY_CODE } from '@/lib/amino-acids'
import { isUnavailable, type CompoundRecord } from '@/lib/compound-record'
import { analyses, percent } from '@/lib/estimands'
import { incretinFor } from '@/lib/incretins'

type Arm = [label: string, change: number]

// Only the additional trial arms live here. The highlighted dose and its
// placebo come from the same analysis as the explanation further down.
const trials: Record<string, { otherArms: Arm[], note: string }> = {
  '33567185': {
    otherArms: [],
    note: 'The treatment-policy analysis included people who stopped treatment. Both groups received lifestyle support.',
  },
  '35658024': {
    otherArms: [['5 mg', -15], ['10 mg', -19.5]],
    note: 'The treatment-regimen estimand included people who stopped treatment.',
  },
  '43001755': {
    otherArms: [['9 mg', -20]],
    note: 'The treatment-policy analysis included treatment changes.',
  },
}

export function WeightChange({ arms, weeks, analysis }: { arms: Arm[], weeks: number, analysis?: string }) {
  return (
    <div className="portrait-chart">
      <p>Mean body weight change at {weeks} weeks{analysis && ' · ' + analysis}</p>
      <ul>
        {arms.map(([label, change]) => (
          <li key={label}>
            <span>{label}</span>
            <svg aria-hidden="true" viewBox="0 0 250 12" preserveAspectRatio="none">
              <rect x={250 + change * 10} width={-change * 10} height="12" fill="currentColor" />
            </svg>
            <strong>{percent(change)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

const tones = ['var(--reader-key)', 'var(--accent)', 'var(--reader-limit)']

function Seal({ x, y, label, tone, radius = 32 }: {
  x: number, y: number, label: string, tone: string, radius?: number
}) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={tone}>
      <circle r={radius + 6} fill="none" opacity=".68" strokeDasharray="1 3" strokeWidth="3" />
      <circle r={radius} fill="var(--reader-map)" strokeWidth="1.5" />
      <circle r={radius - 4} fill={tone} fillOpacity=".08" strokeOpacity=".28" />
      <text y="1" fill={tone} stroke="none" fontSize={label.length > 4 ? 16 : 19}>{label}</text>
    </g>
  )
}

export function Receptors({ name, targets, caption }: { name: string, targets: string[], caption?: string }) {
  const positions = targets.length === 1 ? [120] : targets.length === 2 ? [65, 175] : [41, 120, 199]
  return (
    <figure className="portrait-plate" data-portrait="receptors">
      <svg viewBox="11 -6 454 252" role="img" aria-label={name + ' activates ' + targets.join(', ')}>
        <text x="98" y="20" fill="currentColor" fontSize="15" letterSpacing="2">AGONIST</text>
        <text x="98" y="220" fill={tones[0]} fontSize="16">{targets.length === 1 ? '1 receptor' : targets.length + ' receptors'}</text>
        {targets.map((target, i) => {
          const y = positions[i]
          const start = 120 + (i - (targets.length - 1) / 2) * 30
          const lines = Array.from({ length: 13 }, (_, index) => {
            const offset = index - 6
            const from = start + offset * 5 / targets.length
            const bend = y - (targets.length === 3 ? 25 : 64) + offset * 6
            return `M98 ${from} C208 ${from + offset * 3} 260 ${bend} 415 ${y + offset * 3}`
          })
          return (
            <g key={target}>
              <path d={lines.join('')} fill="none" stroke={tones[i]} strokeWidth="1.45" opacity=".82" />
              <Seal x={415} y={y} label={target} tone={tones[i]} radius={34} />
            </g>
          )
        })}
        <circle cx="98" cy="120" r="78" fill="none" stroke="currentColor" strokeWidth="6" strokeDasharray="1 11.25" opacity=".55" />
        <Seal x={98} y={120} label={name} tone="currentColor" radius={66} />
      </svg>
      <figcaption>{caption ?? 'Lines identify receptor targets. They do not indicate potency or binding geometry.'}</figcaption>
    </figure>
  )
}

const waves = Array.from({ length: 24 }, (_, i) =>
  `M0 ${107 + i * 4} C125 ${-115 + i * 5} 330 ${233 + i * 4} 490 ${46 + i * 4}`
).join('')

function Sequence({ sequence, copper }: { sequence: string, copper: boolean }) {
  return (
    <figure className="portrait-plate" data-portrait="sequence">
      <svg viewBox="0 0 490 214" role="img" aria-label={copper ? 'Glycine, histidine and lysine form GHK, which binds copper(II).' : 'Amino acid sequence from N to C, ' + sequence.split('').join(' ')}>
        <path d={waves} stroke="var(--accent)" strokeWidth="1.15" opacity=".25" fill="none" />
        {copper ? (
          <>
            <path d="M76 108H296" stroke="currentColor" strokeWidth="4" />
            {Array.from(sequence, (letter, i) => (
              <g key={i}>
                <Seal x={76 + i * 110} y={108} label={letter} tone={tones[0]} radius={35} />
                <text x={76 + i * 110} y="176" fill="currentColor" fontSize="19">{['Gly', 'His', 'Lys'][i]}</text>
              </g>
            ))}
            <Seal x={412} y={66} label="Cu²⁺" tone={tones[2]} radius={41} />
          </>
        ) : (
          <>
            <text x="29" y="146" fill="currentColor" fontSize="18">N</text>
            <text x="461" y="68" fill="currentColor" fontSize="18">C</text>
            {Array.from(sequence, (letter, i) => (
              <g key={i} transform={`translate(${28 + 31 * i} ${107 - 50 * Math.sin(i * Math.PI / 7)})`}
                color={letter === 'P' ? tones[2] : tones[0]}>
                <circle r="14" stroke="currentColor" strokeWidth="2" fill={letter === 'P' ? 'currentColor' : 'var(--reader-map)'} />
                <text y="1" fill={letter === 'P' ? 'var(--reader-map)' : 'currentColor'} fontSize="19">{letter}</text>
              </g>
            ))}
          </>
        )}
      </svg>
      <figcaption>{copper
        ? 'GHK binds copper(II). The symbols show composition only. See the molecular map for the copper contact.'
        : 'Read from N to C. Four prolines (P) appear in the 15-residue chain. The curve does not represent folding.'}</figcaption>
    </figure>
  )
}

const sequencePapers = new Map([
  ['epitalon', '40908429'],
  ['semax', '29798983'],
  ['selank', '26356395'],
  ['dsip', '265572'],
  ['mots-c', '25738459'],
])

function ResidueGuide({ sequence }: { sequence: string }) {
  const codes = Array.from(sequence)
  const columns = codes.length > 9 ? 8 : codes.length
  const step = Math.min(106, 420 / (columns - 1))
  const radius = Math.min(32, step * .36)
  const split = codes.length > columns
  return (
    <figure className="portrait-plate" data-portrait="residues">
      <svg viewBox="0 0 490 224" role="img" aria-label={'Amino acids from N to C, ' + codes.map(code => AA_BY_CODE[code].name).join(', ')}>
        <path d={waves} stroke="var(--accent)" opacity=".15" fill="none" />
        {codes.map((code, i) => {
          const column = i % columns
          const x = 245 + (column - (columns - 1) / 2) * step
          const y = split ? (i < columns ? 52 : 162) : 108 - 22 * Math.sin(column * 2 * Math.PI / (columns - 1))
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <text y={-radius - 14} fontSize="17" fill="var(--reader-muted)">{i + 1}</text>
              <circle r={radius} stroke="var(--reader-key)" strokeWidth="1.6" fill="var(--reader-map)" />
              <text fill="var(--reader-key)" fontSize="24">{code}</text>
              <text y={radius + 17} fontSize="19" fill="currentColor">{AA_BY_CODE[code].three}</text>
            </g>
          )
        })}
      </svg>
      <figcaption>{codes.length} residues from N to C. {split ? 'Read each row left to right, starting at the top.' : 'Numbers show sequence position. The curve does not represent folding.'}</figcaption>
    </figure>
  )
}

export function molecularPortrait({ slug, name, sequence }: CompoundRecord, pmid: string) {
  const incretin = incretinFor(slug)
  const trial = trials[pmid]
  const study = analyses[slug]
  if (incretin && trial && study?.pmid === pmid) {
    const [, featured] = study.rows
    const arms: Arm[] = [...trial.otherArms, [study.dose, featured.value], ['Placebo', featured.placebo]]
    return {
      picture: <Receptors name={name} targets={incretin.targets} />,
      result: <WeightChange arms={arms} weeks={study.weeks} />,
      compareEstimates: true,
      note: trial.note,
    }
  }
  if (isUnavailable(sequence)) return
  if (sequencePapers.get(slug) === pmid && /^[ACDEFGHIKLMNPQRSTVWY]{4,16}$/.test(sequence.value)) {
    return { picture: <ResidueGuide sequence={sequence.value} /> }
  }
  if (slug === 'bpc-157' && pmid === '14554208') {
    return {
      picture: <Sequence sequence={sequence.value} copper={false} />,
      result: (
        <div className="portrait-outcomes">
          <p><strong>Tendon strength</strong>Tendons in treated rats withstood more force before breaking than tendons in control rats.</p>
          <p><strong>Limb function</strong>Treated rats had better limb function than controls.</p>
        </div>
      ),
      note: 'Both findings come from rats with Achilles tendon injuries.',
    }
  }
  if (slug === 'ghk-cu' && pmid === '37062921') {
    return {
      picture: <Sequence sequence={sequence.value} copper />,
      result: (
        <div className="portrait-outcomes">
          <p><strong>25.4×</strong>Cultured fibroblasts</p>
          <p><strong>2.03×</strong>Isolated skin</p>
        </div>
      ),
      note: 'The researchers tested the strongest combination of GHK-Cu and hyaluronic acid from the cell study on isolated skin.',
    }
  }
}
