import { incretins } from '@/lib/incretins'

type Compound = typeof incretins[number]
const ink = 'var(--gfx-ink)'
const muted = 'var(--gfx-muted)'
const panel = 'var(--panel)'
const accent = 'var(--gfx-accent)'

export function VialHero({ compound }: { compound: Compound }) {
  const { name, slug, targets } = compound
  const stripe = slug === 'semaglutide' ? '#08615E' : slug === 'tirzepatide' ? '#284E80' : '#88384D'
  const paint = (key: string) => `url(#${slug}-${key})`
  const gradients = {
    glass: ['#8096A7', '#D4E2EC', '#F9FCFF', '#E4ECF2', '#EDF4F8', '#D6E3EC', '#ABC0CF', '#E9F1F6', '#8397A8'],
    metal: ['#667888', '#D5DFE6', '#FFFFFF', '#E6EBEF', '#CBD4DC', '#A7B6C4', '#788A9A', '#D0DBE3', '#8496A5'],
    paper: ['#C6D2DC', '#F3F6F9', '#FFFFFF', '#FEFEFE', '#EFF3F7', '#C6D1DC'],
    cake: ['#D7DCDF', '#F8F8F6', '#FFFEFA', '#F4F3EF', '#D1D6DB'],
  }
  const chain = 'M0 164l40-23 40 23 40-23 40 23 40-23M280 120l40-23 40 23 40-23 40 23 40-23'

  return <figure data-figure="hero" className="mx-auto w-full max-w-md">
    <svg role="img" width="480" height="270" viewBox="0 0 480 270" className="h-auto w-full">
      <title>{`${name} research vial`}</title>
      <desc>Illustration of an unbranded glass vial containing a white lyophilized cake, with a brushed aluminum seal and a research use only label.</desc>
      <defs>
        {Object.entries(gradients).map(([key, stops]) =>
          <linearGradient key={key} id={`${slug}-${key}`}>
            {stops.map((stopColor, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={stopColor}/>)}
          </linearGradient>)}
        <linearGradient id={`${slug}-finish`}>
          <stop stopColor="#071B32" stopOpacity=".35"/>
          <stop offset=".23" stopColor="#FFF" stopOpacity=".22"/>
          <stop offset=".56" stopColor="#FFF" stopOpacity="0"/>
          <stop offset=".9" stopColor="#061A30" stopOpacity=".32"/>
          <stop offset="1" stopColor="#FFF" stopOpacity=".18"/>
        </linearGradient>
        <linearGradient id={`${slug}-fade`}>
          {[0, .14, .2, .14, 0].map((opacity, i) =>
            <stop key={i} offset={i / 4} stopColor={muted} stopOpacity={opacity}/>)}
        </linearGradient>
        <radialGradient id={`${slug}-shadow`}>
          <stop stopColor="#0A1F35" stopOpacity=".66"/><stop offset="1" stopColor="#31485C" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id={`${slug}-stage`} cy=".44" r=".72">
          <stop stopColor={panel}/><stop offset="1" stopColor="var(--surface)"/>
        </radialGradient>
      </defs>
      <rect width="480" height="270" rx="18" fill={paint('stage')}/>
      <g aria-hidden="true" fill="none" stroke={paint('fade')}>
        {targets.map((target, i) => <g key={target} transform={`translate(0 ${(i - (targets.length - 1) / 2) * 18})`}>
          <path d={chain} strokeWidth="1.4"/>
          <path d={chain} strokeLinecap="round" strokeDasharray="0 46.14" strokeWidth="7"/>
        </g>)}
      </g>
      <ellipse cx="258" cy="240" rx="142" ry="19" opacity=".45" fill={paint('shadow')}/>
      <ellipse cx="241" cy="241" rx="85" ry="7" fill={paint('shadow')}/>

      {/* Glass shoulder, recessed stopper and reflected light on the heel. */}
      <path d="M198 58V72C198 83 164 83 164 108V222Q164 239 180 240Q240 246 300 240Q316 239 316 222V108C316 83 282 83 282 72V58Z" fill={paint('glass')} stroke="#798D9C" strokeWidth=".9"/>
      <path d="M208 60H272V73Q240 77 208 73Z" fill="#637789" opacity=".43"/>
      <path d="M199 69Q240 74 281 69M174 103Q240 91 306 103M173 229Q240 244 307 229" stroke="#678199" opacity=".45" fill="none"/>
      <path d="M171 109C171 86 204 86 204 74C204 90 184 87 181 109ZM275 74C275 87 308 86 308 109H304C302 89 275 90 275 74Z" fill="white" opacity=".84"/>
      <path d="M172 210Q231 204 308 210V222Q308 236 240 236T172 222Z" fill={paint('cake')}/>
      <path d="M172 210Q185 207 200 208L207 207L218 208Q229 206 241 207L258 206L268 207Q286 206 308 210Q285 214 263 214L249 215L232 214Q202 215 172 210Z" fill="#FFF"/>
      <path d="M191 210h4m16 1h2m6-2h5m10 3h3m16-3h2m7 2h5m12-2h3" stroke="#8798A6" strokeLinecap="round" opacity=".22"/>
      <path d="M170 198V218Q170 234 187 235M310 198V219Q310 234 293 235" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".76" fill="none"/>

      {/* The paper and ink share the curvature of the cylinder. */}
      <path d="M164 107Q240 115 316 107V196Q240 204 164 196Z" fill={paint('paper')}/>
      <path d="M164 107Q240 115 316 107V115Q240 123 164 115Z" fill={stripe}/>
      <path d="M164 107Q240 115 316 107V115Q240 123 164 115Z" fill={paint('finish')}/>
      <g textAnchor="middle" fontFamily="Arial, sans-serif" fill="#162D44">
        <text x="240" y="145" fontSize="19" fontWeight="700" letterSpacing="-.35">{name}</text>
        <text x="240" y="162" fontSize="10.5" letterSpacing="1.25">LYOPHILIZED</text>
        <text x="240" y="187" fontSize="10" fontWeight="700" fill={stripe}>RESEARCH USE ONLY</text>
      </g>
      <path d="M187 172H293" stroke="#607184" strokeWidth=".85"/>

      {/* Rolled aluminum seam and satin cap. */}
      <path d="M192 35H288V59Q288 65 283 65Q240 69 197 65Q192 65 192 59Z" fill={paint('metal')} stroke="#6B7F90"/>
      <path d="M193 58Q240 63 287 58" stroke="#637684" fill="none"/>
      <path d="M193 60Q240 65 287 60" stroke="white" opacity=".65" fill="none"/>
      <rect x="187" y="22" width="106" height="18" rx="4" fill={stripe}/>
      <rect x="187" y="22" width="106" height="18" rx="4" fill={paint('finish')}/>
      <ellipse cx="240" cy="22" rx="52" ry="4" fill={stripe}/>
      <ellipse cx="240" cy="22" rx="51" ry="3.5" fill="white" fillOpacity=".14" stroke="white" strokeOpacity=".48"/>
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
