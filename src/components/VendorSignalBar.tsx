import { signalEvidence, trustSignals, type Vendor } from '@/lib/vendors'

export default function VendorSignalBar({ vendor }: { vendor: Vendor }) {
  const signals = trustSignals(vendor).map(signal => ({
    ...signal,
    status: signalEvidence(vendor, signal.key),
  }))
  const label = signals.map(s => {
    const band = s.status === 'COA-backed' ? '3P verified' : s.earned ? 'VEN unverified claim' : 'undocumented'
    return `${s.label}: ${band}, ${s.earned ? s.pts : 0} of ${s.pts}`
  }).join(', ')
  return <svg viewBox="0 0 110 12" role="img" aria-label={label} className="h-3 w-24 text-accent">
    <title>{`${vendor.name} transparency score breakdown`}</title>
    <desc>Solid segments are verified 3P signals. Hatched segments are unverified VEN claims. Outlines indicate undocumented checks.</desc>

    {signals.map((signal, i) => {
      const offset = signals.slice(0, i).reduce((x, s) => x + s.pts + 2, 1)
      const fill = signal.status === 'COA-backed' ? 'currentColor' : signal.earned ? 'url(#gfx-vendor-hatch)' : 'none'
      return <rect key={signal.key} x={offset} y="2" width={signal.pts} height="8" rx="2" stroke="currentColor" fill={fill} />
    })}
  </svg>
}
