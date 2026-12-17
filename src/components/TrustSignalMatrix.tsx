import type { ReactNode } from 'react'
import { vendorSignalSummary, type Vendor } from '@/lib/vendors'

export default function TrustSignalMatrix({ vendor, children }: { vendor: Vendor; children?: ReactNode }) {
  const signals = vendorSignalSummary(vendor)
  const rows: { label: string; status: string; filled: number }[] = signals.map(({ label, earned, status }) => {
    return { label, status, filled: status === 'COA-backed' ? 14 : earned ? 7 : 0 }
  })
  const lab = vendor.trust.namedLab
  rows.push({ label: 'Named laboratory', status: lab ?? 'Undocumented', filled: lab ? 14 : 0 })
  return <details className="group/checks mb-2 tabular-nums rounded-md border border-hairline px-3 py-2">
    <summary className="cursor-pointer py-3 text-small font-semibold">
      <span className="group-open/checks:hidden">Show all {rows.length} checks</span>
      <span className="hidden group-open/checks:inline">Compact summary</span>
      <span className="sr-only"> for {vendor.name}</span>
    </summary>
    <dl className="grid gap-1 text-small">
      {rows.map(({ label, status, filled }) => <div key={label} className="flex items-baseline justify-between gap-2 border-t border-hairline pt-1">
        <dt>{label}</dt><dd className="flex items-center gap-2 text-right">
          <svg viewBox="0 0 16 8" className="h-2 w-4 shrink-0 text-accent" aria-hidden="true" focusable="false">
            <rect x="1" y="1" width="14" height="6" rx="2" stroke="currentColor" fill="none" />
            {filled > 0 && <rect x="1" y="1" width={filled} height="6" rx="2" fill="currentColor" />}
          </svg>{status}
        </dd>
      </div>)}
    </dl>
    {lab && <p className="mt-2 text-small text-ink-muted">Verify the report number with the named laboratory for your lot.</p>}
    {children}
  </details>
}
