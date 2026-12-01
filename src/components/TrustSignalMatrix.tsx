import VendorSignalBar from './VendorSignalBar'
import { trustSignals, type Vendor } from '@/lib/vendors'

export default function TrustSignalMatrix({ vendor, score }: { vendor: Vendor; score: number }) {
  const signals = trustSignals(vendor)
  const rows = signals.map(({ key, label, earned }) => ({
    label,
    status: !earned ? 'Undocumented'
      : vendor.trust.reportBackedChecks?.some(check => check === key)
        ? 'COA-backed' : 'Vendor-stated',
    filled: earned ? vendor.trust.reportBackedChecks?.some(check => check === key) ? 14 : 7 : 0,
  }))
  const lab = vendor.trust.namedLab
  rows.push({ label: 'Named laboratory', status: lab ?? 'Undocumented', filled: lab ? 14 : 0 })
  return <figure className="bench-well mb-3 p-3">
    <figcaption className="mb-2 flex justify-between text-sm font-semibold">
      <span>Transparency checks</span><span className="inline-flex flex-wrap items-center justify-end gap-2 tabular-nums"><VendorSignalBar vendor={vendor} />{score}/100</span>
    </figcaption>
    <dl className="grid gap-1 text-xs">
      {rows.map(({ label, status, filled }) => <div key={label} className="flex items-baseline justify-between gap-2 border-t border-hairline pt-1">
        <dt>{label}</dt><dd className="flex items-center gap-2 text-right">
          <svg viewBox="0 0 16 8" className="h-2 w-4 shrink-0 text-accent" aria-hidden="true">
            <rect x="1" y="1" width="14" height="6" rx="2" stroke="currentColor" fill="none" />
            {filled > 0 && <rect x="1" y="1" width={filled} height="6" rx="2" fill="currentColor" />}
          </svg>{status}
        </dd>
      </div>)}
    </dl>
    {lab && <p className="mt-2 text-xs text-ink-muted">Verify the report number with the named laboratory for your lot.</p>}
  </figure>
}
