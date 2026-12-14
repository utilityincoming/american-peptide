import { approvalFilters, floorFilters, floorGuide, masses, type DiscoveryKey, type discoveryValues } from '@/lib/catalog-discovery'
import { sources, stages } from '@/lib/catalog-evidence'

const filterField = 'min-h-11 w-full min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-base text-ink sm:text-sm'

export default function DiscoveryControls({ areas, peptides, filters, onFilter }: {
  areas: { slug: string; label: string }[]
  peptides: { approval: string; evidence: { stage: string } }[]
  filters: ReturnType<typeof discoveryValues>
  onFilter?: (key: DiscoveryKey, value: string) => void
}) {
  const { area, mechanism, approval, evidence, phase, floor } = filters
  // The comparison page uses a native GET form. Catalog filters update in place.
  function bind(name: DiscoveryKey, value: string) {
    if (!onFilter) return { name, defaultValue: value }
    return { name, value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onFilter(name, e.target.value) }
  }
  return (
    <>
      <div className="grid grid-cols-1 gap-3 min-[375px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
          Research area
          <select className={filterField} {...bind('area', area?.slug ?? '')}>
            <option value="">All areas</option>
            {areas.map(item => <option key={item.slug} value={item.slug}>{item.label}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
          Molecular mass
          <select className={filterField} {...bind('mass', filters.mass?.[0] ?? '')}>
            <option value="">All masses</option>
            {masses.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
          Mechanism
          <input className={filterField} list="mechanism-examples" placeholder="e.g. GLP-1" {...bind('mechanism', mechanism)} />
          <datalist id="mechanism-examples">
            {['GLP-1', 'GHRH', 'GHS-R1a', 'Amylin', 'Melanocortin', 'Collagen', 'VEGF', 'AMPK', 'GABA'].map(name => <option key={name} value={name} />)}
          </datalist>
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
          US status
          <select className={filterField} {...bind('fda', approval?.[0] ?? '')}>
            <option value="">All statuses</option>
            {approvalFilters.filter(([key]) => peptides.some(p => p.approval === key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
          Evidence floor
          <select className={filterField} {...bind('floor', floor?.[0] ?? '')}>
            <option value="">All tiers</option>
            {floorFilters.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
          Evidence source
          <select className={filterField} {...bind('evidence', evidence?.[0] ?? '')}>
            <option value="">All sources</option>
            {sources.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
          Highest listed phase
          <select className={filterField} {...bind('phase', phase?.[0] ?? '')}>
            <option value="">All phases</option>
            {stages.filter(([key]) => peptides.some(p => p.evidence.stage === key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        {floorGuide} Mechanism searches include hypotheses. Counts cover saved records only. Trial phase does not establish efficacy or FDA approval.
      </p>
    </>
  )
}
