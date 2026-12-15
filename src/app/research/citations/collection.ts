import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { getCompoundRecord } from '@/lib/compound-records'
import { mapBase } from '@/lib/map-comparison'
import { mapLayout } from '@/lib/map-layout'
import selected from './featured.json'
import snapshot from './index.json'

// Local NCBI PubMed ESummary snapshot. No use of title keywords to infer study design.
type IndexEntry = { held?: string[]; notices?: Record<string, string | null>; key: string; date: string; journal: string; types: string[]; title?: string }
const metadata: Record<string, IndexEntry> = snapshot
const slugs = Object.keys(selected)
export const options = slugs.map(slug => ({ slug, name: getCompoundRecord(slug)!.name }))
  .sort((a, b) => a.name.localeCompare(b.name))

export function collection(requested?: string) {
  const slug = requested && slugs.includes(requested) ? requested : 'semaglutide'
  const { name, pmids } = getCompoundRecord(slug)!
  const { pmid } = introductions.get(slug)!
  const featured = { ...readings.get(pmid)!, pmid, ...metadata[pmid], title: metadata[pmid].title! }
  const held = pmids.items.filter(a => metadata[a.pmid].held?.includes(slug))
  const papers = [featured, ...pmids.items.filter(a => a.pmid !== pmid && !held.includes(a)).map(a => ({
    ...metadata[a.pmid], title: a.title, pmid: a.pmid,
  }))]
  const layout = mapLayout(readFileSync(join(process.cwd(), 'public', mapBase(slug) + '-map.svg'), 'utf8'))
  return { name, slug, papers, featured, held: held.length, layout, retrieved: pmids.retrieved }
}

export type Collection = ReturnType<typeof collection>
