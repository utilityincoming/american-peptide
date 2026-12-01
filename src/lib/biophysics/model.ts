import { inspectSequence } from '../sequence-visualizer'
import { chargeCurve, hydropathyWindow } from '../research-workspace/sequence'
import { isoelectricPoint } from '../peptide-properties'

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
