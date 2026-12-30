import Save from '../research-atlas/workspace/Save'
import { citation } from '../research-atlas/workspace/collection'
import Link from 'next/link'
import { citedComparisons } from '../research-atlas/structures/handoffs'
import { ArrowUpRight, BookOpen, ChevronDown } from 'lucide-react'
import type { AgentSource } from '@/lib/agent-source-records'
import { recordUrl } from '@/lib/record-links'

const badge = {
  'In vitro': 'bg-[#ede8ff] text-[#533285]',
  Animal: 'bg-[#ffebd5] text-[#7c3b13]',
  Human: 'bg-[#d8f7ec] text-[#0a5948]',
}

function Passage({ source }: { source: AgentSource }) {
  const atlas = citedComparisons(source)
  const paper = source.pmid && recordUrl('pmid', source.pmid)
  return (
    <div className="px-4 pb-1">
      {source.passage ? (
        <blockquote cite={source.url} className="border-l-2 border-accent/60 pl-3 text-[15px] leading-relaxed whitespace-pre-line text-ink">
          {source.passage}
        </blockquote>
      ) : (
        <p className="text-sm text-ink-muted">No passage was available from this record.</p>
      )}
      {source.note && <p className="mt-2 text-xs leading-relaxed text-ink-muted">{source.note}</p>}
      <div className="flex flex-wrap gap-x-4 text-sm font-medium text-accent">
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 hover:underline">
          {source.label}<ArrowUpRight className="size-4 shrink-0" aria-hidden />
        </a>
        {paper && (paper !== source.url || !source.label.includes('PMID')) && <a href={paper} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 hover:underline">
          PMID {source.pmid}<ArrowUpRight className="size-4" aria-hidden />
        </a>}
        <Save item={citation(source)} label="Save citation" />
        {atlas.map(pair => (
          <Link key={pair.href} href={pair.href} prefetch={false} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {pair.ids.length > 1 ? 'Compare ' + pair.ids.join(' and ')
              : 'View ' + pair.ids[0] + ' with ' + (pair.related ? 'related ' : '') + pair.other.pdb} in 3D ↗
          </Link>
        ))}
      </div>
    </div>
  )
}

export default function SourcePassages({ sources, turn }: { sources: AgentSource[]; turn: number }) {
  return (
    <aside id={'answer-sources-' + turn} tabIndex={-1} aria-label={'Sources for answer ' + turn} className="min-w-0 scroll-mt-3 self-start rounded-2xl border border-hairline bg-wash wrap-anywhere">
      <h2 className="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-ink">
        <BookOpen className="size-4 text-accent" aria-hidden />
        {sources.length === 1 ? 'Source passage' : 'Source passages'}
        {sources.length > 1 && <span className="ml-auto text-xs font-medium text-ink-muted">{sources.length}</span>}
      </h2>
      {sources.map((source, i) => (
        <details key={source.url} open={i === 0} className="group border-t border-hairline">
          <summary className="flex min-h-11 cursor-pointer list-none items-start gap-2 px-4 py-3 text-sm text-ink [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              {source.models.length > 0 && <span className="mb-2 flex flex-wrap gap-1.5">
                {source.models.map(model => (
                  <span key={model} className={'rounded-md px-2 py-1 text-xs font-semibold ' + badge[model]}>{model}</span>
                ))}
              </span>}
              <span className="font-medium leading-snug">{source.title}</span>
            </span>
            <ChevronDown aria-hidden className="mt-1 size-4 shrink-0 text-ink-muted group-open:rotate-180" />
          </summary>
          <Passage source={source} />
        </details>
      ))}
    </aside>
  )
}
