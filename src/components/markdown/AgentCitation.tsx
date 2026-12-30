'use client'

import { createContext, useContext, useId, useState, type ReactNode } from 'react'
import type { AgentSource } from '@/lib/agent-source-records'
import { recordUrl } from '@/lib/record-links'

// One provider per assistant message. The stream supplies sources only after
// sanitization, so links remain ordinary links until that answer is complete.
export const AnswerSources = createContext<AgentSource[] | undefined>(undefined)

export function citationSource(href: string | undefined, sources?: AgentSource[]) {
  if (!href || !href.startsWith('https://')) return
  const url = href.replace(/\/$/, '')
  return sources?.find(source => {
    if (!source.passage) return false
    const paper = recordUrl('pmid', source.pmid)
    return source.url.replace(/\/$/, '') === url || paper?.replace(/\/$/, '') === url
  })
}

export function AgentCitation({ href, children }: { href?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const source = citationSource(href, useContext(AnswerSources))
  return (
    <>
      <a href={href} target="_blank" rel="noopener noreferrer"
        className="text-accent underline underline-offset-2 hover:decoration-2">{children}</a>
      {source && (
        <>
          {' '}
          <button type="button" aria-controls={id} aria-expanded={open}
            aria-label={(open ? 'Hide passage for ' : 'Show passage for ') + source.title}
            onClick={() => setOpen(value => !value)}
            className="inline-flex min-h-7 items-center gap-1 rounded-md bg-accent/10 px-2 text-xs font-medium text-accent hover:underline">
            {open ? 'Hide passage' : 'Passage'} <span aria-hidden>{open ? '−' : '+'}</span>
          </button>
          <span id={id} hidden={!open} className="my-2 [&:not([hidden])]:block rounded-lg border border-hairline bg-wash p-3 text-left text-sm font-normal text-ink normal-case">
            <span className="block text-xs font-semibold text-ink-muted">
              {[source.label, ...source.models].join(' · ')}
            </span>
            <span className="mt-1 block font-medium">{source.title}</span>
            <span className="my-2 block border-l-2 border-accent/60 pl-3 whitespace-pre-line">{source.passage}</span>
            {source.note && <span className="block text-xs leading-relaxed text-ink-muted">{source.note}</span>}
          </span>
        </>
      )}
    </>
  )
}
