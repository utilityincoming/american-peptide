const wave = 'var(--crest-wave)'
const coral = 'var(--crest-coral)'
const ink = 'var(--ink)'
const paper = 'var(--crest-paper)'

/** Decorative engravings, independent of compound data and evidence tiers. */
export default function DirectoryArt({ variant }: { variant: 'catalog' | 'sources' | 'tools' | 'lookup' | 'compare' }) {
  return (
    <svg className="directory-art" aria-hidden="true" viewBox="0 0 400 224" fill="none" stroke={wave} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="200" cy="112" r="97" opacity=".42" />
      <circle cx="200" cy="112" r="76" opacity=".27" />
      <circle cx="200" cy="112" r="98" strokeWidth="6" strokeDasharray="1 9" pathLength="600" opacity=".5" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M200 6v12" transform={`rotate(${30 * i} 200 112)`} opacity=".7" />
      ))}
      {variant === 'sources' && <Records />}
      {variant === 'lookup' && <Records lensOnly />}
      {variant === 'compare' && (
        <>
          <circle cx="158" cy="112" r="72" strokeWidth="2" />
          <circle cx="242" cy="112" r="72" stroke={coral} strokeWidth="2" />
          <path d="M120 112h160M200 22v180" stroke={ink} strokeDasharray="3 5" />
          <circle cx="158" cy="112" r="7" fill={wave} />
          <circle cx="242" cy="112" r="7" stroke={coral} fill={coral} />
        </>
      )}
      {(variant === 'tools' || variant === 'catalog') && <Tide tools={variant === 'tools'} />}
    </svg>
  )
}

function Records({ lensOnly = false }) {
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M8 125C110 85 198 187 292 117Q347 76 392 84" transform={`translate(0 ${i * 4})`} opacity=".8" />
      ))}
      {!lensOnly && <g transform="rotate(-9 196 110)" fill={paper} strokeWidth="2">
        <rect x="120" y="54" width="105" height="135" rx="5" />
        <rect x="132" y="44" width="105" height="135" rx="5" />
        <rect x="144" y="34" width="105" height="135" rx="5" stroke={ink} />
        <path d="M161 56h41" stroke={coral} strokeWidth="4" />
        <path d="M161 76h71m-71 12h71m-71 12h71m-71 12h71m-71 12h71m-71 12h38" strokeWidth="1.6" />
      </g>}
      <g transform={lensOnly ? 'translate(-130 -56) scale(1.4)' : undefined}>
      <path d="M264 144l37 37" stroke={ink} strokeWidth="11" />
      <circle cx="236" cy="116" r="45" fill={paper} stroke={ink} strokeWidth="3" />
      <circle cx="236" cy="116" r="38" opacity=".62" />
      <path d="M209 103h54m-54 6h54m-54 6h54m-54 6h54m-54 6h54" opacity=".52" />
      <path d="M213 124l15-15 14 14 18-20" stroke={coral} strokeWidth="3" />
      {[[213, 124], [228, 109], [242, 123], [260, 103]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4" fill={coral} stroke="none" />
      ))}
      </g>
    </>
  )
}

const nodes = [[46, 144], [91, 139], [127, 103], [164, 99], [198, 125], [227, 160], [274, 166], [315, 144], [353, 111]]

function Tide({ tools }: { tools: boolean }) {
  return (
    <>
      <g stroke={coral} strokeWidth="3.2">
        {Array.from({ length: 16 }, (_, i) => {
          const y = 4 * i - 30
          const half = Math.round(Math.sqrt(32 ** 2 - y ** 2))
          return <path key={i} d={`M${263 - half} ${65 + y}h${2 * half}`} />
        })}
      </g>
      {Array.from({ length: 19 }, (_, i) => {
        const d = tools
          ? `M9 ${140 + i * 1.6}C97 136 103 ${152 - i * 7} 173 ${101 + i * 3}S251 ${236 - i * 6} 302 ${118 + i * 1.8}Q355 ${58 + i * 3} 391 ${101 + i * 2.7}`
          : `M8 ${111 + i * 2.2}C104 ${185 - i * 3} 113 ${4 + i * 3.3} 190 ${78 + i * 3.7}S291 ${217 - i * 5.6} 392 ${90 + i * 1.6}`
        return <path key={i} d={d} stroke={i % 6 ? wave : ink} strokeWidth={i % 6 ? 1 : 1.6} />
      })}
      {tools ? (
        <>
          <path d="M38 174H363" stroke={ink} opacity=".6" />
          <path d="M38 171H363" stroke={ink} strokeDasharray="1 12" strokeWidth="6" opacity=".7" />
          {[[127, 70], [235, 126], [332, 102]].map(([x, y]) => (
            <g key={x} stroke={coral}>
              <path d={`M${x} ${y}V174`} strokeWidth="1.6" />
              <circle cx={x} cy={y} r="6" fill={coral} />
              <circle cx={x} cy={y} r="10" opacity=".68" />
            </g>
          ))}
        </>
      ) : (
        <>
          <polyline points={nodes.join(' ')} stroke={ink} strokeWidth="2.7" />
          {nodes.map(([x, y], i) => (
            <g key={x}>
              <circle cx={x} cy={y} r="9" stroke={i % 3 === 1 ? coral : ink} fill={paper} strokeWidth="2" />
              <circle cx={x} cy={y} r="5.4" stroke="none" fill={i % 3 === 1 ? coral : wave} />
            </g>
          ))}
        </>
      )}
    </>
  )
}
