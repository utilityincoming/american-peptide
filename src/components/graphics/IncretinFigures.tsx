import ResearchFigure from './ResearchFigure'
import { strategyLabels } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'

type Compound = typeof incretins[number]
const ink = 'var(--gfx-ink)'
const muted = 'var(--gfx-muted)'
const panel = 'var(--panel)'


export function Receptors({ compound }: { compound: Compound }) {
  const { name, targets, receptors, hue } = compound
  const color = `var(--hue-${hue})`
  return <figure data-figure="receptors" className="my-3 rounded-md bg-panel p-2">
    <svg viewBox="0 0 300 112" role="img" className="mx-auto w-full max-w-md">
      <title>{`${name} receptor activity`}</title>
      <desc>{name} activates {receptors} receptors. Filled symbols show activation. Outlined symbols show other receptors in this comparison.</desc>
      <path d="M6 47H294M6 59H294" stroke={muted} strokeWidth="1.5"/>
      {['GLP-1R','GIP-R','GCGR'].map((label,i)=>{
        const active = targets.includes(label)
        return <g key={label} transform={`translate(${50+i*100} 0)`}>
          <path d="M-21 23Q-9 22 0 35Q9 22 21 23L12 42V69L0 78L-12 69V42Z" stroke={active?color:muted} fill={active?color:panel} strokeWidth="2.5"/>
          {active && <circle cy="15" r="7" fill={color}/>}
          <text y="100" textAnchor="middle" fontSize="15" fill={ink}>{label}</text>
        </g>
      })}
    </svg>
    <figcaption className="text-center text-small text-ink-muted">Filled receptors show {name.toLowerCase()} activity.</figcaption>
  </figure>
}

const percent = (n: number) => '−' + Math.abs(n) + '%'
export function TrialCharts() {
  return <figure data-figure="trials" className="mt-4 rounded-md border border-hairline bg-panel p-3">
    <ResearchFigure kind="trials" />
    <figcaption className="text-small text-ink-muted">
      Population means from separate trials, not head-to-head results. Intermediate visits are unavailable here. SURMOUNT-1 and TRIUMPH-4 show efficacy estimates. For TRIUMPH-4, the{' '}
      <a className="underline" href="https://clinicaltrials.gov/study/NCT05931367?tab=results">registered results</a> and the{' '}
      <a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/43001755/">published treatment-policy analysis</a> use different assumptions about treatment changes.
    </figcaption>
    <details className="mt-3 text-small">
      <summary className="cursor-pointer text-accent">View trial data</summary>
      <div className="overflow-x-auto" role="region" aria-label="Trial data" tabIndex={0}>
      <table className="mt-2 w-full min-w-96 text-left tabular-nums">
        <thead><tr>{['Trial','Estimand','Weeks','Active','Placebo'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{incretins.map(t=><tr key={t.study}><th scope="row" className="py-1">{t.study}</th><td>{strategyLabels[t.strategy]}</td><td>{t.weeks}</td><td>{percent(t.change)}</td><td>{percent(t.placebo)}</td></tr>)}</tbody>
      </table>
      </div>
    </details>
  </figure>
}
