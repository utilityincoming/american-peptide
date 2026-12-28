import { globSync, readFileSync } from 'node:fs'
import { COMPOUND_RECORDS } from './compound-records'
import index from '@/app/research/citations/index.json'
import featured from '@/app/research/citations/featured.json'
import snapshot from '../../data/literature-snapshot.json'
import { reviewedCorrections } from './correction-reviews'

// Private server-side inventory. No user questions or live search results.
export function citationInventory() {
  const sources = new Map<string, Set<string>>()
  const add = (id: string, origin: string) => {
    if (!/^[1-9]\d{0,8}$/.test(id)) throw Error('Invalid PMID in ' + origin)
    if (!sources.has(id)) sources.set(id, new Set())
    sources.get(id)!.add(origin)
  }
  for (const [slug, record] of COMPOUND_RECORDS) {
    for (const article of record.pmids.items) add(article.pmid, '/catalog/' + slug)
  }
  for (const id of Object.keys(index)) add(id, '/research/citations')
  for (const [slug, id] of Object.entries(featured)) add(id, '/catalog/' + slug)
  for (const [id, notice] of reviewedCorrections) {
    if (id) add(id, 'correction review')
    if (notice) add(notice, 'correction notice')
  }
  for (const compound of Object.values(snapshot.compounds)) {
    for (const paper of compound.articles) add(paper.pmid, 'literature/' + compound.slug)
  }

  // Also cover inline editorial references and the atlas' compact ID lists.
  let files = 0
  for (const path of globSync('src/{app,components,lib}/**/*.{ts,tsx}')) {
    const name = path.replaceAll('\\', '/')
    if (/\.(test|fixture|generated)\.|\/__/.test(name)) continue
    if (name === 'src/lib/agent-output.ts') continue // identifier syntax examples
    const source = readFileSync(name, 'utf8')
    if (name.endsWith('/peptides.ts')) files++
    for (const m of source.matchAll(/(?:\bPMID["']?[\s:=]*["']?|pubmed\.ncbi\.nlm\.nih\.gov\/)([1-9]\d{4,8})\b/gi)) add(m[1], name)
    if (/\/(map-studies|literature-review|AtlanticHero|MolecularPortrait|atlas-figures|HomeResearch|ResearchFindings|home-atlas|PathwayDiagram|glossary-usage|comparisons)\.tsx?$/.test(name)) {
      for (const m of source.matchAll(/['"]([1-9]\d{4,8})['"]/g)) add(m[1], name)
    }
  }
  if (!files) throw Error('Citation source files unavailable')
  return sources
}
