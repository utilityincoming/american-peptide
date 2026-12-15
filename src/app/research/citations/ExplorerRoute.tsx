'use client'

import { useRouter } from 'next/navigation'
import CitationExplorer from './CitationExplorer'
import type { Collection } from './collection'

export default function ExplorerRoute({ record, options }: {
  record: Collection
  options: { slug: string; name: string }[]
}) {
  const router = useRouter()
  return <CitationExplorer key={record.slug} record={record} options={options}
    onSelect={slug => router.push('/research/citations?compound=' + slug)} />
}
