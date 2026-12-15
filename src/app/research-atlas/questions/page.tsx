import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import AtlasHeader from '../AtlasHeader'
import Questions from './Questions'
import { topics } from './topics'

const title = 'Research questions'
const description = 'Compare how peptide studies measure tumor progression, hormone suppression and blood pressure. Explore mechanisms, molecular structures and study limitations.'
const path = '/research-atlas/questions'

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
    <div className="mx-auto max-w-6xl px-4 py-3 sm:px-8 sm:py-9">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <AtlasHeader title={title} count={topics.flatMap(topic => topic.pair).length}>
        <p>Choose a topic to see what two papers measured and where their conclusions stop.</p>
      </AtlasHeader>
      <Questions topics={topics} />
    </div>
  )
}
