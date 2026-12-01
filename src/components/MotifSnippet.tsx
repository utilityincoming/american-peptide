import type { MotifHit } from '@/lib/catalog-search'

export default function MotifSnippet({ hit }: { hit?: MotifHit }) {
  if (!hit) return null
  return <span className="block text-xs text-ink tabular-nums">
    Residues {hit.start}–{hit.end} · <mark className="rounded bg-panel px-1 font-mono text-accent">{[...hit.text].map((aa,i) =>
      i + hit.start === hit.mismatch ? <u key={i}>{aa}</u> : aa)}</mark>
    {hit.mismatch ? ' · mismatch at ' + hit.mismatch : ' · exact'}
  </span>
}
