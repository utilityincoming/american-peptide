import { angularProjection } from '@/lib/monograph-plots'
import { classifyResidue } from '@/lib/sequence-visualizer'

export default function HelixHero({ sequence, name, mass, length }: {
  sequence: string
  name: string
  mass: string
  length: string
}) {
  const codes = Array.from(sequence)
  const projection = angularProjection(codes)
  if (!projection) return null
  // A second ring keeps residues separated when the 100° wheel repeats.
  const points = projection.points.map(({ dx, dy }, i) => {
    const radius = 42 - Math.floor(i / 18) * 12
    return { x: 48 + dx * radius, y: 48 + dy * radius }
  })
  return (
    <figure className="mb-4 flex h-[72px] items-center gap-4 rounded-md border border-hairline bg-panel px-5 lg:h-[200px] lg:flex-col lg:items-start lg:justify-center">
      <svg role="img" viewBox="0 0 96 96" className="size-14 shrink-0 lg:size-24">
        <title>{`${name} ideal helical projection`}</title>
        <desc>Residues advance 100 degrees and are colored by residue class. This is an ideal projection, not a measured structure.</desc>
        <polyline points={points.map(p => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ')}
          fill="none" stroke="var(--gfx-muted)" strokeOpacity=".38" strokeWidth=".65"/>
        {points.map(({ x, y }, i) => (
          <circle key={i} cx={x} cy={y} r="4" data-residue={classifyResidue(codes[i])} fill="var(--residue-ink)" />
        ))}
      </svg>
      <figcaption className="text-micro text-ink-muted">{mass} · {length}</figcaption>
    </figure>
  )
}
