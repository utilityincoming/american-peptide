import { sanitizeSequence } from '@/lib/peptide-properties'
import { PEPTIDES } from '@/lib/peptides'
import DesignLab, { type DesignLabPreset } from './DesignLab'

// Built here so the client bundle gets ~100 name/sequence pairs instead of the
// whole catalog module.
const PRESETS: DesignLabPreset[] = PEPTIDES.filter((p) => p.sequence)
  .map((p) => ({ name: p.name, slug: p.slug, seq: sanitizeSequence(p.sequence ?? '') }))
  .filter((p) => p.seq.length >= 2)
  .sort((a, b) => a.name.localeCompare(b.name))

export default function DesignLabPage() {
  return <DesignLab presets={PRESETS} />
}
