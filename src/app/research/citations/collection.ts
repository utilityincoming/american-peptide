import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { getCompoundRecord } from '@/lib/compound-records'
import { mapBase } from '@/lib/map-comparison'
import { mapLayout } from '@/lib/map-layout'
import snapshot from './index.json'

// Local NCBI PubMed ESummary snapshot. No use of title keywords to infer study design.
type IndexEntry = { key: string; date: string; journal: string; types: string[]; title?: string }
const metadata: Record<string, IndexEntry> = snapshot
const slugs = ['semaglutide', 'bpc-157', 'ghk-cu', 'tirzepatide', 'retatrutide', 'tb-500', 'mots-c', 'epitalon', 'semax', 'dsip', 'selank', 'ipamorelin', 'kpv', 'ss-31', 'glutathione', 'pt-141', 'cagrilintide', 'liraglutide', 'oxytocin', 'sermorelin', 'somatostatin', 'vesugen']
export const options = slugs.map(slug => ({ slug, name: getCompoundRecord(slug)!.name }))
  .sort((a, b) => a.name.localeCompare(b.name))

export function collection(requested?: string) {
  const slug = requested && slugs.includes(requested) ? requested : 'semaglutide'
  const { name, pmids } = getCompoundRecord(slug)!
  const { pmid } = introductions.get(slug)!
  const featured = { ...readings.get(pmid)!, pmid, ...metadata[pmid] }
  const papers = pmids.items.filter(a => a.pmid !== pmid).map(a => ({
    ...metadata[a.pmid], title: a.title, pmid: a.pmid,
  }))
  const layout = mapLayout(readFileSync(join(process.cwd(), 'public', mapBase(slug) + '-map.svg'), 'utf8'))
  return { name, slug, papers, featured, layout, retrieved: pmids.retrieved }
}

export type Collection = ReturnType<typeof collection>
