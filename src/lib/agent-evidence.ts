import { SaxesParser } from 'saxes'
import { studyKinds } from './map-studies'
import { IDENTIFIER_PATTERNS } from './record-links'

export type EvidenceModel = 'In vitro' | 'Animal' | 'Human'

// The atlas also uses "lab" for spectroscopy and food analysis. Only carry
// through the subset with a verified in vitro arm. Retain mixed designs.
const inVitro = new Set(['39518916', '21240358', '15645295', '40908429', '37062921',
  '37710348', '18061177', '41217931', '38382158', '32906142'])

export function evidenceModels(pmid: string, mesh: string[] = [], methods = ''): EvidenceModel[] {
  const kinds = studyKinds(pmid)
  if (kinds.includes('review')) return []
  const models: EvidenceModel[] = []
  if (inVitro.has(pmid) || mesh.some(m => ['Cells, Cultured', 'Cell Line', 'Cell Line, Tumor', 'In Vitro Techniques'].includes(m))
    || /\b(?:in vitro|cultured (?:\w+ ){0,2}cells|cell cultures?|cell lines?)\b/i.test(methods)) models.push('In vitro')
  // MeSH "Humans" or "Animals" alone can just identify the origin of a cell
  // line. Require an actual study population or the curated paper-level tag.
  const animalStudy = /\b(?:mice|rats|rabbits|monkeys) were (?:random|treated|given|inject|assigned|divided)|\b(?:in vivo in|administered to|injected|treated) (?:\d+ )?(?:mice|rats|rabbits|monkeys)\b/i
  const humanStudy = /\b(?:patients|participants|adults|volunteers|children) were (?:randomly assigned|enrolled|recruited|randomi[sz]ed)|\bwe (?:enrolled|recruited|randomi[sz]ed|assigned) (?:\d[\d,]* )?(?:patients|participants|adults|volunteers|children)\b/i
  if (kinds.includes('animal') || mesh.includes('Disease Models, Animal') || animalStudy.test(methods)) models.push('Animal')
  if (kinds.includes('human') || humanStudy.test(methods)) models.push('Human')
  return models
}

interface Section { label: string; text: string }
interface Article {
  id: string
  sections: Section[]
  mesh: string[]
  retracted: boolean
}

// Read only the primary citation. Reference lists, author affiliations and
// corrections can contain unrelated PMIDs and must never supply the passage.
export function parsePubmedXml(xml: string, requested: string[]): Article[] {
  const parser = new SaxesParser()
  const path: string[] = []
  const records: Article[] = []
  let article: Article | undefined
  let section: Section | undefined
  let field = ''
  parser.on('opentag', tag => {
    path.push(tag.name)
    if (tag.name === 'PubmedArticle') article = { id: '', sections: [], mesh: [], retracted: false }
    if (!article) return
    if (tag.name === 'AbstractText' && path.at(-2) === 'Abstract') {
      section = { label: String(tag.attributes.NlmCategory || tag.attributes.Label || '').toUpperCase(), text: '' }
    }
    if (['PMID', 'DescriptorName', 'PublicationType'].includes(tag.name)) field = ''
  })
  const read = (value: string) => {
    if (section) section.text += value
    else if (['PMID', 'DescriptorName', 'PublicationType'].includes(path.at(-1) ?? '')) field += value
  }
  parser.on('text', read)
  parser.on('cdata', read)
  parser.on('closetag', tag => {
    path.pop()
    if (!article) return
    if (tag.name === 'PMID' && path.at(-1) === 'MedlineCitation') article.id = field.trim()
    if (tag.name === 'DescriptorName' && path.at(-1) === 'MeshHeading') article.mesh.push(field.trim())
    if (tag.name === 'PublicationType' && field.trim() === 'Retracted Publication') article.retracted = true
    if (tag.name === 'AbstractText' && section) {
      article.sections.push(section)
      section = undefined
    }
    if (tag.name === 'PubmedArticle') {
      if (IDENTIFIER_PATTERNS.pmid.test(article.id) && requested.includes(article.id)) records.push(article)
      article = undefined
    }
  })
  parser.write(xml).close()
  return records
}

const sentences = new Intl.Segmenter('en', { granularity: 'sentence' })

// Pick a contiguous source sentence. Never join unrelated fragments or let
// the model compose the quotation. Prefer an outcome over the background.
export function selectPassage(sections: Section[], query = ''): string | undefined {
  const terms = new Set(query.toLowerCase().match(/[a-z0-9-]{4,}/g))
  let best: string | undefined
  let score = -1
  for (const { label, text } of sections) {
    const base = label === 'RESULTS' ? 6 : label.startsWith('CONCLU') ? 5 : label === 'METHODS' ? 2 : 0
    const body = text.slice(0, 12000).replace(/\s+/g, ' ')
    for (const { segment } of sentences.segment(body)) {
      const line = segment.trim()
      if (line.length < 15 || line.length > 360 || (text.length > 12000 && body.endsWith(segment))) continue
      const matches = new Set(line.toLowerCase().match(/[a-z0-9-]{4,}/g)?.filter(word => terms.has(word)))
      const conclusion = /^(?:in conclusion|our findings|these results|we conclude)\b/i.test(line)
      const rank = base + (conclusion ? 4 : 0) + Math.min(4, matches.size * 2) + (/\b(?:found|observed|increased|decreased|reduced|compared|associated|showed|improved)\b/i.test(line) ? 3 : 0)
      if (rank > score) { best = line; score = rank }
    }
  }
  return best
}
