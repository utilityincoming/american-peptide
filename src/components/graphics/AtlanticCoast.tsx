const contours = {
  horizon: 'M0 158Q83 127 171 170T340 165T470 155',
  headland: 'M0 218Q180 244 282 192T470 132',
  cliff: 'M0 175Q83 145 160 193T330 237T470 231',
  water: 'M0 260Q74 246 157 261T314 257T470 257',
}

// Decorative engraving. Shared contours keep the SVG small at every size.
export default function AtlanticCoast() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 470 365"
      className="mx-auto w-full max-w-64 self-center lg:max-w-md" data-atlantic-coast="">
      <defs>
        <clipPath id="coast-frame"><circle cx="235" cy="181" r="166" /></clipPath>
        <pattern id="coast-sun" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="4.5" fill="var(--action)" />
        </pattern>
        {Object.entries(contours).map(([layer, d]) => <path key={layer} id={'coast-' + layer} d={d} />)}
      </defs>
      <g clipPath="url(#coast-frame)">
        <circle cx="306" cy="116" r="47" fill="url(#coast-sun)" />
        {Object.entries(contours).map(([layer, d], i) => (
          <g key={layer} fill="none" stroke={i % 2 ? 'var(--ink)' : 'var(--accent)'}
            strokeWidth={i === 1 ? 2 : 1.4}>
            <path d={d + 'V400H0Z'} fill="var(--wash)" stroke="none" />
            <use href={'#coast-' + layer} />
            {Array.from({ length: [24, 39, 28, 25][i] }, (_, j) => (
              <use key={j} href={'#coast-' + layer} y={4 * (j + 1)} />
            ))}
          </g>
        ))}
        <path fill="var(--ink)" d="M114 176L119 124H131L136 181Z M116 124V118H134V124Z M119 117V105H131V117H127V109H123V117Z M115 105L125 96L135 105Z M124 98V90H126V98Z M138 182V154L150 145L163 154V196Z" />
      </g>
      <g stroke="var(--ink)" fill="none">
        <circle cx="235" cy="181" r="166" opacity=".32" />
        <path d="M235 1V22 M235 340V361 M58 181H76 M394 181H412" />
      </g>
    </svg>
  )
}
