import type { EvidenceSnapshot } from './evidence-snapshot'
import { stages } from './catalog-evidence'

export type Molecule = {
  slug: string
  name: string
  formula: string
  mass: number
  cid: number
  path: string
  evidence: EvidenceSnapshot
  floor: import('./evidence/types').Tier | undefined
  approval: string
  approvalDate?: string
  pmid?: string
  nct?: string
}

export const atoms = [['C', 'Carbon', '#0c2942'], ['N', 'Nitrogen', '#00769a'], ['O', 'Oxygen', '#c4344a'], ['P', 'Phosphorus', '#79429b'], ['S', 'Sulfur', '#997400'], ['Cu', 'Copper', '#b36319'], ['Cl', 'Chlorine', '#387d46'], ['F', 'Fluorine', '#5f7a00']]

export type MapIdentity = Pick<Molecule, 'slug' | 'name' | 'path' | 'cid' | 'formula' | 'mass'>

/** A map drawn from a nomenclature record while PubChem has no compound page. */
export type PendingMapIdentity = Omit<MapIdentity, 'cid'> & { cid: null; substance: number; drawnFrom: string; drawnFromHref: string }
export type AnyMapIdentity = MapIdentity | PendingMapIdentity

export const phase = (m: Molecule) => stages.find(([id]) => id === m.evidence.stage)![1]

function composition(formula: string) {
  return new Map(Array.from(formula.matchAll(/([A-Z][a-z]?)(\d*)/g), ([, symbol, n]) => [symbol, Number(n || 1)]))
}

export function mapSummary([a, b]: Molecule[]) {
  const left = composition(a.formula)
  const right = composition(b.formula)
  const elements = new Set([...left.keys(), ...right.keys()])
  const changes = [...elements].flatMap(symbol => {
    const delta = (right.get(symbol) ?? 0) - (left.get(symbol) ?? 0)
    return delta ? [symbol + (delta > 0 ? ' +' : ' −') + Math.abs(delta)] : []
  })
  const mass = Number((b.mass - a.mass).toFixed(3))
  return {
    elements,
    mass: mass ? `${b.name} is ${Math.abs(mass)} Da ${mass > 0 ? 'heavier' : 'lighter'} than ${a.name}.` : 'The reported masses are equal.',
    formula: changes.length ? 'Atom counts (B minus A) · ' + changes.join(' · ') : 'The reported formulas match.',
    coverage: `Saved records (A vs B) · ${a.evidence.studies} vs ${b.evidence.studies} registered studies · ${a.evidence.citations} vs ${b.evidence.citations} PubMed citations`,
  }
}
