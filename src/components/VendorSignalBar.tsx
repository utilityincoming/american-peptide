import { useId } from 'react'
import { signalEvidence, trustSignals, type Vendor } from '@/lib/vendors'

export default function VendorSignalBar({ vendor }: { vendor: Vendor }) {
  const hatch = useId()
  const signals = trustSignals(vendor).map(signal => ({
    ...signal,
    status: signalEvidence(vendor, signal.key),
  }))
  const label = signals.map(s => `${s.label}: ${s.status}, ${s.earned ? s.pts : 0} of ${s.pts}`).join(', ')
  return <svg viewBox="0 0 110 12" role="img" aria-label={label} className="h-3 w-24 text-accent">
    <title>{`${vendor.name} transparency score breakdown`}</title>
    <desc>Solid segments have report support. Hatched segments are vendor-stated. Outlines indicate undocumented checks.</desc>
    <defs><pattern id={hatch} width="4" height="4" patternUnits="userSpaceOnUse">
      <path d="M-1 1l2-2M0 4l4-4m-1 5 2-2" stroke="currentColor" />
    </pattern></defs>
    {signals.map((signal, i) => {
      const offset = signals.slice(0, i).reduce((x, s) => x + s.pts + 2, 1)
      const fill = signal.status === 'COA-backed' ? 'currentColor' : signal.earned ? `url(#${hatch})` : 'none'
      return <rect key={signal.key} x={offset} y="2" width={signal.pts} height="8" rx="2" stroke="currentColor" fill={fill} />
    })}
  </svg>
}
