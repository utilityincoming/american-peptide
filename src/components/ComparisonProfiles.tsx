import { massPosition, sequenceProfile } from '@/lib/peptide-visuals'
import CatalogFloor from './CatalogFloor'
import type { DiscoveryFields } from '@/lib/catalog-discovery'
import type { CatalogCard } from '@/lib/catalog-card'

export default function ComparisonProfiles({ peptides }: { peptides: (CatalogCard & Pick<DiscoveryFields, 'floor'>)[] }) {
  const profiles = peptides.map(peptide => sequenceProfile(peptide.sequence))
  const longest = Math.max(1, ...profiles.map(profile => profile.length))
  return <div className="grid grid-cols-2 gap-2 text-ink tabular-nums md:flex">
    {peptides.map((peptide, index) => {
      const profile = profiles[index]
      const mass = massPosition(peptide.molecularWeight)
      const labels = [
        { name: 'Mass', value: mass, text: mass === null ? 'Unavailable' : `${peptide.molecularWeight} Da` },
        { name: 'Length', value: profile.length ? profile.length / longest : null, text: profile.length ? `${profile.length} aa` : 'Unavailable' },
      ]
      return <figure key={peptide.slug} className="bench-well min-w-0 flex-1 rounded-lg p-2 sm:p-4">
        <figcaption className="mb-3 font-serif text-lg font-semibold wrap-anywhere sm:text-2xl">
          {peptide.name}
          <CatalogFloor floor={peptide.floor} />
        </figcaption>
        {labels.map(({ name, value, text }) => <div key={name} className="mb-2 text-xs">
          <div className="flex flex-wrap justify-between gap-x-2"><span>{name}</span><span className="font-scientific">{text}</span></div>
          <svg role="img" aria-label={`${name}: ${text}`} viewBox="-1 0 102 8" preserveAspectRatio="none" className="h-2 w-full">
            <title>{name === 'Mass' ? 'Log mass, 150 to 150,000 Da' : 'Length relative to longest selected backbone'}</title>
            <path d="M0 4h100" stroke="var(--gfx-muted)" strokeDasharray={value === null ? '2 3' : undefined}/>
            {value !== null && <><path d={`M0 4H${100 * value}`} stroke="var(--gfx-accent)" strokeWidth="4"/><path d={`M${100 * value} 0v8`} stroke="var(--gfx-ink)"/></>}
          </svg>
        </div>)}
        <div className="text-xs text-ink-muted">Kyte–Doolittle hydropathy</div>
        {profile.min === null ? <p className="text-xs">Unavailable</p> : <>
          <svg viewBox="-2 0 104 50" preserveAspectRatio="none" className="h-10 w-full" role="img" aria-label={`${peptide.name} hydropathy, minimum ${profile.min}, maximum ${profile.max}`}>
            <title>Hydropathy by listed residue</title><desc>Vertical scale −4.5 to +4.5. The dashed line marks zero. Gaps indicate unknown residues.</desc>
            <path d="M0 25h100" stroke="var(--gfx-muted)" strokeDasharray="2 3"/>
            <path d={profile.path} fill="none" stroke="var(--gfx-accent)" strokeWidth="1.75" vectorEffect="non-scaling-stroke"/>
            {profile.isolated.map(point => point && <circle key={point.x} cx={point.x} cy={point.y} r="1.5" fill="var(--gfx-accent)"/>)}
          </svg>
          <p className="font-scientific text-xs">{profile.min} to {profile.max}</p>
        </>}
      </figure>
    })}
  </div>
}
