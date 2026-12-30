import { names, type Entry } from '@/app/research-atlas/structures/models'
import { resolveStructures } from '@/app/research-atlas/structures/query'
import { papers } from '@/app/research-atlas/structures/timeline/records'
import { matchPeptides } from './agent-context'
import type { AgentSource, CitedRecord } from './agent-source-records'
import { recordUrl } from './record-links'

export function atlasLookup(question: string) {
  const { scoped, rest, partial, matches } = resolveStructures(question, 'agent')
  if (!scoped) return null
  // A catalog compound outside the atlas must not turn into a receptor-only
  // lookup. Check unconsumed words so "glucagon receptor" is not a ligand.
  const matched = matches.length && matchPeptides(rest, 1).length ? [] : matches
  const notice = !matched.length
    ? 'The current structural atlas has no matching record for this request. Other studies may exist.'
    : partial ? 'The current structural atlas covers only part of this request. Other studies may exist.' : ''
  return {
    records: recordsFor(matched),
    notice,
    // Live lookups and editorial citations can point to the same multi-
    // deposit paper. Apply the scope after source selection on every path.
    scope(body: Record<string, unknown>) {
      if (typeof body.content !== 'string') return body
      return {
        ...body,
        content: notice ? notice + '\n\n' + body.content : body.content,
        ...(Array.isArray(body.sources) ? { sources: body.sources.map((s: AgentSource) => ({
          ...s, preferredPdbs: matched.filter(e => e.pmid === s.pmid || (!s.pmid && recordUrl('pmid', e.pmid) === s.url)).map(e => e.pdb),
        })) } : {}),
      }
    },
  }
}

export function structureRecords(question: string) {
  return atlasLookup(question)?.records ?? []
}

function recordsFor(matched: readonly Entry[]): CitedRecord[] {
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
