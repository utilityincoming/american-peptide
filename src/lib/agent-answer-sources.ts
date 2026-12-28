import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import featured from '@/app/research/citations/featured.json'
import { matchPeptides } from './agent-context'
import { collectIdentifiers } from './agent-output'
import { evidenceModels, selectPassage } from './agent-evidence'
import type { AgentSource, CitedRecord } from './agent-source-records'
import { COMPARISONS } from './comparisons'
import { RESEARCH_AREAS } from './research-areas'
import { STAGES } from './synthesis'
import { getPeptideBySlug, type Peptide } from './peptides'

function featuredSource(p: Peptide): AgentSource | undefined {
  const intro = introductions.get(p.slug)
  if (!intro) return
  const { pmid } = intro
  const reading = readings.get(pmid)
  // A review can be cited in the introduction without a separate study card.
  if (!reading) {
    if (intro.study !== 'Review') return
    return {
      title: p.name, label: intro.study, passage: intro.evidence, pmid,
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, models: [],
    }
  }
  return {
    title: p.name + ' · ' + reading.subject,
    label: 'Study summary',
    url: Object.hasOwn(featured, p.slug) ? '/research/citations?compound=' + p.slug + '#featured-paper' : '/catalog/' + p.slug + '#record-review',
    passage: reading.finding,
    note: reading.design + ' · ' + reading.limit,
    models: evidenceModels(pmid),
    pmid,
  }
}

// Supply the exact editorial passage to the model before answering. A source
// is tied to this PMID, never to every study about the same compound.
export function featuredRecords(question: string): CitedRecord[] {
  return matchPeptides(question).flatMap(p => {
    const source = featuredSource(p)
    return source ? [{ key: 'PMID:' + source.pmid, source }] : []
  })
}

export function featuredDigest(records: CitedRecord[]) {
  return records.map(({ source: s }) => [
    'American Peptide study summary for ' + s.title + ' (PMID ' + s.pmid + ').',
    s.models.join(' + '), s.passage, s.note,
  ].filter(Boolean).join(' ')).join('\n')
}

function linkedGuide(path: string, question: string): AgentSource | undefined {
  const [, kind, slug] = path.split('/')
  let title, text
  if (kind === 'research-areas') {
    const area = RESEARCH_AREAS.find(a => a.slug === slug)
    title = area?.label
    text = area?.intro[0]
  } else if (kind === 'compare') {
    const guide = COMPARISONS.find(c => c.slug === slug)
    title = guide && guide.aName + ' vs ' + guide.bName
    text = guide?.intro[0]
  } else if (path === '/synthesis') {
    const stage = STAGES.find(s => s.slug === (/\bcoa\b|purity|analysis/i.test(question) ? 'qc' : 'spps'))
    title = stage?.title
    text = stage?.summary
    if (stage) path += '#' + stage.slug
  }
  if (!title || !text) return
  return { title, passage: selectPassage([{ label: '', text }], question) ?? text.slice(0, 360), label: 'American Peptide · Guide', url: path, models: [] }
}

// Join the final, sanitized answer with only this turn's winning provider.
// Keep uncited search results, calculator inputs and earlier turns private.
export function answerSources(answer: string, question: string, records: CitedRecord[], reference: boolean): AgentSource[] {
  const ids = collectIdentifiers(answer)
  const blocked = new Set(records.filter(r => r.retracted).map(r => r.key))
  const byKey = new Map<string, AgentSource>()
  for (const { key, source } of records) {
    if (!ids.has(key) || blocked.has(key)) continue
    if (!byKey.get(key)?.passage) byKey.set(key, source)
  }
  if (byKey.size) {
    // Keep citations in reading order, even if the provider looked them up in reverse.
    return [...byKey.entries()].sort(([a], [b]) =>
      answer.indexOf(a.split(':')[1]) - answer.indexOf(b.split(':')[1]),
    ).slice(0, 8).map(([, source]) => source)
  }

  const links = new Set(Array.from(answer.matchAll(/\]\((?:https:\/\/(?:www\.)?americanpeptide\.com)?(\/(?:catalog\/[\w-]+|research-areas\/[\w-]+|compare\/[\w-]+|synthesis))(?:[?#][^)]*)?\)/g), m => m[1]))
  const guides = [...links].flatMap(path => linkedGuide(path, question) ?? [])
  if (guides.length) return guides.slice(0, 3)

  const profiles = reference
    ? [...links].flatMap(path => path.startsWith('/catalog/') ? getPeptideBySlug(path.slice(9)) ?? [] : [])
    : matchPeptides(question).filter(p => links.has('/catalog/' + p.slug))
  return profiles.slice(0, 3).map(p => {
    const url = '/catalog/' + p.slug
    const research = /\b(?:evidence|studies|study|trial|clinical|research|patients|animal|cells|in vitro)\b/i.test(question)
    const specificStudy = (reference || research) && !/\b(?:mechanism|formula|molecular weight|molar mass|weight in da|sequence|identity)\b/i.test(question) && featuredSource(p)
    if (specificStudy && !blocked.has('PMID:' + specificStudy.pmid)) return specificStudy
    if (specificStudy && blocked.has('PMID:' + specificStudy.pmid)) {
      return { title: p.name, label: 'American Peptide · Catalog', models: [], url, passage: null }
    }
    const text = p.mechanism || p.shortDescription
    return {
      title: p.name, label: 'American Peptide · Catalog', models: [],
      url: url + (p.mechanism ? '#mechanism' : ''),
      passage: selectPassage([{ label: '', text }], question) ?? text.slice(0, 360),
    }
  })
}
