import { entries, names } from '@/app/research-atlas/structures/models'
import { papers } from '@/app/research-atlas/structures/timeline/records'
import type { CitedRecord } from './agent-source-records'
import { recordUrl } from './record-links'

// Resolve only curated identifiers. A named ligand alone (e.g. a trial
// question) is insufficient. Never interpolate question text into facts.
export function structureRecords(question: string): CitedRecord[] {
  const tokens = new Set(question.toUpperCase().match(/[A-Z0-9]+/g))
  const direct = entries.filter(e => tokens.has(e.pdb) ||
    (tokens.has(e.pmid) && /\b(?:pmid|pubmed)\b/i.test(question)))
  const structural = /\b(?:pdb|structures?|structural|complexes|complex|cryo[- ]?em|crystal|receptors?|3d)\b/i.test(question)
  if (!direct.length && (!structural || /\b(?:pdb|pmid)\s*[:#-]?\s*\d/i.test(question))) return []

  const text = ' ' + question.toLowerCase().replaceAll('α', 'alpha').replace(/[^a-z0-9]+/g, ' ') + ' '
  const receptors = entries.filter(e => tokens.has(e.receptor.replace('-', '')) ||
    text.includes(' ' + e.receptor.toLowerCase().replace('-', ' ') + ' '))
  const ligands = entries.filter(e => {
    const terms = [names[e.slug].toLowerCase().replace('-', ' '), e.slug.replace('-', ' ')]
    if (e.slug === 'somatropin') terms.push('hgh', 'rhgh')
    if (e.slug === 'melanotan-1') terms.push('ndp alpha msh', 'ndp msh', 'melanotan i')
    if (e.slug === 'somatostatin') terms.push('sst 14')
    return terms.some(term => text.includes(' ' + term + ' '))
  })
  const matched = direct.length ? direct : ligands.length
    ? ligands.filter(e => !receptors.length || receptors.includes(e)) : receptors
  const pmids = [...new Set(matched.map(e => e.pmid))].slice(0, 4)
  return pmids.map(pmid => {
    const group = matched.filter(e => e.pmid === pmid)
    const passage = group.map(e =>
      'PDB ' + e.pdb + ' · ' + names[e.slug] + ' with ' + e.receptor + ' · ' + e.method +
      ' · ' + e.resolution + ' Å · released ' + e.released + '.').join('\n')
    return {
      key: 'PMID:' + pmid,
      source: {
        pmid, preferredPdbs: group.map(e => e.pdb), title: papers[pmid].title,
        label: 'Structural atlas · PMID ' + pmid,
        url: recordUrl('pmid', pmid)!, models: [], passage,
        note: 'Atlas summary of experimental structures. A bound pose alone cannot establish potency or clinical benefit.',
      },
    }
  })
}
