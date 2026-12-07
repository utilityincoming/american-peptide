'use client'

// Lazy Markdown: renders the raw text, line breaks kept, until the renderer
// chunk arrives, then the formatted version. Call preloadMarkdown() on intent
// (composer focus, a prompt click) so the chunk is usually in before the first
// answer is.
import { lazy, Suspense } from 'react'
import type { MarkdownVariant } from './MarkdownImpl'

const load = () => import('./MarkdownImpl')
const MarkdownImpl = lazy(load)

let preload: Promise<unknown> | null = null
export function preloadMarkdown(): void {
  preload ??= load().catch(() => {
    preload = null
  })
}

export default function Markdown({ text, variant = 'plain' }: { text: string; variant?: MarkdownVariant }) {
  return (
    <Suspense fallback={<p className="whitespace-pre-wrap leading-relaxed">{text}</p>}>
      <MarkdownImpl text={text} variant={variant} />
    </Suspense>
  )
}
