import ResearchFigure from './ResearchFigure'
import { TrialTable } from '../EstimandTable'
import { analyses, percent, trialCaption, trialRows } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'

type Compound = typeof incretins[number]
const ink = 'var(--gfx-ink)'
const muted = 'var(--gfx-muted)'
const panel = 'var(--panel)'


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
      <figcaption className="text-center text-small text-ink-muted">Filled circles indicate receptor activation. Symbols do not represent potency or clinical efficacy.</figcaption>
    </figure>
    <ResearchFigure kind="receptors" />
  </>
}

export function ReceptorPanel({ compound }: { compound: Compound }) {
  const { name, targets, receptors, hue } = compound
  const color = `var(--hue-${hue})`
  return (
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
  )
}

export function TrialCharts() {
  return <>
    <figure data-figure="trials" className="mt-4 rounded-md border border-hairline bg-panel p-3">
      <h3 className="text-h3">Mean change in body weight</h3>
      <div className="grid gap-2 md:grid-cols-3">
        {incretins.map(compound => {
          const { name, slug } = compound
          const rows = trialRows(compound)
          const study = analyses[slug]
          return <div key={slug} className="mx-auto flex w-full max-w-[210px] flex-col">
            <p className="mt-3 text-small font-semibold">{name}</p>
            <p className="text-xs text-ink-muted">{trialCaption(study)}</p>
            <svg data-study={slug} viewBox="0 0 210 180" role="img" className="mt-auto w-full">
              <title>{`${name} mean weight change at ${study.weeks} weeks`}</title>
              <desc>{rows.map(row => row.label + ' ' + percent(row.value)).join('. ')}</desc>
              {rows.map(({ label, value }, i) => (
                <g key={label} data-row={label} transform={`translate(0 ${i * 48})`} fill={ink}>
                  <text x="2" y="16" fontSize="12">{label.replace(' estimand', '').replace('treatment-regimen', 'regimen')}</text>
                  <text x="207" y="16" fontSize="13" textAnchor="end">{percent(value)}</text>
                  <rect x={204 + value * 6.5} y="23" width={Math.abs(value) * 6.5} height="10"
                    fill={i === 2 ? muted : 'var(--gfx-accent)'}/>
                  <path d="M204 21V36" stroke={muted}/>
                </g>
              ))}
              {[30,20,10,0].map(n => <text key={n} x={n === 30 ? 1 : 204 - n * 6.5} y="163" fontSize="12"
                textAnchor={n === 30 ? 'start' : n ? 'middle' : 'end'} fill={muted}>{n ? '−' + n : 0}%</text>)}
            </svg>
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
