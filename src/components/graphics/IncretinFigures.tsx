import ResearchFigure from './ResearchFigure'
import { TrialTable } from '../EstimandTable'
import { analyses, percent, trialCaption, trialRows } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'

type Compound = typeof incretins[number]
const ink = 'var(--gfx-ink)'
const muted = 'var(--gfx-muted)'
const accent = 'var(--gfx-accent)'


export function Receptors({ compound }: { compound: Compound }) {
  return <figure data-figure="receptors" className="my-3 rounded-md bg-panel p-2">
    <ReceptorPanel compound={compound} />
    <figcaption className="text-center text-small text-ink-muted">Filled receptors show {compound.name.toLowerCase()} activity.</figcaption>
  </figure>
}

export function ReceptorComparison({ children }: { children: React.ReactNode }) {
  return <>
    <figure data-figure="receptors">
      {children}
      <figcaption className="text-center text-small text-ink-muted">Filled receptors indicate receptor activation. Symbols do not represent potency or clinical efficacy.</figcaption>
    </figure>
    <ResearchFigure kind="receptors" />
  </>
}

export function ReceptorPanel({ compound }: { compound: Compound }) {
  const { name, targets, receptors } = compound
  return (
    <svg viewBox="0 0 300 112" role="img" className="mx-auto w-full max-w-md">
      <title>{`${name} receptor activity`}</title>
      <desc>{name} activates {receptors} receptors. Filled symbols show activation. Outlined symbols show other receptors in this comparison.</desc>
      <rect y="32" width="300" height="25" fill="var(--wash)" />
      <path d="M0 32H300M0 57H300" stroke="var(--gfx-grid)" />
      {['GLP-1R', 'GIP-R', 'GCGR'].map((label, i) => {
        const active = targets.includes(label)
        const color = active ? accent : muted
        return <g key={label} transform={`translate(${12 + i * 100} 3)`} fill={color}>
          <g stroke={color} strokeWidth="1.8" strokeLinecap="round">
            <path d="M9 16q8 -3 8 9v29q3.5 8 7 0V25q3.5 -8 7 0v29q3.5 8 7 0V25q3.5 -8 7 0v29q3.5 8 7 0V25q3.5 -8 7 0v31q0 8 8 6" fill="none" />
            {Array.from({ length: 7 }, (_, n) => (
              <rect key={n} x={14.5 + n * 7} y={25 + n % 2 * 2} width="5" height="28"
                rx="2.5" strokeWidth="1.25" fill={active ? color : 'var(--panel)'} />
            ))}
            {active && <>
              <path d="M28 10l9 4 9-6" fill="none" strokeWidth="2.75" />
              <circle cx="28" cy="10" r="3" /><circle cx="37" cy="14" r="3" /><circle cx="46" cy="8" r="3" />
            </>}
          </g>
          <text x="38" y="94" textAnchor="middle" fontSize="16" fontWeight="600">{label}</text>
        </g>
      })}
    </svg>
  )
}

export function TrialCharts() {
  return <>
    <figure data-figure="trials" className="mt-4">
      <h3 className="text-h3 pb-3">Mean change in body weight</h3>
      <div className="grid divide-y divide-hairline border-t-2 border-ink bg-panel md:grid-cols-3 md:divide-x md:divide-y-0">
        {incretins.map(compound => {
          const { name, slug } = compound
          const rows = trialRows(compound)
          const study = analyses[slug]
          return <div key={slug} className="flex min-w-0 flex-col px-2 py-4">
            <p className="font-serif text-xl font-semibold">{name}</p>
            <p className="mb-3 text-xs text-ink-muted">{trialCaption(study)}</p>
            <svg data-study={slug} viewBox="0 0 210 180" role="img" className="mx-auto mt-auto w-full max-w-64">
              <title>{`${name} mean weight change at ${study.weeks} weeks`}</title>
              <desc>{rows.map(row => row.label + ' ' + percent(row.value)).join('. ')}</desc>
              <defs>
                <pattern id={`regimen-${slug}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                  <rect width="2" height="5" fill={accent} />
                </pattern>
              </defs>
              {rows.map(({ label, value }, i) => (
                <g key={label} data-row={label} transform={`translate(0 ${i * 48})`} fill={ink}>
                  <text x="2" y="16" fontSize="12">{label.replace(' estimand', '')}</text>
                  <text x="207" y="16" fontSize="13" className="font-scientific font-semibold" textAnchor="end">{percent(value)}</text>
                  <rect x="6" y="23" width="198" height="11" fill="var(--wash)" />
                  <path d="M6 23v11M72 23v11M138 23v11" stroke="var(--gfx-grid)" />
                  <rect x={204 + value * 6.6} y="23" width={Math.abs(value) * 6.6} height="11"
                    fill={i === 2 ? muted : i === 1 ? `url(#regimen-${slug})` : accent}
                    stroke={i === 1 ? accent : 'none'} />
                  <path d="M204 22V35" stroke={muted} />
                </g>
              ))}
              {[30,20,10,0].map(n => <text key={n} x={n === 30 ? 1 : 204 - n * 6.6} y="163" fontSize="12"
                textAnchor={n === 30 ? 'start' : n ? 'middle' : 'end'} fill={muted}>{n ? '−' + n : 0}%</text>)}
            </svg>
            <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-hairline pt-3 text-xs text-accent underline underline-offset-2">
              <a href={`https://pubmed.ncbi.nlm.nih.gov/${study.pmid}/`}>PMID {study.pmid}</a>
              <a href={`https://clinicaltrials.gov/study/${study.nct}?tab=results`}>{study.nct}</a>
            </div>
          </div>
        })}
      </div>
      <details className="mt-3 text-small">
        <summary className="cursor-pointer text-accent">View trial data</summary>
        {incretins.map(compound => <TrialTable key={compound.slug} compound={compound} />)}
      </details>
      <figcaption className="text-small text-ink-muted">
        Population means from separate trials, not head-to-head results. Intermediate visits are unavailable here. For TRIUMPH-4, the{' '}
        <a className="underline" href="https://clinicaltrials.gov/study/NCT05931367?tab=results">registered results</a> and the{' '}
        <a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/43001755/">published treatment-policy analysis</a> use different assumptions about treatment changes.
      </figcaption>
    </figure>
    <ResearchFigure kind="trials" />
  </>
}
