import { angularProjection } from '@/lib/monograph-plots'
import type { inspectSequence } from '@/lib/sequence-visualizer'

type Residues = NonNullable<ReturnType<typeof inspectSequence>>['residues']

export default function SequenceTopologyPlot({ residues, active, hover, select }: {
  residues: Residues; active: number; hover: (i: number | null) => void; select: (i: number) => void
}) {
  // Eighteen positions span five helical turns before the angles repeat.
  const start = Math.floor(active / 18) * 18
  const segment = residues.slice(start, start + 18)
  const linear = residues.length <= 18 && residues.filter(r => r.category === 'special').length >= residues.length / 3
  const projection = angularProjection(segment.map(r => r.code ?? ''))
  if (!projection) return <p className="text-small text-ink-muted">Projection unavailable for this segment’s non-standard residues.</p>
  const title = linear ? 'Charge and turn propensity' : 'Ideal helical projection'
  return <figure className="mt-4 rounded-md border border-hairline bg-panel p-3 tabular-nums">
    <figcaption className="font-semibold">{title} · residues {start + 1}–{start + segment.length}</figcaption>
    <p className="text-small text-ink-muted">{linear
      ? 'Basic side chains above baseline, acidic below. Diamonds mark glycine and proline turn sites.'
      : 'Angular model at 100° per residue. The arrow shows the mean hydropathy vector on the Kyte–Doolittle scale; folded structure is undetermined.'}</p>
    <svg role="group" aria-label={title} viewBox={linear ? '0 0 360 88' : '0 0 240 240'} className={linear ? 'w-full max-w-xl' : 'mx-auto block w-full max-w-72'} onPointerLeave={() => hover(null)}>
      <title>{`${title} · residues ${start + 1}–${start + segment.length}`}</title>
      <desc>{linear ? 'Charge above and below baseline, with diamonds for turn sites.' : `Mean Kyte–Doolittle hydropathy vector, magnitude ${projection.moment.toFixed(2)}. Each residue advances 100 degrees.`}</desc>
      {linear ? <path d="M10 44H350" stroke="var(--gfx-muted)"/> : <>
        <circle cx="120" cy="120" r="95" fill="none" stroke="var(--gfx-muted)"/>
        <path d={`M120 120 l${projection.x * 19} ${projection.y * 19}`} stroke="var(--gfx-ink)" strokeWidth="3" markerEnd="url(#gfx-arrow)"/>
      </>}
      {segment.map((r,i) => {
        const pos = start + i
        const x = linear ? 12 + i * 336 / Math.max(1, segment.length - 1) : 120 + projection.points[i].dx * 95
        const y = linear ? 44 + (r.category === 'basic' ? -22 : r.category === 'acidic' ? 22 : 0) : 120 + projection.points[i].dy * 95
        const fill = pos === active ? 'var(--gfx-accent)' : 'var(--panel)'
        return <g key={pos} transform={`translate(${x} ${y})`} role="button" aria-label={`Residue ${pos + 1}, ${r.name}`} tabIndex={pos === active ? 0 : -1}
          onFocus={() => select(pos)} onPointerEnter={() => hover(pos)} onClick={() => select(pos)}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              select(pos)
            }
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
              event.preventDefault()
              const next = (i + (event.key === 'ArrowRight' ? 1 : -1) + segment.length) % segment.length
              event.currentTarget.ownerSVGElement?.querySelectorAll<SVGGElement>('[role="button"]')[next]?.focus()
            }
          }} className="cursor-pointer">
          <title>{`${pos + 1}. ${r.name}`}</title>
          {linear && r.category === 'special'
            ? <path d="M0 -11L11 0 0 11 -11 0Z" fill={fill} stroke="var(--gfx-muted)"/>
            : <circle r={linear ? 9 : 13} fill={fill} stroke="var(--gfx-muted)"/>}
          <text y="4" textAnchor="middle" fontSize="12" fill={pos === active ? 'var(--panel)' : 'var(--gfx-ink)'}>{r.code}</text>
        </g>
      })}
    </svg>
    <p className="text-small text-ink-muted">Selected {active + 1} · {residues[active].name}{!linear && ` · μH ${projection.moment.toFixed(2)}`}. Use the ribbon arrow keys to inspect residues.</p>
  </figure>
}
