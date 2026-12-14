import type { Metadata } from 'next'
import Link from 'next/link'
import { mapEntries } from '@/lib/map-entries'
import { breadcrumbJsonLd } from '@/lib/schema'
import CollectionBrowser from './CollectionBrowser'

const path = '/research-atlas/collections'
const title = 'Atlas collections'
const description = 'Explore peptide families by signaling pathway, molecular mass and structural features. Compare molecular maps and follow each compound to its monograph.'

export const metadata: Metadata = {
  title, description, alternates: { canonical: path }, openGraph: { title, description, url: path },
}

export default function Page() {
  const breadcrumb = breadcrumbJsonLd([{ name: 'Research atlas', path: '/research-atlas' }, { name: title, path }])
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Link className="reference-label hover:underline" href="/research-atlas">← Research atlas</Link>
      <h1 className="reference-heading my-4">{title}</h1>
      <p className="max-w-2xl text-lg text-ink-muted">{description}</p>
      <CollectionBrowser names={Object.fromEntries(mapEntries().map(m => [m.slug, m.name]))} />
      <p className="mt-6 text-sm text-ink-muted">Research use only. Thumbnails show heavy atom connectivity at independent scales. Compounds may appear in multiple collections.</p>
    </div>
  )
}
