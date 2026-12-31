import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { mapEntry } from '@/lib/map-entries'
import { mapLayout } from '@/lib/map-layout'

type Entry = Pick<ReturnType<typeof mapEntry>, 'path' | 'name'>

// ImageResponse needs literal SVG colors. The page uses the theme-aware map palette.
const colors: Record<string, string> = {
  C: '#edf6ff', N: '#5ce2c8', O: '#ff987b', Cu: '#ffc798', S: '#ffdf75',
  P: '#d9a5ff', Cl: '#9bd96b', bond: '#95bfc9', accent: '#ff9b83',
}

export function AtlanticMolecule({ entry, share = false }: { entry: Entry; share?: boolean }) {
  const file = join(process.cwd(), 'public', entry.path + '-map.svg')
  const map = mapLayout(readFileSync(file, 'utf8'))
  const color = (key: string) => share ? colors[key] : 'var(--' + key + ')'
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={480} height={280} viewBox="0 0 480 280"
      className={share ? undefined : 'map-palette block h-auto w-full'}
      role="img" aria-label={entry.name + ' heavy atom connectivity. Bond order and stereochemistry omitted.'}>
      <g transform={`translate(240 140) scale(${map.fit / map.unit}) ${map.transform}`}>
        {map.paths.map(({ d, contact }, i) => (
          <path key={i} d={d} fill="none" stroke={color(contact ? 'Cu' : 'bond')}
            strokeWidth={map.unit * 0.1} strokeDasharray={contact ? map.unit * 0.15 : undefined} />
        ))}
        {map.points.map(({ x, y, symbol }, i) => (
          <circle key={i} cx={x} cy={y} r={map.unit * 0.21} fill={color(symbol!)} />
        ))}
        {map.points.filter(point => point.methyl).map(({ x, y }, i) => (
          <circle key={i} cx={x} cy={y} r={map.unit * 0.45} fill="none"
            stroke={color('accent')} strokeWidth={map.unit * 0.08} />
        ))}
      </g>
    </svg>
  )
}

export function HomeSpecimen() {
  const entry = mapEntry('glutathione')
  return (
    <figure className="min-w-0" aria-label={entry.name}>
      <div className="home-specimen"><AtlanticMolecule entry={entry} /></div>
      <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-hairline pt-3 md:mx-4">
        <span className="font-serif text-xl tracking-tight sm:text-2xl">{entry.name}</span>
        <span className="text-xs text-ink-muted tabular-nums sm:text-sm">{entry.mass} Da · CID {entry.cid}</span>
      </figcaption>
    </figure>
  )
}
