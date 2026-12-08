import { AA_BY_CODE } from './amino-acids'

// Vector average of Kyte–Doolittle hydropathy on an ideal 100° helix.
// The first residue points upward; subsequent residues rotate clockwise.
export function angularProjection(codes: readonly string[]) {
  if (!codes.length || codes.some(code => !Object.hasOwn(AA_BY_CODE, code))) return null
  let x = 0
  let y = 0
  const points = codes.map((code, i) => {
    const angle = i * 100 * Math.PI / 180
    const dx = Math.sin(angle)
    const dy = -Math.cos(angle)
    x += dx * AA_BY_CODE[code].hydropathy / codes.length
    y += dy * AA_BY_CODE[code].hydropathy / codes.length
    return { dx, dy }
  })
  return { points, x, y, moment: Math.hypot(x, y) }
}

// Uniform bins on an arbitrary retention axis. Areas assume equal detector response.
export function illustrativeTrace(residues: number) {
  const peaks = Math.max(0, Math.floor(residues) - 1)
  return Array.from({ length: 201 }, (_, bin) => {
    const t = (bin - 100) / 100
    const target = Math.exp(-0.5 * (t / 0.14) ** 2)
    let impurity = 0
    for (let i = 0; i < peaks; i++) {
      const center = (i % 2 ? 1 : -1) * (0.28 + 0.43 * i / peaks)
      impurity += (0.56 / peaks) * Math.exp(-0.5 * ((t - center) / 0.08) ** 2)
    }
    return { bin, target, impurity }
  })
}

export function integrateCut(trace: ReturnType<typeof illustrativeTrace>, halfWidth: number) {
  let total = 0
  let recovered = 0
  let contaminants = 0
  for (const { bin, target, impurity } of trace) {
    total += target
    if (Math.abs(bin - 100) <= halfWidth) {
      recovered += target
      contaminants += impurity
    }
  }
  return {
    purity: recovered ? 100 * recovered / (recovered + contaminants) : 0,
    yield: total ? 100 * recovered / total : 0,
  }
}
