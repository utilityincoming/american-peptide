import type { Peptide } from './peptides'
import { inspectSequence } from './sequence-visualizer'
import { u100Scale, type U100Capacity } from './reconstitution'

/** Normalized position on the catalog's three-decade logarithmic scale. */
export function massPosition(mass?: number) {
  if (!mass || mass <= 0 || !Number.isFinite(mass)) return null
  return Math.min(1, Math.max(0, Math.log10(mass / 150) / 3))
}

export type StructureGlyph = 'ring' | 'chain' | 'ribbon' | 'conjugate' | 'antibody'

/** Glyph beside a catalog structural-class label. */
export function structureGlyph(peptide: Pick<Peptide, 'sequence' | 'syntheticFeatures' | 'components'>): StructureGlyph | null {
  const { classification, motif } = catalogStructure(peptide)
  if (motif === 'antibody') return 'antibody'
  if (classification === 'small-molecule' || motif === 'ring') return 'ring'
  if (classification === 'conjugate' || motif === 'tail') return 'conjugate'
  if (classification === 'polypeptide') return 'ribbon'
  if (classification === 'short-peptide' || motif === 'chain' || motif === 'loop') return 'chain'
  return null
}

/** Screen-reader name for a catalog mass tick, e.g. "Molecular weight 4,113.6 Da on 150 to 150,000 Da log scale". */
export function massScaleLabel(mass?: number) {
  const scale = 'on 150 to 150,000 Da log scale'
  if (!mass || mass <= 0 || !Number.isFinite(mass)) return `Molecular weight unavailable ${scale}`
  const shown = mass.toLocaleString('en-US', { maximumFractionDigits: 1 })
  return `Molecular weight ${shown} Da ${scale}`
}

/** One-decimal fill for a U-100 barrel, e.g. 33.333… → "33.3%". */
export function formatFillPercent(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '—'
  const rounded = Math.round(Math.min(100, value) * 10) / 10
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}%`
}

export interface SynthesisStep {
  title: string
  detail: string
}

/** Four production stages for the monograph schematic. Non-SPPS entries keep a route-neutral title. */
export function synthesisSchematic(peptide: Pick<Peptide, 'sequence' | 'syntheticFeatures' | 'components' | 'molecularWeight'>): SynthesisStep[] {
  const chain = inspectSequence(peptide.sequence, false)
  const count = chain?.residues.length
  const mass = peptide.molecularWeight && Number.isFinite(peptide.molecularWeight)
    ? `${peptide.molecularWeight.toLocaleString('en-US', { maximumFractionDigits: 1 })} Da`
    : 'Mass listed in catalog identity'
  const alternative = Boolean(peptide.components?.length) || peptide.syntheticFeatures?.some((feature) =>
    /recombinant|monoclonal|tissue extract|small molecule/i.test(feature))
  if (alternative) {
    return [
      { title: 'Molecular spec', detail: count ? `${count} listed residues` : 'See catalog identity' },
      { title: 'Production route', detail: 'See route notes' },
      { title: 'Route-specific purification', detail: 'Purification check' },
      { title: 'Identity and purity QC', detail: mass },
    ]
  }
  return [
    { title: 'Spec & Salt Form', detail: count ? `${count} residues` : 'Sequence in catalog identity' },
    { title: count ? `SPPS Cycles ${count}` : 'SPPS Cycles', detail: count ? `${count} coupling cycles` : 'Assembly stage' },
    { title: 'Prep-HPLC Cut', detail: 'Preparative purification' },
    { title: 'MS + Analytical HPLC COA', detail: mass },
  ]
}

export function catalogStructure(peptide: Pick<Peptide, 'sequence' | 'syntheticFeatures' | 'components'>) {
  const chain = inspectSequence(peptide.sequence, false)
  const count = chain?.residues.length
  const features = peptide.syntheticFeatures ?? []
  const small = features.includes('Small molecule')
  const antibody = features.includes('Monoclonal antibody')
  const lipid = features.includes('Fatty-acid acylation') || features.includes('Albumin-binding linker')
  const conjugate = lipid || features.includes('Antibody–peptide conjugate')
  const loop = chain?.nonlinear || features.some(f => /cyclic|disulfide/i.test(f))
  const motif = small ? 'ring' : antibody ? 'antibody' : lipid ? 'tail' : loop ? 'loop' : count ? 'chain' : null
  // Display convention: chains of 50 or more residues occupy the polypeptide bin.
  // Blends and entries with insufficient identity data have no single size class.
  const classification = peptide.components?.length ? null : small ? 'small-molecule' : conjugate ? 'conjugate'
    : antibody || features.includes('Recombinant protein') ? 'polypeptide'
    : count ? count < 50 ? 'short-peptide' : 'polypeptide' : null
  return { classification, motif, count } as const
}

export const barrelStart = 65
export const barrelWidth = 465

export function syringeTelemetry(units: number, selected?: U100Capacity) {
  const scale = u100Scale(units, selected)
  const ticks = Array.from({ length: scale.capacity + 1 }, (_, unit) => ({
    unit,
    x: barrelStart + unit / scale.capacity * barrelWidth,
    length: unit % 10 === 0 ? 13 : unit % 5 === 0 ? 9 : 5,
  }))
  // Ignore binary floating-point noise around an integer graduation.
  const betweenTicks = scale.draw > 0 && scale.draw <= scale.capacity &&
    Math.abs(scale.draw - Math.round(scale.draw)) > Number.EPSILON * Math.max(1, scale.draw) * 4
  return { ...scale, ticks, betweenTicks, fillPercent: scale.fraction * 100 }
}

/** Plot the listed backbone on fixed Kyte–Doolittle bounds; unknown positions break the line. */
export function sequenceProfile(sequence?: string) {
  const residues = inspectSequence(sequence, false)?.residues ?? []
  const points = residues.map(({ hydropathy }, i) => hydropathy === null ? null : ({
    x: residues.length === 1 ? 50 : 100 * i / (residues.length - 1),
    y: 5 + (4.5 - hydropathy) * 40 / 9,
    value: hydropathy,
  }))
  const path = points.map((point, i) => point
    ? `${points[i - 1] ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}` : '').join(' ')
  const isolated = points.filter((point, i) => point !== null && !points[i - 1] && !points[i + 1])
  const values = points.flatMap(point => point ? [point.value] : [])
  return { length: residues.length, path, isolated, min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null }
}
