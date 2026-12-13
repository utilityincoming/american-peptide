import ResearchFigure from './ResearchFigure'
import { strategyLabels } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'

type Compound = typeof incretins[number]
const ink = 'var(--gfx-ink)'
const muted = 'var(--gfx-muted)'
const panel = 'var(--panel)'
const accent = 'var(--gfx-accent)'

export function Receptors({ compound }: { compound: Compound }) {
  const { name, targets, receptors, hue } = compound
  const color = `var(--hue-${hue})`
  return <figure data-figure="receptors" className="my-3 rounded-lg bg-panel p-2">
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
    <figcaption className="text-center text-xs text-ink-muted">Filled receptors show {name.toLowerCase()} activity.</figcaption>
  </figure>
}

const percent = (n: number) => '−' + Math.abs(n) + '%'
export function TrialCharts() {
  return <figure data-figure="trials" className="mt-4 rounded-lg border border-hairline bg-panel p-3">
    <h3 className="text-sm font-semibold">Mean change in body weight</h3>
    <div className="grid gap-2 md:grid-cols-3">
      {incretins.map(({ name, study, weeks, change, placebo, arm }) => (
        <div key={study} className="mx-auto w-full max-w-xs">
          <p className="mt-3 text-sm font-medium">{study}</p>
          <p className="text-xs text-ink-muted">{name} · {arm}</p>
          <svg viewBox="0 0 210 180" role="img" className="w-full">
            <title>{`${study} mean weight change at ${weeks} weeks`}</title>
            <desc>{name} {percent(change)}. Placebo {percent(placebo)}. Straight segments illustrate endpoints only.</desc>
            {[0,10,20,30].map(n=><g key={n}>
              <text x="35" y={24+n*4} fontSize="12" textAnchor="end" fill={muted}>{n?'−'+n:0}%</text>
              <path d={`M40 ${20+n*4}H132`} stroke={muted} strokeWidth=".8" strokeDasharray={n?'2 4':undefined}/>
            </g>)}
            {[placebo,change].map((value,i)=>{
              const x = 40 + weeks*1.25, y = 20 - value*4
              const color = i ? accent : ink
              return <g key={i} fill={color}>
                <path d={`M40 20L${x} ${y}`} stroke={color} strokeWidth="2.5" strokeDasharray={i?undefined:'5 3'}/>
                <circle cx={x} cy={y} r="3.5"/>
                <text x={x+7} y={y-3} fontSize="12">{i?'Active':'Placebo'}</text>
                <text x={x+7} y={y+11} fontSize="13" fontWeight="600">{percent(value)}</text>
              </g>
            })}
            <path d="M40 20V144" stroke={muted}/>
            <text x="40" y="162" fontSize="12" fill={ink}>0</text>
            <text x={40+weeks*1.25} y="162" textAnchor="middle" fontSize="12" fill={ink}>{weeks} weeks</text>
          </svg>
        </div>
      ))}
    </div>
    <figcaption className="text-xs leading-relaxed text-ink-muted">
      Population means from separate trials, not head-to-head results. Illustrative lines connect baseline and endpoint only. Intermediate visits are unavailable here. SURMOUNT-1 and TRIUMPH-4 show efficacy estimates. For TRIUMPH-4, the{' '}
      <a className="underline" href="https://clinicaltrials.gov/study/NCT05931367?tab=results">registered results</a> and the{' '}
      <a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/43001755/">published treatment-policy analysis</a> use different assumptions about treatment changes.
    </figcaption>
    <details className="mt-3 text-xs">
      <summary className="cursor-pointer text-accent">View trial data</summary>
      <div className="overflow-x-auto" role="region" aria-label="Trial data" tabIndex={0}>
      <table className="mt-2 w-full min-w-96 text-left tabular-nums">
        <thead><tr>{['Trial','Estimand','Weeks','Active','Placebo'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{incretins.map(t=><tr key={t.study}><th scope="row" className="py-1">{t.study}</th><td>{strategyLabels[t.strategy]}</td><td>{t.weeks}</td><td>{percent(t.change)}</td><td>{percent(t.placebo)}</td></tr>)}</tbody>
      </table>
      </div>
    </details>
    <ResearchFigure kind="trials" />
  </figure>
}
