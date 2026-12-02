import type { MotifHit } from '@/lib/catalog-search'

export function describeMotif(hit: MotifHit) {
  const range = `Residues ${hit.start} to ${hit.end}.`
  if (hit.mismatch === null) return `${range} Exact match.`
  const i = hit.mismatch - hit.start
  return `${range} Mismatch at position ${hit.mismatch}: query ${hit.query[i]}, catalog ${hit.text[i]}.`
}

export default function MotifSnippet({ hit, descriptionId }: { hit?: MotifHit; descriptionId?: string }) {
  if (!hit) return null
  const index = hit.mismatch === null ? -1 : hit.mismatch - hit.start
  const description = descriptionId && <span id={descriptionId} hidden>{describeMotif(hit)}</span>
  if (index < 0) return <span className="block break-all text-xs text-ink tabular-nums">
    {description}
    Residues {hit.start}–{hit.end} · <mark className="bg-panel font-mono text-accent">{hit.text}</mark> · exact
  </span>

  // Keep the substitution visible even for motifs longer than a mobile card.
  const start = Math.max(0, Math.min(index - 4, hit.text.length - 9))
  const end = Math.min(hit.text.length, start + 9)
  return <span className="my-1 block text-xs text-ink tabular-nums">
    {description}
    <span className="block">Residues {hit.start}–{hit.end}</span>
    <span className="my-1 grid w-fit grid-cols-[auto_auto] items-baseline gap-x-2">
      {(['Query', 'Catalog'] as const).map(label => {
        const sequence = label === 'Query' ? hit.query : hit.text
        return <span className="contents" key={label}>
          <span className="text-ink-muted">{label}</span>
          <code className="whitespace-pre font-mono">{start > 0 && '…'}{sequence.slice(start,index)}<mark className="bg-panel font-bold text-accent underline">{sequence[index]}</mark>{sequence.slice(index+1,end)}{end < sequence.length && '…'}</code>
        </span>
      })}
    </span>
    <span>Mismatch at {hit.mismatch} · query {hit.query[index]}, catalog {hit.text[index]}</span>
  </span>
}
