import { RECON_PRESETS, RECON_PRESETS_CURATED_AT, type ReconPreset } from '@/lib/reconstitution-presets'
import { freshnessFor, SCHEMA_VERSION, SCOPE_NOTES, type Claim, type Provenance } from './types'

// Reconstitution-preset claims. Kept apart from ./from-catalog so client tools
// (the beta calculator) can badge a preset without pulling in the catalog.

/** Provenance shared by every preset-derived figure: dated to the presets'
 *  last curation pass so the badge shows when the convention was last reviewed. */
export function provenanceFromReconPresets(): Provenance {
  return {
    source_type: 'aggregate',
    source_name: 'AmericanPeptide reconstitution presets',
    source_url: '/tools/reconstitution-calculator',
    retrieved_at: RECON_PRESETS_CURATED_AT,
    method: 'historical calculator conventions',
    schema_version: SCHEMA_VERSION,
  }
}

/** The preset for a catalog slug, if the compound is dosed by mass. */
export function reconPresetFor(slug: string): ReconPreset | undefined {
  return RECON_PRESETS.find((p) => p.slug === slug)
}

/**
 * Preserve the original commercial claims and review window for the audit.
 * The source contains no per-product evidence of typical supply or volume.
 * Only the reference amount remains a published community convention.
 */
export function reconPresetClaims(preset: ReconPreset, now = Date.now()): Claim<number>[] {
  const provenance = provenanceFromReconPresets()
  const claims: Claim<number>[] = [
    {
      field: 'reference_amount',
      value: preset.doseMcg,
      unit: 'mcg',
      tier: 'community',
      freshness: 'current',
      estimate_kind: 'dose_convention',
      scope_note: SCOPE_NOTES.dose_convention,
      provenance,
    },
    {
      field: 'common_vial_strength',
      value: preset.vialMg,
      unit: 'mg',
      tier: 'community',
      freshness: 'current',
      estimate_kind: 'commercial',
      scope_note: SCOPE_NOTES.community,
      provenance,
    },
    {
      field: 'typical_reconstitution_volume',
      value: preset.waterMl,
      unit: 'mL',
      tier: 'community',
      freshness: 'current',
      estimate_kind: 'commercial',
      scope_note: SCOPE_NOTES.community,
      provenance,
    },
  ]
  return claims.map(claim => ({ ...claim, freshness: freshnessFor(claim, now) }))
}

// Publication is an explicit allowlist. Rechecking an example or changing
// its freshness cannot turn a calculator input into evidence of supply.
export function publishedPresetClaims(preset: ReconPreset) {
  return reconPresetClaims(preset).filter(claim => claim.field === 'reference_amount' && claim.estimate_kind === 'dose_convention')
}
