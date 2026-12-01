export interface CitationSnapshot {
  title: string
  path: string
  references: { label: string; href: string }[]
  summary: unknown
}
export function citationFormats(snapshot: CitationSnapshot) {
  const url = 'https://americanpeptide.com' + snapshot.path
  const scope = 'Research and educational use only. Calculator outputs represent unit arithmetic.'
  const entry = { schema: 'americanpeptide.bench-snapshot.v1', publisher: 'American Peptide', scope, ...snapshot, url }
  const escape = (text: string) => text.replace(/[&%$#_{}]/g, char => '\\' + char)
  const key = snapshot.path.split('?')[0].split('/').pop()
  return { url, json: JSON.stringify(entry, null, 2),
    bib: `@misc{americanpeptide-${key},\n  author = {{American Peptide}},\n  title = {${escape(snapshot.title)}},\n  url = {${url}},\n  note = {${scope}}\n}` }
}
