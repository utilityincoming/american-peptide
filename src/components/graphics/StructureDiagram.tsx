import { sequenceLabels } from '@/lib/incretin-sequence'
import { inspectSequence } from '@/lib/sequence-visualizer'

const ink = 'var(--gfx-ink)'
const accent = 'var(--gfx-accent)'
const muted = 'var(--gfx-muted)'

export function ModificationStrip() {
  const { lysine, cTerm, terminal, linker } = sequenceLabels('retatrutide')
  return <figure className="w-full rounded-md bg-panel p-3" data-figure="modifications">
    <svg role="img" viewBox="0 0 360 115" className="w-full">
      <title>Retatrutide backbone modifications</title>
      <desc>Aib at positions 2 and 20, 2-methyl-leucine at 13, and acylated lysine at {lysine}. The chain ends in {terminal}.</desc>
      <path d="M18 50H342M154 50V88H192M120 50V74H95" fill="none" stroke={muted} strokeWidth="2"/>
      <g fill={accent}>
        <circle cx="18" cy="50" r="4"/><circle cx="342" cy="50" r="4"/>
        <path d="M27 42l8 8-8 8-8-8ZM180 42l8 8-8 8-8-8Z"/>
        <rect x="147" y="43" width="14" height="14" rx="2"/>
        <circle cx="120" cy="50" r="6"/>
      </g>
      <g fill={ink} fontSize="13" textAnchor="middle">
        <text x="30" y="30">Aib 2</text><text x="198" y="30">Aib 20</text><text x="138" y="30">Lys {lysine}</text>
        <text x="55" y="78">MeLeu 13</text><text x="306" y="30" aria-label={cTerm}>{terminal}</text>
        <text x="267" y="92">{linker}</text>
      </g>
    </svg>
    <figcaption className="text-small text-ink-muted">Retatrutide · Lys{lysine} acylated · <abbr title={cTerm}>{terminal}</abbr>. Positions follow WHO Proposed INN List 128.</figcaption>
  </figure>
}

export function StructureDiagram({ name, formula, mass, sequence }: {
  name: string; formula?: string | null; mass: string | null; sequence?: string | null
}) {
  const { lysine, cTerm, terminal, site } = sequenceLabels(name.toLowerCase())
  const chain = inspectSequence(sequence, false)
  const symbols = chain?.residues.map(r => r.code).join('') ?? ''
  const rows = symbols.match(/.{1,13}/g) ?? []
  const elements = [...(formula ?? '').matchAll(/([A-Z][a-z]?)(\d*)/g)]
  return <figure className="w-full" data-figure="structure">
    <svg role="img" viewBox="0 0 390 195" className="w-full rounded-md bg-panel font-scientific">
      <title>{`${name} 2D structure`}</title>
      <desc>{name}, {formula}, {mass} grams per mole. {symbols ? 'Backbone from N to C: '+symbols+'. '+chain?.annotation : 'Element totals from PubChem. Connectivity is unavailable.'}</desc>
      {symbols ? <>
        <text x="18" y="25" fontSize="13" fill={muted}>N → C · Backbone positions</text>
        {rows.map((row,i) => <g key={i} fontSize="14" fill={ink} textAnchor="middle" transform={`translate(0 ${55+39*i})`}>
          <text x="18" y="5" fill={muted}>{1+13*i}</text>
          <path d={`M54 0h${(row.length-1)*25}`} stroke={muted} strokeWidth="2"/>
          {[...row].map((code,j)=>{
            const position = 1+13*i+j
            const modified = name === 'Retatrutide'
              ? [2, 13, lysine, 20, symbols.length].includes(position)
              : position === lysine || position === 2 || (name === 'Tirzepatide' && position === 13)
            return <g key={j} transform={`translate(${54+j*25} 0)`}>
              <circle r="10" stroke={modified?accent:muted} fill={modified?accent:'var(--panel)'}/>
              <text y="5" fill={modified?'var(--panel)':undefined}>{code}</text>
            </g>
          })}
        </g>)}
        <text x="18" y="177" fontSize="14" fill={ink}>{name === 'Retatrutide' ? 'Aib 2, 20 · MeLeu 13' : name === 'Tirzepatide' ? 'Aib 2, 13' : 'Aib 2'} · Lys {lysine} · <tspan aria-label={cTerm}>{terminal}</tspan></text>
      </> : <>
        <text x="195" y="38" textAnchor="middle" fontSize="18" fill={ink}>{formula}</text>
        {elements.map(([,symbol,count],i)=><g key={symbol} transform={`translate(${63+88*i} 97)`}>
          <rect x="-34" y="-33" width="68" height="70" rx="10" stroke={muted} fill="none"/>
          <text textAnchor="middle" y="-3" fontSize="24" fill={accent}>{symbol}</text>
          <text textAnchor="middle" y="23" fontSize="18" fill={ink}>{count||1}</text>
        </g>)}
        <text x="195" y="168" textAnchor="middle" fontSize="15" fill={muted}>{mass} g/mol</text>
      </>}
    </svg>
    <figcaption className="mt-2 text-small text-ink-muted">{symbols
      ? <>{site} · <abbr title={cTerm}>{terminal}</abbr>. Filled sites mark modified residues. Positions count from the N-terminus. See the specification for the chemical modifications.</>
      : 'PubChem formula schematic. Counts show atoms per molecule, without bond or sequence information.'}</figcaption>
  </figure>
}
