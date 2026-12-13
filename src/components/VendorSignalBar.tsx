import { vendorSignalSummary, type Vendor } from '@/lib/vendors'

export default function VendorSignalBar({ vendor }: { vendor: Vendor }) {
  const signals = vendorSignalSummary(vendor)
  const label = signals.map(s => {
    const band = s.status === 'COA-backed' ? '3P verified' : s.earned ? 'VEN unverified claim' : 'undocumented'
    return `${s.label}: ${band}, ${s.earned ? s.pts : 0} of ${s.pts}`
  }).join(', ')
  return <div data-figure="vendor" className="min-w-0 flex-1">
    <svg viewBox="0 0 110 12" role="img" aria-label={label} preserveAspectRatio="none" className="h-4 w-full text-accent">
    <title>{`${vendor.name} transparency score breakdown`}</title><desc>{label}</desc>

    {signals.map((signal, i) => {
      const offset = signals.slice(0, i).reduce((x, s) => x + s.pts + 2, 1)
      const fill = signal.status === 'COA-backed' ? 'currentColor' : signal.earned ? 'url(#gfx-vendor-hatch)' : 'none'
      return <rect key={signal.key} x={offset} y="2" width={signal.pts} height="8" rx="2" stroke="currentColor" fill={fill} />
    })}
    </svg>
    <p className="text-small text-ink-muted">Solid · COA-backed. Hatched · vendor claim. Outline · undocumented.</p>
  </div>
}
