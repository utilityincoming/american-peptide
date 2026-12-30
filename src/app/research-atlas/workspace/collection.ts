import type { AgentSource } from '@/lib/agent-source-records'
import { entries, names, pairHref, timelinePath } from '../structures/models'

export const workspace = '/research-atlas/workspace'
export const kinds = ['Structure', 'Comparison', 'Citation', 'Finding'] as const
type Reference = { title: string; url: string }
export type Item = {
  kind: typeof kinds[number]
  title: string
  text: string
  links: Reference[]
}
export type Saved = Item & { saved: string }

export function atlasItem(ids: string[]): Item {
  const models = ids.map(id => entries.find(e => e.pdb === id)!)
  const comparison = ids.length === 2
  const primary = comparison ? { title: 'Compare in 3D', url: pairHref(ids) }
    : { title: 'Evidence timeline', url: timelinePath + '?pdb=' + ids[0] + '#structure-details' }
  const links = [primary]
  for (const m of models) {
    links.push({ title: 'PDB ' + m.pdb, url: 'https://www.rcsb.org/structure/' + m.pdb })
    const url = 'https://pubmed.ncbi.nlm.nih.gov/' + m.pmid + '/'
    if (!links.some(link => link.url === url)) links.push({ title: 'PMID ' + m.pmid, url })
  }
  return {
    kind: comparison ? 'Comparison' : 'Structure',
    title: models.map(m => names[m.slug] + ' · ' + m.receptor + ' (' + m.pdb + ')').join(' vs '),
    text: models.map(m => m.pdb + ' · ' + m.method + ' · ' + m.resolution + ' Å · Released ' + m.released).join('\n'),
    links,
  }
}

function references(sources: AgentSource[]) {
  const links = new Map<string, string>()
  for (const s of sources) {
    links.set(s.url, s.title + ' · ' + s.label)
    if (s.pmid && /^[1-9]\d{0,8}$/.test(s.pmid)) {
      const url = 'https://pubmed.ncbi.nlm.nih.gov/' + s.pmid + '/'
      if (!links.has(url)) links.set(url, 'PMID ' + s.pmid)
    }
  }
  return Array.from(links, ([url, title]) => ({ title, url }))
}

export function citation(source: AgentSource): Item {
  return { kind: 'Citation', title: source.title, text: [source.passage, source.note].filter(Boolean).join('\n'), links: references([source]) }
}

export function finding(answer: string, sources: AgentSource[]): Item {
  return { kind: 'Finding', title: 'Peptide Agent answer', text: answer, links: references(sources) }
}

// Treat persisted data as untrusted. Never turn Markdown from an answer
// into HTML or a navigation target.
function validLink(link: Reference) {
  if (!link || typeof link.title !== 'string' || typeof link.url !== 'string') return false
  return /^(?:\/(?:catalog|research|research-atlas|research-areas|compare|synthesis)(?:[/?#]|$)|https:\/\/(?:pubmed\.ncbi\.nlm\.nih\.gov|clinicaltrials\.gov|pubchem\.ncbi\.nlm\.nih\.gov|www\.uniprot\.org|www\.rcsb\.org)\/)/.test(link.url)
    && !/[\s\\]/.test(link.url)
}

export function decode(raw: string | null): Saved[] {
  const items = JSON.parse(raw ?? '[]')
  if (!Array.isArray(items) || !items.every(s => s && kinds.includes(s.kind) &&
    typeof s.saved === 'string' && Number.isFinite(Date.parse(s.saved)) &&
    typeof s.title === 'string' && typeof s.text === 'string' &&
    Array.isArray(s.links) && s.links.length && s.links.every(validLink))) throw new Error('Invalid workspace')
  return items
}

export function identity(item: Item) {
  return JSON.stringify([item.kind, item.kind === 'Finding' ? item.text : '', item.links.map(l => l.url)])
}

export function add(items: Saved[], item: Item): Saved[] {
  if (items.some(existing => identity(existing) === identity(item))) return items
  return [{ ...item, saved: new Date().toISOString() }, ...items]
}

export function exportCollection(items: Saved[], format: 'txt' | 'json') {
  const records = items.map(item => ({
    ...item, links: item.links.map(l => ({ ...l, url: new URL(l.url, 'https://americanpeptide.com').href })),
  }))
  if (format === 'json') return JSON.stringify({ version: 1, records }, null, 2)
  return 'American Peptide · Research workspace\n\n' + records.map(r => [
    r.kind + ' · ' + r.title, 'Saved ' + r.saved, '', r.text, '',
    ...r.links.map(l => l.title + ' — ' + l.url),
  ].join('\n')).join('\n\n────────────\n\n')
}
