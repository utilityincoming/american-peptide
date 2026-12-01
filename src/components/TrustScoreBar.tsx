import { trustSignals, type Vendor } from '@/lib/vendors'

export default function TrustScoreBar({ vendor, score }: { vendor: Vendor; score: number }) {
  const signals = trustSignals(vendor)
  return (
    <figure className="bench-well mb-3 p-2.5">
      <figcaption className="mb-2 flex justify-between gap-2 text-xs">
        <span className="font-medium">Transparency criteria</span>
        <span className="font-scientific">{score}/100</span>
      </figcaption>
      <div className="flex gap-1" aria-hidden="true">
        {signals.map(({ key, pts, earned, color }) => (
          <span key={key} className="h-2 rounded-sm border border-hairline-strong"
            style={{ flex: pts, backgroundColor: earned ? color : 'transparent' }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-[10px] text-ink-muted">
        {signals.map(({ key, label, earned, pts }) => (
          <li key={key} title={`${label}: ${earned ? pts : 0}/${pts} points`}>
            <span aria-hidden="true" className={earned ? 'text-accent' : ''}>{earned ? '✓' : '–'}</span>{' '}
            <span className="sr-only">{earned ? 'Documented: ' : 'Missing: '}</span>{label}
          </li>
        ))}
      </ul>
    </figure>
  )
}
