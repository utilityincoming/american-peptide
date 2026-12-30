import type { Metadata } from 'next'
import AtlasTrail from '../AtlasTrail'
import Link from 'next/link'
import { breadcrumbJsonLd } from '@/lib/schema'
import Sources from './Sources'
import Timeline from './Timeline'
import { trials } from './trials'

const title = 'Research timeline'
const description = 'Explore selected incretin trials from study start through primary completion and publication. Check the registry, paper and limitations for each study.'
const path = '/research-atlas/timeline'

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, type: 'website' },
}

export default function Page() {
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Research atlas', path: '/research-atlas' },
    { name: title, path },
  ])
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8 sm:py-9">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <AtlasTrail items={[{ name: 'Research timeline' }]} />
      <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-2 text-ink-muted">Follow {trials.length} selected incretin trials from first enrollment to the published paper.</p>
      <Link href="/research-atlas/network" prefetch={false} className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
        Explore bone health and neuroendocrine trials →
      </Link>
      <Link href="/research-atlas/structures/timeline" prefetch={false} className="flex min-h-11 w-fit items-center text-sm text-accent hover:underline">
        Explore the structural evidence timeline →
      </Link>
      <Timeline />
      <p className="mt-6 border-t border-hairline pt-4 text-sm leading-relaxed text-ink-muted">
        Bars show actual start and primary completion dates from ClinicalTrials.gov. Diamonds mark the year in the paper’s citation, centered within that year. Citation dates follow PubMed and may differ from first online publication. Secondary analyses link to the same trial and do not increase the trial count. Bar length does not measure effectiveness.
      </p>
      <details className="mt-2 text-sm">
        <summary className="w-fit cursor-pointer py-3 text-accent">All trial dates and sources</summary>
        <ul className="divide-y divide-hairline">
          {trials.map(trial => (
            <li key={trial.nct} className="py-3">
              <strong>{trial.name}</strong> · {trial.start} to {trial.primary} · {trial.journal}, {trial.citation}
              <p className="mt-1 text-ink-muted">Primary outcomes · {trial.endpoint}</p>
              <Sources trial={trial} />
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
