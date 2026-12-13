// Keep motif matching on the original input. Normalize only prose and compound names.
export function researchTerms(query: string) {
  return query.toLowerCase()
    .replace(/[‐‑–—-]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(word => word && !/^(a|an|the|how|does|do|what|is|are|for|on|of|in|work|works|which|peptides?|research|studied|studies|about|evidence)$/.test(word))
}

export function matchesResearch(text: string, terms: string[]) {
  if (!terms.length) return false
  const normalized = text.toLowerCase().replace(/[‐‑–—-]/g, '')
  return terms.every(term => normalized.includes(term))
}
