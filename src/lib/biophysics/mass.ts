// Residue formulas (free amino acid minus H2O), ordered C, H, N, O, S.
const residues: Record<string, number[]> = {
  A: [3, 5, 1, 1, 0],
  R: [6, 12, 4, 1, 0],
  N: [4, 6, 2, 2, 0],
  D: [4, 5, 1, 3, 0],
  C: [3, 5, 1, 1, 1],
  E: [5, 7, 1, 3, 0],
  Q: [5, 8, 2, 2, 0],
  G: [2, 3, 1, 1, 0],
  H: [6, 7, 3, 1, 0],
  I: [6, 11, 1, 1, 0],
  L: [6, 11, 1, 1, 0],
  K: [6, 12, 2, 1, 0],
  M: [5, 9, 1, 1, 1],
  F: [9, 9, 1, 1, 0],
  P: [5, 7, 1, 1, 0],
  S: [3, 5, 1, 2, 0],
  T: [4, 7, 1, 2, 0],
  W: [11, 10, 2, 1, 0],
  Y: [9, 9, 1, 2, 0],
  V: [5, 9, 1, 1, 0],
}
const elements = ['C', 'H', 'N', 'O', 'S']
const isotope = [12, 1.00782503223, 14.00307400443, 15.99491461957, 31.9720711744]
const average = [12.011, 1.008, 14.007, 15.999, 32.06]
const proton = 1.007276466621
// Neutral acid mass per counterion equivalent. ESI charge states use desalted M.
export const saltShift = { 'Free base': 0, Acetate: 60.02112937, TFA: 113.99286376, HCl: 35.97667771 }
const massOf = (atoms: number[], weights: number[]) => atoms.reduce((sum, n, i) => sum + n * weights[i], 0)

export function massSpectrum(sequence: string) {
  const match = /^(Ac-)?([ACDEFGHIKLMNPQRSTVWY]+)(-NH2)?$/.exec(sequence)
  if (!match) return null
  const [, acetyl, backbone, amide] = match
  // Terminal water, plus C2H2O for N-acetylation and NH minus O for C-amidation.
  const atoms = [acetyl ? 2 : 0, 2 + (acetyl ? 2 : 0) + (amide ? 1 : 0), amide ? 1 : 0,
    1 + (acetyl ? 1 : 0) - (amide ? 1 : 0), 0]
  const positions = new Map<string, number[]>()
  Array.from(backbone).forEach((code, index) => {
    residues[code].forEach((n, i) => {
      atoms[i] += n
    })
    if (!positions.has(code)) positions.set(code, [])
    positions.get(code)!.push(index + 1)
  })
  const mass = massOf(atoms, isotope)
  const ions = Array.from({ length: 5 }, (_, i) => {
    const z = i + 1
    return {
      z,
      mz: mass / z + proton,
      deletions:
        backbone.length === 1
          ? []
          : Array.from(positions, ([code, sites]) => ({
              code,
              sites,
              mz: (mass - massOf(residues[code], isotope)) / z + proton,
            })),
    }
  })
  return {
    mass,
    average: massOf(atoms, average),
    formula: atoms.map((n, i) => (n ? elements[i] + (n === 1 ? '' : n) : '')).join(''),
    ions,
  }
}

type Ion = NonNullable<ReturnType<typeof massSpectrum>>['ions'][number]

/** A single stick can represent repeated residues and isobaric I/L deletions. */
export function deletionPeaks(ion: Ion) {
  const peaks = new Map<number, { mz: number; loss: number; shift: number; sites: { position: number; code: string }[] }>()
  for (const deletion of ion.deletions) {
    const loss = massOf(residues[deletion.code], isotope)
    const peak = peaks.get(loss) ?? { mz: deletion.mz, loss, shift: -loss / ion.z, sites: [] }
    for (const position of deletion.sites) peak.sites.push({ position, code: deletion.code })
    peaks.set(loss, peak)
  }
  for (const peak of peaks.values()) peak.sites.sort((a, b) => a.position - b.position)
  return Array.from(peaks.values())
}

export function peakError(observed: number, expected: number) {
  const delta = observed - expected
  return { delta, ppm: (1e6 * delta) / expected }
}

export function activeMass(gross: number, purity: number, content: number) {
  if (![gross, purity, content].every((n) => Number.isFinite(n) && n > 0) || purity > 100 || content > 100)
    return null
  return gross * (purity / 100) * (content / 100)
}
