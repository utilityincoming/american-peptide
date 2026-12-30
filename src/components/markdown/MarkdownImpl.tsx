'use client'

// The Markdown renderer (react-markdown + remark-gfm) and its styled element
// map. Loaded on demand through ./Markdown, never imported directly: answers
// only exist after a question, so the parser stays off the first load.
import { AgentCitation } from './AgentCitation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Components } from 'react-markdown'

export type MarkdownVariant = 'agent' | 'plain'

const agent: Components = {
  p: ({ children }) => <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  em: ({ children }) => <em className="italic text-ink/80">{children}</em>,
  ul: ({ children }) => (
    <ul className="mb-3 ml-4 list-disc space-y-1 last:mb-0">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 ml-4 list-decimal space-y-1 last:mb-0">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  h1: ({ children }) => (
    <h1 className="mb-3 mt-4 text-lg font-bold text-ink first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => {
    const highlight = children === 'Conflicting findings' || children === 'Open questions'
    return (
      <h2 className={'mb-2 mt-4 text-base font-semibold first:mt-0 ' +
        (highlight ? 'border-t border-hairline pt-3 text-accent' : 'text-ink')}>{children}</h2>
    )
  },
  h3: ({ children }) => (
    <h3 className="mb-2 mt-3 text-sm font-semibold text-ink/90 first:mt-0">{children}</h3>
  ),
  pre: ({ children }) => (
    <pre tabIndex={0} className="mb-3 overflow-x-auto rounded-lg border border-hairline bg-surface p-4 last:mb-0">
      {children}
    </pre>
  ),
  code: ({ className, children }) => {
    const isBlock = Boolean(className)
    if (isBlock) {
      return (
        <code className="font-mono text-xs text-accent leading-relaxed">
          {children}
        </code>
      )
    }
    return (
      <code className="rounded bg-fill-strong px-1.5 py-0.5 font-mono text-xs text-accent">
        {children}
      </code>
    )
  },
  blockquote: ({ children }) => (
    <blockquote className="mb-3 border-l-2 border-accent/30 pl-4 text-ink-subtle last:mb-0">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div className="mb-3 overflow-x-auto rounded-lg border border-hairline last:mb-0">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-hairline bg-fill-strong px-4 py-2.5 text-left font-semibold text-ink/80">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-hairline px-4 py-2.5 text-ink-subtle last:border-b-0">
      {children}
    </td>
  ),
  a: AgentCitation,
  hr: () => <hr className="my-4 border-hairline" />,
}

const PLUGINS = [remarkGfm]

export default function MarkdownImpl({ text, variant }: { text: string; variant: MarkdownVariant }) {
  return (
    <ReactMarkdown remarkPlugins={PLUGINS} components={variant === 'agent' ? agent : undefined}>
      {text}
    </ReactMarkdown>
  )
}
