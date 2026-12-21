// Canonical links to the public record behind an identifier. A link is built
// only from an identifier in the registry's own format, so a malformed upstream
// or catalog value never becomes a citation. Used by the grounding lookups and
// by the MCP server's structured results.

export const IDENTIFIER_PATTERNS = {
  pmid: /^[1-9]\d{0,8}$/,
  nct: /^NCT\d{8}$/,
  uniprot: /^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})$/,
  cid: /^[1-9]\d{0,11}$/,
} as const

export type RecordKind = keyof typeof IDENTIFIER_PATTERNS

export function recordUrl(kind: RecordKind, id: unknown): string | null {
  const value = typeof id === 'number' ? String(id) : id
  if (typeof value !== 'string' || !IDENTIFIER_PATTERNS[kind].test(value)) return null
  if (kind === 'pmid') return `https://pubmed.ncbi.nlm.nih.gov/${value}/`
  if (kind === 'nct') return `https://clinicaltrials.gov/study/${value}`
  if (kind === 'uniprot') return `https://www.uniprot.org/uniprotkb/${value}`
  return `https://pubchem.ncbi.nlm.nih.gov/compound/${value}`
}
