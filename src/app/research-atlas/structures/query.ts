import { entries, names } from './models'

// Consume each specific phrase before looking for shorter ligand names.
// Keep unsupported subtypes as constraints, even when no deposit uses them.
export function resolveStructures(input: string, mode: 'browse' | 'agent') {
  const receptors = new Set<string>()
  const ligands = new Set<string>()
  const pdbs = new Set<string>()
  const pmids = new Set<string>()
  const normalized = input.toLowerCase().replaceAll('α', 'alpha').replace(/[^a-z0-9]+/g, ' ').trim()
  const structural = /\b(?:pdb|structures?|structural|complex(?:es)?|cryo ?em|crystal|3d)\b/.test(normalized)
  const clinical = /\b(?:clinical|trials?|dosing|dosage|patients?|safety|adverse|side effects?)\b/.test(normalized)
  let rest = normalized
  function take(pattern: RegExp, field: Set<string>, value: (id: string) => string) {
    rest = rest.replace(pattern, (_, id) => {
      field.add(value(id))
      return ' '
    })
  }

  take(/\b(?:pmid|pubmed)(?: id)? (\d+)\b/g, pmids, id => id)
  if (mode === 'browse' || pmids.size) take(/\b(\d{7,9})\b/g, pmids, id => id)
  take(/\bpdb(?: id)? (\d[a-z0-9]*)\b/g, pdbs, id => id.toUpperCase())
  // Unlabelled tokens such as "10mg" or a year are not evidence IDs.
  rest = rest.replace(/\b\d[a-z0-9]{3}\b/g, token => {
    const id = token.toUpperCase()
    const accession = structural && /^\d[a-z][a-z0-9]{2}$/.test(token)
    if (!accession && !entries.some(e => e.pdb === id)) return token
    pdbs.add(id)
    return ' '
  })

  take(/\bsst ?([1-5])\b/g, receptors, n => 'SSTR' + n)
  take(/\b(?:(?:somatostatin|sst) receptor(?: (?:type|subtype))?|sst ?r) ?(\d+[a-z]?)\b/g, receptors, n => 'SSTR' + n)
  take(/\bsomatostatin ([1-5]) receptor\b/g, receptors, n => 'SSTR' + n)
  take(/\b(?:melanocortin|mc) ?(\d+) ?(?:r|receptor)\b/g, receptors, n => 'MC' + n + 'R')
  take(/\bmelanocortin receptor(?: (?:type|subtype))? (\d+)\b/g, receptors, n => 'MC' + n + 'R')
  take(/\b(?:glucagon like peptide|glp) ?(\d+) ?(?:r|receptor)\b/g, receptors, n => 'GLP-' + n + 'R')
  take(/\b(?:gip ?r|(?:gip|glucose dependent insulinotropic polypeptide|gastric inhibitory polypeptide) receptor)\b/g, receptors, () => 'GIPR')
  take(/\b(?:gcgr|glucagon receptor)\b/g, receptors, () => 'GCGR')
  take(/\b(?:ghrh ?r|growth hormone releasing hormone receptor)\b/g, receptors, () => 'GHRHR')
  take(/\b(?:ghr|(?:human )?growth hormone receptor)\b/g, receptors, () => 'GHR')

  take(/\b(semaglutide|tirzepatide|retatrutide)\b/g, ligands, id => id)
  take(/\b(?:afamelanotide|melanotan (?:1|i)|ndp (?:alpha )?msh)\b/g, ligands, () => 'melanotan-1')
  take(/\b(?:somatropin|r?hgh|(?:human )?growth hormone)\b/g, ligands, () => 'somatropin')
  take(/\b(?:somatostatin|sst) ?(\d+)\b/g, ligands, n => n === '14' ? 'somatostatin' : 'sst-' + n)
  take(/\bsomatostatin\b/g, ligands, () => 'somatostatin')

  const identified = !!(pdbs.size || pmids.size || receptors.size || ligands.size)
  const receptorQuery = receptors.size > 0 || /\breceptors?\b/.test(normalized)
  const scoped = identified && (mode === 'browse' || structural || !!pdbs.size || !!pmids.size || (receptorQuery && !clinical))
  const matches = entries.filter(e =>
    (!pdbs.size || pdbs.has(e.pdb)) && (!pmids.size || pmids.has(e.pmid)) &&
    (!ligands.size || ligands.has(e.slug)) && (!receptors.size || receptors.has(e.receptor)))

  // If only part of a comparison is covered, don't imply the full set was found.
  const partial = new Set(matches.map(e => e.receptor)).size < receptors.size ||
    new Set(matches.map(e => e.slug)).size < ligands.size ||
    new Set(matches.map(e => e.pmid)).size < pmids.size || matches.length < pdbs.size
  if (mode === 'agent') return { scoped, rest, partial, matches: scoped ? matches : [] }

  // Retain incremental text search without allowing loose digits to
  // select other subtypes via an unrelated PMID or accession.
  const terms = rest.trim().split(/\s+/).filter(Boolean)
  const visible = matches.filter(e => {
    if (!input.trim()) return true
    if (!identified && !terms.length) return false
    const fields = [names[e.slug], e.slug, e.family, e.receptor, e.pdb, e.pmid].map(s => s.toLowerCase())
    return terms.every(t => (identified && /^(?:and|or|vs|at|with|for|compare|structures?|complex(?:es)?|receptors?)$/.test(t)) ||
      (!/^\d+$/.test(t) && fields.some(field => field.includes(t))))
  })
  return { scoped, rest, partial, matches: visible }
}
