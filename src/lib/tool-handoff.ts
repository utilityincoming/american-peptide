import { parseBenchNumber } from './bench-calculator'
import { saltShift } from './biophysics/mass'
import { inspectSequence } from './sequence-visualizer'

export type Salt = keyof typeof saltShift
export interface ToolState {
  compound?: string
  seq?: string
  mw?: number // Catalog reference molecular weight, in Da.
  salt?: Salt
  vial?: number // Active peptide mass, in mg, when transferred from the mass lab.
}

export function catalogSequence(raw?: string) {
  const chain = inspectSequence(raw, false)
  if (!chain || chain.annotation || chain.residues.some(r => !r.code)) return undefined
  const codes = chain.residues.map(r => r.code).join('')
  if (codes.length > 512 || (chain.cCap && chain.cCap.toUpperCase() !== 'NH2')) return undefined
  return [chain.nCap, codes, chain.cCap?.toUpperCase()].filter(Boolean).join('-')
}

export function parseToolState(search: string): ToolState {
  const p = new URLSearchParams(search)
  const compound = p.get('compound') ?? ''
  const seq = p.get('seq') ?? ''
  const salt = p.get('salt') ?? ''
  return {
    compound: /^[a-z0-9][a-z0-9-]{0,99}$/.test(compound) ? compound : undefined,
    seq: /^(?:Ac-)?[ACDEFGHIKLMNPQRSTVWY]{1,512}(?:-NH2)?$/.test(seq) ? seq : undefined,
    mw: parseBenchNumber(p.get('mw') ?? '') || undefined,
    vial: parseBenchNumber(p.get('vial') ?? '') || undefined,
    salt: Object.hasOwn(saltShift, salt) ? salt as Salt : undefined,
  }
}

const routes = { calculator: '/tools/reconstitution-calculator', coa: '/tools/coa-decoder', forge: '/compounds/builder' }

export function toolHref(tool: keyof typeof routes, state: ToolState, preset?: { doseMcg: number; waterMl: number } | null) {
  const supplied = new URLSearchParams()
  for (const [key, value] of Object.entries(state)) if (value !== undefined) supplied.set(key, String(value))
  const clean = new URLSearchParams()
  for (const [key, value] of Object.entries(parseToolState(supplied.toString()))) {
    if (value !== undefined) clean.set(key, String(value))
  }
  if (tool === 'calculator' && preset) {
    if (parseBenchNumber(String(preset.doseMcg))) clean.set('dose', String(preset.doseMcg))
    if (parseBenchNumber(String(preset.waterMl))) clean.set('water', String(preset.waterMl))
  }
  return routes[tool] + (clean.size ? '?' + clean : '') + (tool === 'coa' ? '#mass-lab' : '')
}
