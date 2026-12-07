import type { Metadata } from 'next'
import { Suspense } from 'react'
import ResearchWorkspace from '@/components/research-workspace/ResearchWorkspace'
import { RESEARCH_WORKSPACE } from '@/lib/page-meta'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'
import { RESEARCH_AREAS } from '@/lib/research-areas'
import { toPulseArea } from '@/lib/research-workspace/pulse'

// Slim area matchers for the trial pulse; the full area pages stay server-side.
const PULSE_AREAS = RESEARCH_AREAS.map(toPulseArea)

export const metadata: Metadata = {
  title: RESEARCH_WORKSPACE.label,
  description: RESEARCH_WORKSPACE.description,
  alternates: { canonical: RESEARCH_WORKSPACE.href },
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: RESEARCH_WORKSPACE.label,
    description: RESEARCH_WORKSPACE.description,
    url: RESEARCH_WORKSPACE.href,
    type: 'website',
  },
}

export default function ResearchWorkspacePage() {
  return (
    // The workspace reads the URL (useSearchParams), so it renders in the
    // browser; the fallback carries the same heading so the server HTML has one.
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface text-ink">
          <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">
            <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{RESEARCH_WORKSPACE.label}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink/60">{RESEARCH_WORKSPACE.description}</p>
            <p className="mt-8 text-sm text-ink-subtle">Loading the research workspace…</p>
          </div>
        </div>
      }
    >
      <ResearchWorkspace areas={PULSE_AREAS} />
    </Suspense>
  )
}
