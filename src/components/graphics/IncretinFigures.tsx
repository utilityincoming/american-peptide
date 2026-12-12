import { incretins } from '@/lib/incretins'

type Compound = typeof incretins[number]
const ink = 'var(--gfx-ink)'
const muted = 'var(--gfx-muted)'
const panel = 'var(--panel)'
const accent = 'var(--gfx-accent)'

export function VialHero({ compound }: { compound: Compound }) {
  const { name, slug, targets } = compound
  const stripe = slug === 'semaglutide' ? '#07615D' : slug === 'tirzepatide' ? '#254E86' : '#913449'
  const paint = (key: string) => `url(#${slug}-${key})`
  const gradients = {
    glass: ['#74899E', '#C1D0DC', '#FAFCFF', '#D4E1EB', '#F1F6FA', '#C1D2DE', '#849DAF', '#E8F1F6', '#718799'],
    metal: ['#758599', '#E0E6EC', '#FFFFFF', '#D2DCE5', '#BBC6D3', '#8A9CAE', '#66798E', '#C1CDD9'],
    paper: ['#C1CBD6', '#F6F9FC', '#FFFFFF', '#FCFDFE', '#EBEFF4', '#BDCAD6'],
    cake: ['#CBD1D5', '#FDFDFA', '#FFF', '#F6F5EE', '#D6DCE1'],
  }
  return <figure data-figure="hero" className="mx-auto w-full max-w-md">
    <svg role="img" width="480" height="270" viewBox="0 0 480 270" className="h-auto w-full">
      <title>{`${name} research vial`}</title>
      <desc>Illustration of an unbranded glass vial containing a white lyophilized cake, with a brushed aluminum seal and a research use only label.</desc>
      <defs>
        {Object.entries(gradients).map(([key, stops]) =>
          <linearGradient key={key} id={`${slug}-${key}`}>
            {stops.map((stopColor,i) => <stop key={i} offset={i/(stops.length-1)} stopColor={stopColor}/>)}
          </linearGradient>)}
        <radialGradient id={`${slug}-shadow`}>
          <stop stopColor="#172D49" stopOpacity=".55"/><stop offset="1" stopColor="#435A71" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={`${slug}-stage`} x2="0" y2="1">
          <stop stopColor={panel}/><stop offset=".78" stopColor="var(--surface)"/><stop offset="1" stopColor={panel}/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" rx="18" fill={paint('stage')}/>
      <g aria-hidden="true" fill="none" stroke={muted} opacity=".18">
        {targets.map((target,i) => <g key={target} transform={`translate(0 ${(i-(targets.length-1)/2)*17})`}>
          <path d="M8 162L48 139L88 162L128 139L168 162L208 139M278 122L318 99L358 122L398 99L438 122L478 99" strokeWidth="1.5"/>
          <path d="M8 162L48 139L88 162L128 139L168 162L208 139M278 122L318 99L358 122L398 99L438 122L478 99" strokeLinecap="round" strokeDasharray="0 46.14" strokeWidth="8"/>
        </g>)}
      </g>
      <ellipse cx="254" cy="239" rx="128" ry="15" fill={paint('shadow')}/>
      <ellipse cx="240" cy="237" rx="73" ry="6" fill={paint('shadow')}/>
      <path d="M199 56V74Q199 80 178 91Q169 97 169 110V220Q169 237 184 237Q240 242 296 237Q311 237 311 220V110Q311 97 302 91Q281 80 281 74V56Z" fill={paint('glass')} stroke="#64788C"/>
      <path d="M204 66V77Q203 82 184 94M275 69V78Q277 84 298 95" stroke="#FFF" strokeWidth="3" fill="none" opacity=".82"/>
      <path d="M180 103Q238 91 300 103M177 223Q230 238 303 223" stroke="#64788C" fill="none" opacity=".58"/>
      <path d="M176 208Q198 203 223 207T304 207V222Q300 233 240 233T176 222Z" fill={paint('cake')}/>
      <path d="M176 208Q225 217 304 207Q265 200 223 205Q187 201 176 208" fill="#FFF"/>
      <path d="M178 105V222M301 106V219" stroke="white" strokeWidth="4" opacity=".68"/>
      <path d="M169 111Q240 117 311 111V194Q240 201 169 194Z" fill={paint('paper')}/>
      <path d="M169 111Q240 117 311 111V121Q240 127 169 121Z" fill={stripe}/>
      <g textAnchor="middle" fontFamily="Arial, sans-serif" fill="#142C48">
        <text x="240" y="148" fontSize="18" fontWeight="700">{name}</text>
        <text x="240" y="163" fontSize="10" letterSpacing="1.2">LYOPHILIZED</text>
        <text x="240" y="185" fontSize="9" fontWeight="700" fill={stripe}>RESEARCH USE ONLY</text>
      </g>
      <path d="M195 170H285" stroke="#52657B"/>
      <rect x="194" y="38" width="92" height="28" rx="5" fill={paint('metal')} stroke="#5C6B7C"/>
      <path d="M195 59Q240 62 285 59" stroke="#58687B" fill="none"/>
      <rect x="189" y="26" width="102" height="17" rx="5" fill={stripe}/>
      <ellipse cx="240" cy="26" rx="50" ry="4" fill={stripe}/>
      <path d="M193 28Q240 33 287 28" stroke="#fff" strokeOpacity=".45" fill="none"/>
      <text x="20" y="248" fontSize="11" fill={muted} letterSpacing="1.4">ILLUSTRATION</text>
    </svg>
  </figure>
}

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
      <table className="mt-2 w-full text-left tabular-nums">
        <thead><tr>{['Trial','Weeks','Active','Placebo'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{incretins.map(t=><tr key={t.study}><th scope="row" className="py-1">{t.study}</th><td>{t.weeks}</td><td>{percent(t.change)}</td><td>{percent(t.placebo)}</td></tr>)}</tbody>
      </table>
    </details>
  </figure>
}
