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
export type Saved = Item & { saved: string; imported?: boolean; collection?: string; note?: string; tags?: string[] }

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

// Restore scientific metadata only from the current catalog. The ordered
// accessions, site destination and paper links must all describe one item.
function restore(item: Saved): Saved {
  if (item.kind !== 'Structure' && item.kind !== 'Comparison') return item
  const ids = item.links.flatMap(link => {
    const model = entries.find(e => link.url === 'https://www.rcsb.org/structure/' + e.pdb)
    return model ? [model.pdb] : []
  })
  if (ids.length !== (item.kind === 'Structure' ? 1 : 2) || new Set(ids).size !== ids.length) {
    throw new Error('Invalid atlas accessions')
  }
  const canonical = atlasItem(ids)
  if (identity(item) !== identity(canonical)) throw new Error('Inconsistent atlas references')
  return { ...item, ...canonical }
}

export const importNotice = 'Imported text. Check the linked sources before citing.'

export function decode(raw: string | null): Saved[] {
  const items = JSON.parse(raw ?? '[]')
  if (!Array.isArray(items) || !items.every(s => s && kinds.includes(s.kind) &&
    (s.imported === undefined || typeof s.imported === 'boolean') &&
    typeof s.saved === 'string' && Number.isFinite(Date.parse(s.saved)) &&
    typeof s.title === 'string' && typeof s.text === 'string' &&
    (s.collection === undefined || (typeof s.collection === 'string' && s.collection.length <= 80)) &&
    (s.note === undefined || (typeof s.note === 'string' && s.note.length <= 4000)) &&
    (s.tags === undefined || (Array.isArray(s.tags) && s.tags.every((tag: unknown) => typeof tag === 'string') &&
      s.tags.join(',').length <= 500)) &&
    Array.isArray(s.links) && s.links.length && s.links.every(validLink))) throw new Error('Invalid workspace')
  return items.map(restore)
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
    r.kind + ' · ' + r.title, 'Saved ' + r.saved,
    ...(r.imported ? [importNotice] : []),
    ...(r.collection ? ['Collection · ' + r.collection] : []),
    ...(r.tags?.length ? ['Tags · ' + r.tags.join(', ')] : []),
    '', r.text, '', ...(r.note ? ['Personal note', r.note, ''] : []),
    ...r.links.map(l => l.title + ' — ' + l.url),
  ].join('\n')).join('\n\n────────────\n\n')
}

export function parseTags(input: string) {
  return [...new Set(input.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean))]
}

// Version 1 exports store absolute URLs, while local record identity uses
// relative paths on this site. Normalize before validation and deduplication.
export function importRecords(raw: string): Saved[] {
  const data = JSON.parse(raw)
  if (data?.version !== 1 || !Array.isArray(data.records)) throw new Error('Unknown backup')
  const records = data.records.map((r: Saved) => ({
    kind: r.kind, saved: r.saved, title: r.title, text: r.text,
    collection: r.collection, note: r.note, tags: r.tags,
    links: r.links.map(({ title, url }) => {
      if (typeof url !== 'string' || /[\s\\]/.test(url)) throw new Error('Invalid URL')
      const path = url.replace(/^https:\/\/americanpeptide\.com\//, '/')
      if (path.startsWith('/')) {
        const parsed = new URL(path, 'https://americanpeptide.com')
        if (parsed.pathname !== path.split(/[?#]/)[0] ||
          !/^\/(?:catalog\/[\w-]+|research\/citations|research-atlas\/structures(?:\/timeline)?|research-areas\/[\w-]+|compare\/[\w-]+|synthesis)$/.test(parsed.pathname)) {
          throw new Error('Invalid destination')
        }
      }
      return { title, url: path }
    }),
  }))
  return decode(JSON.stringify(records)).map(item => {
    if (item.kind !== 'Finding' && item.kind !== 'Citation') return item
    // Free text cannot be reconstructed from a URL. Do not render a
    // backup's arbitrary link label as if it verified an identifier.
    return { ...item, imported: true, links: item.links.map(({ url }) => ({ title: url, url })) }
  })
}

function annotations(item: Saved) {
  return [item.collection ?? '', item.tags ?? [], item.note ?? '']
}

// The first occurrence in the backup wins, just as it does when adding a
// new record. Never use text, titles or labels from a duplicate to update it.
export function reviewBackup(current: Saved[], incoming: Saved[]) {
  const local = new Map(current.map(item => [identity(item), item]))
  const seen = new Set<string>()
  const additions: Saved[] = []
  const conflicts: { local: Saved; backup: Saved }[] = []
  for (const backup of incoming) {
    const key = identity(backup)
    if (seen.has(key)) continue
    seen.add(key)
    const item = local.get(key)
    if (!item) additions.push(backup)
    else if (JSON.stringify(annotations(item)) !== JSON.stringify(annotations(backup))) {
      conflicts.push({ local: item, backup })
    }
  }
  return { additions, conflicts }
}

export function mergeRecords(current: Saved[], incoming: Saved[], replace: Set<string> = new Set()) {
  const { additions, conflicts } = reviewBackup(current, incoming)
  const changes = new Map(conflicts.map(({ local, backup }) => [identity(local), backup]))
  return [...additions, ...current.map(item => {
    const key = identity(item)
    const backup = changes.get(key)
    if (!backup || !replace.has(key)) return item
    const { collection, tags, note } = backup
    return { ...item, collection, tags, note }
  })]
}
