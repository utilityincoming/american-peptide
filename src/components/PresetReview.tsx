import { reconPresetClaims, reconPresetFor } from '@/lib/evidence/recon-preset-claims'

export default function PresetReview({ slug }: { slug: string }) {
  const preset = reconPresetFor(slug)
  if (!preset) return null
  const examples = reconPresetClaims(preset).filter(claim => claim.estimate_kind === 'commercial')
  const overdue = examples.find(claim => claim.freshness === 'stale')
  if (!overdue) return null
  return (
    <p className="mt-2 w-full text-xs text-ink-muted">
      Example inputs · Review overdue · Last reviewed <time dateTime={overdue.provenance.retrieved_at}>{overdue.provenance.retrieved_at}</time>.
      {' '}These examples do not establish typical supply. Check vial strength and volume against your laboratory records.
    </p>
  )
}
