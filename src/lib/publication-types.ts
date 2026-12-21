// PubMed publication types (NLM's `pubtype` indexing) → what kind of record a
// citation is. One definition, shared by the citation explorer and the grounding
// lookups the research agent and the MCP server call, so a review is never shown
// as a trial in one place and as primary research in another.
//
// Publication types describe the ARTICLE (review, randomized trial, case report).
// They do not say whether the work studied people, animals or cells; that needs
// the abstract or MeSH terms, so nothing here infers it.

export const PUBLICATION_GROUPS = ['Trials', 'Reviews', 'Case reports', 'Preprints', 'Other'] as const
export type PublicationGroup = typeof PUBLICATION_GROUPS[number]

/** Types that say nothing about the article kind (funding, language, site count). */
export function meaningfulPublicationTypes(types: readonly string[]): string[] {
  return types.filter(t => !t.startsWith('Research Support')
    && t !== 'Journal Article' && t !== 'English Abstract' && t !== 'Multicenter Study')
}

export function publicationGroup(types: readonly string[]): PublicationGroup {
  if (types.includes('Retracted Publication')) return 'Other'
  if (types.includes('Preprint')) return 'Preprints'
  if (types.some(t => /Review|Meta-Analysis/.test(t))) return 'Reviews'
  if (types.some(t => /\bTrial\b/.test(t))) return 'Trials'
  if (types.includes('Case Reports')) return 'Case reports'
  return 'Other'
}

const PREFERRED = ['Retracted Publication', 'Preprint', 'Network Meta-Analysis', 'Meta-Analysis',
  'Systematic Review', 'Scoping Review', 'Review', 'Randomized Controlled Trial', 'Case Reports',
  'Editorial', 'Letter', 'Comment']

export function publicationLabel(types: readonly string[]): string {
  const type = PREFERRED.find(t => types.includes(t)) ?? meaningfulPublicationTypes(types)[0]
  if (!type) return 'Journal article'
  if (type === 'Retracted Publication') return 'Retracted publication'
  if (type === 'Preprint') return 'Preprint · Not peer reviewed'
  if (type === 'Randomized Controlled Trial') return 'Randomized trial'
  if (type === 'Case Reports') return 'Case report'
  if (type === 'Systematic Review') return 'Systematic review'
  if (type === 'Meta-Analysis') return 'Meta-analysis'
  if (type === 'Comparative Study') return 'Comparative study'
  return type
}

/**
 * Primary research reports its own data; secondary literature (reviews,
 * meta-analyses) summarises other studies; commentary carries no data. Unknown
 * when NLM has indexed nothing more specific than "Journal Article".
 */
export type EvidenceRole = 'primary' | 'secondary' | 'commentary' | 'unknown'

export function evidenceRole(types: readonly string[]): EvidenceRole {
  const group = publicationGroup(types)
  if (group === 'Reviews') return 'secondary'
  if (group === 'Trials' || group === 'Case reports') return 'primary'
  if (types.some(t => t === 'Editorial' || t === 'Letter' || t === 'Comment' || t === 'News')) return 'commentary'
  if (types.some(t => /Observational Study|Comparative Study|Clinical Study|Validation Study|Evaluation Study/.test(t))) return 'primary'
  return 'unknown'
}
