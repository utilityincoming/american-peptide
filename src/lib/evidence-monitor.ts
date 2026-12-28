import { SaxesParser } from 'saxes'
import { correctionReview } from './correction-reviews'

export type Paper = { id: string; flags: string[] }
type Finding = Paper & { priority: number; sources: string[]; previous: string[]; since: string }
export type Report = {
  checkedAt: string; lastComplete: string | null; total: number; checked: number
  failed: string[]; findings: Finding[]; invalidated: Record<string, number>
}

// Only the MedlineCitation's own PMID identifies the article. Related notices
// and bibliography PMIDs must never be mistaken for additional records.
export function parseBatch(xml: string, ids: string[]) {
  const parser = new SaxesParser()
  const stack: string[] = []
  const rows = new Map<string, Paper>()
  let id = '', text = '', relation = '', notice = ''
  let flags = new Set<string>()
  parser.on('opentag', tag => {
    stack.push(tag.name)
    text = ''
    if (stack.length === 1 && tag.name !== 'PubmedArticleSet') throw Error('Unexpected PubMed response')
    if (tag.name === 'MedlineCitation') {
      id = ''
      flags = new Set()
    }
    if (tag.name === 'CommentsCorrections') {
      relation = String(tag.attributes.RefType)
      notice = ''
    }
  })
  parser.on('text', value => { text += value })
  parser.on('closetag', tag => {
    stack.pop()
    const value = text.trim()
    if (tag.name === 'PMID' && stack.at(-1) === 'MedlineCitation') id = value
    if (tag.name === 'PMID' && stack.at(-1) === 'CommentsCorrections') notice = value
    if (tag.name === 'CommentsCorrections' && /^(ErratumIn|RetractionIn|ExpressionOfConcernIn|CorrectedandRepublishedIn|RetractedandRepublishedIn|UpdateIn)$/i.test(relation)) {
      flags.add(relation + ':' + notice)
    }
    if (tag.name === 'PublicationType' && /^(Retracted Publication|Retraction of Publication|Expression of Concern|Withdrawn Publication)$/i.test(value)) flags.add(value)
    if (tag.name === 'ArticleTitle' && /^\s*\[?(withdrawn|retracted)\b/i.test(value)) flags.add('Withdrawal or retraction in title')
    if (tag.name === 'MedlineCitation') {
      if (!ids.includes(id) || rows.has(id)) throw Error('Unexpected or repeated PMID')
      rows.set(id, { id, flags: [...flags].sort() })
    }
  })
  parser.write(xml).close()
  if (!rows.size) throw Error('Empty PubMed batch')
  return rows
}

export async function fetchBatch(ids: string[]) {
  const url = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi')
  url.search = new URLSearchParams({ db: 'pubmed', retmode: 'xml', tool: 'americanpeptide_monitor', id: ids.join(',') }).toString()
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw Error('PubMed HTTP ' + res.status)
  return parseBatch(await res.text(), ids)
}

export async function scan(inventory: Map<string, Set<string>>, prior: Report | null,
  batch = fetchBatch, now = Date.now()) {
  const ids = [...inventory.keys()].sort()
  if (!ids.length) throw Error('Empty citation inventory')
  const checkedAt = new Date(now).toISOString()
  const old = new Map(prior?.findings.map(row => [row.id, row]))
  const result: Report = { checkedAt, lastComplete: prior?.lastComplete ?? null, total: ids.length,
    checked: 0, failed: [], findings: [], invalidated: {} }
  for (const [id, time] of Object.entries(prior?.invalidated ?? {})) {
    if (now - time < 86400000) result.invalidated[id] = time
  }
  const deadline = Date.now() + 250000
  for (let i = 0; i < ids.length; i += 100) {
    const group = ids.slice(i, i + 100)
    let rows
    try {
      if (Date.now() >= deadline) throw Error('Scan deadline')
      if (i && batch === fetchBatch) await new Promise(resolve => setTimeout(resolve, 400))
      try {
        rows = await batch(group)
      } catch (error) {
        if (batch !== fetchBatch || Date.now() >= deadline) throw error
        await new Promise(resolve => setTimeout(resolve, 1500))
        rows = await batch(group)
      }
    } catch {
      result.failed.push(...group)
      for (const id of group) {
        const existing = old.get(id)
        if (existing) result.findings.push(existing)
      }
      continue
    }
    for (const id of group) {
      const existing = old.get(id)
      const previous = existing?.flags ?? []
      const flags = rows.get(id)?.flags ?? [...previous.filter(f => f !== 'Missing'), 'Missing']
      if (!rows.has(id)) result.failed.push(id)
      else result.checked++
      const review = correctionReview(id)
      const baseline = review ? ['ErratumIn:' + (review.notice ?? '')] : []
      const changed = JSON.stringify(flags) !== JSON.stringify(previous)
      if (changed) result.invalidated[id] = now
      if (!flags.length && !review && !previous.length && (!existing || now - Date.parse(existing.since) > 30 * 86400000)) continue
      const priority = flags.some(f => /retract|withdraw|concern/i.test(f)) ? 1
        : flags.includes('Missing') ? 2
          : JSON.stringify(flags) === JSON.stringify(baseline) && flags.length ? 4 : 3
      result.findings.push({ id, flags, priority, sources: [...inventory.get(id)!].sort(),
        previous: changed ? previous : existing?.previous ?? [], since: changed ? checkedAt : existing?.since ?? checkedAt })
    }
  }
  if (!result.failed.length) result.lastComplete = checkedAt
  result.findings.sort((a, b) => a.priority - b.priority || b.since.localeCompare(a.since) || a.id.localeCompare(b.id))
  return result
}
