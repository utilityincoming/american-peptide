import { inspectSequence } from '../sequence-visualizer'
import { chargeCurve, hydropathyWindow } from '../research-workspace/sequence'
import { isoelectricPoint, type ChargeMods } from '../peptide-properties'

export function listedBackbone(raw?: string) {
  const chain = inspectSequence(raw, false)
  if (!chain || chain.residues.some((r) => !r.code)) return ''
  return chain.residues.map((r) => r.code).join('')
}

export function solutionProfile(sequence: string, window: number) {
  const codes = [...sequence]
  return {
    curve: chargeCurve(codes, {}, 0.1),
    pi: isoelectricPoint(codes),
    hydropathy: hydropathyWindow(codes, window),
  }
}


// A blocked terminus can leave no zero crossing, or an identically neutral chain.
export function modifiedSolutionProfile(sequence: string, window: number, mods: ChargeMods) {
  const codes = [...sequence]
  const curve = chargeCurve(codes, mods, 0.1)
  const bracketed = curve[0].charge > 0 && curve[curve.length - 1].charge < 0
  return { curve, pi: bracketed ? isoelectricPoint(codes, mods) : null,
    hydropathy: hydropathyWindow(codes, window) }
}
