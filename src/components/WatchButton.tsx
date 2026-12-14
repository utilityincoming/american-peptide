'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Star, Check } from 'lucide-react'
import { isWatched, toggleWatch } from '@/lib/workspace'
import { useHydrated } from '@/lib/use-hydrated'

// Adds/removes a peptide from the personal workspace watchlist (localStorage).
// Rendered as a client island on the (server-rendered) catalog detail page.
export default function WatchButton({ slug, compactName }: { slug: string; compactName?: string }) {
  const ready = useHydrated()
  // A click's result, remembered per slug; otherwise read storage (client only).
  const [toggled, setToggled] = useState<{ slug: string; watched: boolean } | null>(null)
  const watched =
    toggled?.slug === slug ? toggled.watched : ready ? isWatched(slug) : false

  if (compactName) {
    return (
      <button
        type="button"
        disabled={!ready}
        aria-label={watched ? `Saved ${compactName} in workspace` : `Save ${compactName} to workspace`}
        aria-pressed={watched}
        className="relative z-20 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium text-accent hover:underline"
        onClick={() => setToggled({ slug, watched: toggleWatch(slug) })}
      >
        <Star aria-hidden="true" className="size-4" fill={watched ? 'currentColor' : 'none'} />
        {watched ? 'Saved' : 'Save'}
      </button>
    )
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <button
        onClick={() => setToggled({ slug, watched: toggleWatch(slug) })}
        aria-pressed={watched}
        className={
          'inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-small font-medium transition-colors ' +
          (watched
            ? 'border-accent/40 bg-accent/[0.10] text-accent'
            : 'border-hairline-strong text-ink-muted hover:border-ink/25 hover:text-ink')
        }
        // Saved state lives in localStorage, so the button waits for hydration.
        disabled={!ready}
      >
        {watched ? <Check className="h-4 w-4" /> : <Star className="h-4 w-4" />}
        {watched ? 'In Saved Workspace' : 'Add to Saved Workspace'}
      </button>
      {watched && ready && (
        <Link href="/workspace" className="text-small text-ink-faint underline-offset-2 hover:text-accent hover:underline">
          View Saved Workspace →
        </Link>
      )}
    </div>
  )
}
