import { vendorSignalSummary, type Vendor } from '@/lib/vendors'

export default function VendorSignalBar({ vendor }: { vendor: Vendor }) {
  const signals = vendorSignalSummary(vendor)
  const label = signals.map(s => {
    const band = s.status === 'COA-backed' ? '3P verified' : s.earned ? 'VEN unverified claim' : 'undocumented'
    return `${s.label}: ${band}, ${s.earned ? s.pts : 0} of ${s.pts}`
  }).join(', ')
  return <div data-figure="vendor" className="w-52 max-w-full">
    <svg viewBox="0 0 110 12" role="img" aria-label={label} preserveAspectRatio="none" className="h-4 w-full text-accent">
    <title>{`${vendor.name} transparency score breakdown`}</title><desc>{label}</desc>

    {signals.map((signal, i) => {
      const offset = signals.slice(0, i).reduce((x, s) => x + s.pts + 2, 1)
      const fill = signal.status === 'COA-backed' ? 'currentColor' : signal.earned ? 'url(#gfx-vendor-hatch)' : 'none'
      return <rect key={signal.key} x={offset} y="2" width={signal.pts} height="8" rx="2" stroke="currentColor" fill={fill} />
    })}
    </svg>
    <ol className="mt-1 hidden text-[11px] text-ink-muted sm:block">
      {signals.map(s => <li key={s.key} className="flex justify-between gap-1">
        <span>{s.label}</span><span>{s.earned ? s.pts : 0}/{s.pts}</span>
      </li>)}
    </ol>
    <p className="text-[10px] text-ink-muted">Solid · COA-backed. Hatched · vendor claim. Outline · undocumented.</p>
  </div>
}
