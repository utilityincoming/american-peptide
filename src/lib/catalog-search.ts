import type { Peptide } from './peptides'
import { inspectSequence } from './sequence-visualizer'

export interface MotifHit { start: number; end: number; mismatch: number | null; query: string; text: string }

// Coordinates are one-based, inclusive; uncharacterized residues break a match.
export function motifHits(chain: string, query: string, tolerance: 0 | 1): MotifHit[] {
  const motif = query.trim().toUpperCase()
  if (!/^[ACDEFGHIKLMNPQRSTVWY]{3,512}$/.test(motif)) return []
  const hits: MotifHit[] = []
  for (let i = 0; i <= chain.length - motif.length; i++) {
    let differences = 0
    let mismatch = null
    for (let j = 0; j < motif.length; j++) {
      const code = chain[i + j]
      if (code === '?') { differences = 2; break }
      if (code !== motif[j]) { differences++; mismatch = i + j + 1 }
      if (differences > tolerance) break
    }
    if (differences <= tolerance) hits.push({ start: i + 1, end: i + motif.length, mismatch, query: motif, text: chain.slice(i, i + motif.length) })
  }
  return hits.sort((a,b) => Number(a.mismatch !== null) - Number(b.mismatch !== null))
}

export type SequenceIndex = { slug: string; chain: string }[]

/**
 * Residue chains for motif search. Built from whatever records the caller
 * holds (full PEPTIDES in the command palette, slim cards on /catalog), so this
 * module never imports the catalog data itself.
 */
export function createSequenceIndex(records: readonly Pick<Peptide, 'slug' | 'sequence'>[]): SequenceIndex {
  return records.flatMap(p => {
    const seq = inspectSequence(p.sequence, false)
    return seq ? [{ slug: p.slug, chain: seq.residues.map(r => r.code ?? '?').join('') }] : []
  })
}

export function searchSequences(index: SequenceIndex, query: string, tolerance: 0 | 1 = 1) {
  const matches = new Map<string, MotifHit>()
  if (!/^[ACDEFGHIKLMNPQRSTVWY]{3,512}$/i.test(query.trim())) return matches
  for (const { slug, chain } of index) {
    const hit = motifHits(chain, query, tolerance)[0]
    if (hit) matches.set(slug, hit)
  }
  return matches
}

export function matchesFacets(p: Pick<Peptide, 'molecularWeight' | 'fdaApproved' | 'sequence' | 'synthesisDifficulty'>, params: URLSearchParams) {
  for (const key of ['minDa', 'maxDa']) {
    const raw = params.get(key)
    if (!raw || !Number.isFinite(Number(raw)) || Number(raw) < 0) continue
    if (p.molecularWeight == null || (key === 'minDa' ? p.molecularWeight < Number(raw) : p.molecularWeight > Number(raw))) return false
  }
  return (!params.get('fda') || Boolean(p.fdaApproved) === (params.get('fda') === 'yes')) &&
    (!params.get('sequence') || Boolean(p.sequence) === (params.get('sequence') === 'yes')) &&
    (!params.get('difficulty') || p.synthesisDifficulty === params.get('difficulty'))
}

export function commandFilters(input: string) {
  const facets = new URLSearchParams()
  const text = input.trim().split(/\s+/).filter(token => {
    const match = /^(minDa|maxDa|fda|sequence|difficulty|exact):([^:]+)$/i.exec(token)
    if (!match) return true
    const key = ['minDa','maxDa','fda','sequence','difficulty','exact'].find(k => k.toLowerCase() === match[1].toLowerCase())!
    facets.set(key, match[2].toLowerCase())
    return false
  }).join(' ')
  return { text, facets }
}
