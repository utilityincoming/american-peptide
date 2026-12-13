import { reconPresetClaims, reconPresetFor } from '@/lib/evidence/recon-preset-claims'

export default function PresetReview({ slug }: { slug: string }) {
  const preset = reconPresetFor(slug)
  if (!preset) return null
  const [, vial, volume] = reconPresetClaims(preset)
  if (vial.freshness !== 'stale' && volume.freshness !== 'stale') return null
  return (
    <p className="mt-2 w-full text-xs text-ink-muted">
      Example inputs · Review overdue · Last reviewed {vial.provenance.retrieved_at}. Verify the vial strength and volume against your records.
    </p>
  )
}
