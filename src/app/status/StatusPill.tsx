import type { StatusTone } from '@/lib/peptide-status'
import { TONE_LABEL } from '@/lib/peptide-status'

const TONE_CLASS: Record<StatusTone, string> = {
  permitted: 'ps-pill-permitted',
  conditional: 'ps-pill-conditional',
  restricted: 'ps-pill-restricted',
  unverified: 'ps-pill-unverified',
}

export default function StatusPill({
  tone,
  label,
}: {
  tone: StatusTone
  label?: string
}) {
  return <span className={`ps-pill ${TONE_CLASS[tone]}`}>{label ?? TONE_LABEL[tone]}</span>
}
