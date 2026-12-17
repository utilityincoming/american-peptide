import type { Metadata } from 'next'
import Link from 'next/link'
import { breadcrumbJsonLd } from '@/lib/schema'
import { networkId, networkPath as path, networkStudies } from '@/lib/network-studies'
import AtlasTrail from '../AtlasTrail'
import Network from './Network'

const title = 'Research network'
const description = 'Explore human trials and systematic reviews in bone health, neuroendocrine tumors, vasodilatory shock, hepatorenal syndrome and prostate cancer. Trace each study to its primary outcome, publication, registry entry and molecular map.'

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
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <AtlasTrail items={[{ name: title }]} />
        <Link className="inline-flex min-h-11 items-center text-sm text-accent hover:underline" href="/research-atlas/timeline">Incretin timeline →</Link>
      </div>
      <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-2 text-ink-muted">Select a record to see who participated, what researchers measured and which treatments they compared. Reviews summarize existing trials.</p>
      <Network />
      <p className="mt-6 border-t border-hairline pt-4 text-sm leading-relaxed text-ink-muted">
        Selected records only. Bars show registry dates and diamonds mark the middle of the citation year. Open diamonds mark reviews and trials published before registration. A shared endpoint does not establish a direct comparison. Research use only; not medical advice.
      </p>
      <details className="mt-2 text-sm">
        <summary className="w-fit cursor-pointer py-3 text-accent">All record dates and sources</summary>
        <ul className="divide-y divide-hairline">
          {networkStudies.map(t => (
            <li key={networkId(t)} className="py-3">
              <strong>{t.name}</strong> · {t.start ? t.start + ' to ' + t.primary : t.kind === 'review' ? 'Review' : 'Not registered'} · {t.journal}, {t.year} · verified {t.verified}
              <p className="mt-1 text-ink-muted">{t.arms} · {t.endpoint}</p>
              <div className="flex flex-wrap gap-x-5 text-accent">
                {t.nct && <a className="inline-flex min-h-11 items-center hover:underline" href={'https://clinicaltrials.gov/study/' + t.nct}>{t.nct} →</a>}
                <a className="inline-flex min-h-11 items-center hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + t.pmid + '/'}>PMID {t.pmid} →</a>
              </div>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
