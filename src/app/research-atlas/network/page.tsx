import type { Metadata } from 'next'
import Link from 'next/link'
import { breadcrumbJsonLd } from '@/lib/schema'
import { networkPath as path, networkStudies } from '@/lib/network-studies'
import Network from './Network'

const title = 'Research network'
const description = 'Explore human trials in bone health and neuroendocrine tumors. Trace each study to its primary outcome, publication, registry entry and molecular map.'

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
      <nav aria-label="Atlas views" className="flex flex-wrap justify-between text-sm text-accent">
        <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas">← Research atlas</Link>
        <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/timeline">Incretin timeline →</Link>
      </nav>
      <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-2 text-ink-muted">Select a trial to see who participated, what researchers measured and which treatments they compared.</p>
      <Network />
      <p className="mt-6 border-t border-hairline pt-4 text-sm leading-relaxed text-ink-muted">
        Selected trials only. Bars show registry dates and diamonds mark the middle of the citation year. A shared endpoint does not establish a direct comparison.
      </p>
      <details className="mt-2 text-sm">
        <summary className="w-fit cursor-pointer py-3 text-accent">All trial dates and sources</summary>
        <ul className="divide-y divide-hairline">
          {networkStudies.map(t => (
            <li key={t.nct} className="py-3">
              <strong>{t.name}</strong> · {t.start} to {t.primary} · {t.journal}, {t.year}
              <p className="mt-1 text-ink-muted">{t.arms} · {t.endpoint}</p>
              <div className="flex flex-wrap gap-x-5 text-accent">
                <a className="inline-flex min-h-11 items-center hover:underline" href={'https://clinicaltrials.gov/study/' + t.nct}>{t.nct} →</a>
                <a className="inline-flex min-h-11 items-center hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + t.pmid + '/'}>PMID {t.pmid} →</a>
              </div>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
