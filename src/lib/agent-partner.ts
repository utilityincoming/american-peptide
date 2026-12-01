import { partnerRoutes } from '../config/partnerRoutes'

// Match whole compound names despite punctuation differences (BPC157 / BPC-157).
const compounds = [...partnerRoutes.keys()].map(slug => ({
  slug, pattern: new RegExp('\\b' + slug.split('-').join('[-\\s]?') + '\\b', 'i'),
}))

export function agentPartnerContext(question: string, answer: string): { slug?: string } | null {
  if (!answer.trim() || answer.startsWith('**Error:**')) return null
  if (/\b(?:my dose|should I (?:take|inject|use)|treat my|prescribe|diagnose me)\b/i.test(question) ||
      /\b(?:I cannot|I can’t|I can't|unable to) (?:recommend|provide|advise|help)\b/i.test(answer)) return null
  const matched = compounds.filter(c => c.pattern.test(question) && c.pattern.test(answer))
  if (matched.length) return matched.length === 1 ? { slug: matched[0].slug } : {}
  const topic = /\b(?:reconstitut\w*|purity|coa|certificate of analysis)\b/i
  return topic.test(question) && topic.test(answer) ? {} : null
}
