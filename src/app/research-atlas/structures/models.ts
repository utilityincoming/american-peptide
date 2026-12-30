// Author chain IDs P and R are common to these cryo-EM entries.
// The deposited polymer length is an upper bound, not coverage or drug length.
export const entries = [
  { slug: 'semaglutide', pdb: '7KI0', receptor: 'GLP-1R', released: '2021-08-04', resolution: '2.50', length: 31 },
  { slug: 'tirzepatide', pdb: '7FIM', receptor: 'GLP-1R', released: '2022-03-02', resolution: '3.40', length: 39 },
  { slug: 'retatrutide', pdb: '8YW3', receptor: 'GLP-1R', released: '2024-09-18', resolution: '2.68', length: 30 },
  { slug: 'tirzepatide', pdb: '7RBT', receptor: 'GIPR', released: '2022-04-13', resolution: '3.08', length: 39 },
  { slug: 'retatrutide', pdb: '8YW4', receptor: 'GIPR', released: '2024-09-18', resolution: '3.26', length: 27 },
  { slug: 'retatrutide', pdb: '8YW5', receptor: 'GCGR', released: '2024-08-07', resolution: '2.84', length: 30 },
] as const

export type Entry = typeof entries[number]
export type Point = [number, number, number, number] // x, y, z (Å), author residue number
export type Trace = {
  peptide: Point[]
  receptor: Point[]
  residues: string[]
  contacts: { index: number; residue: string; distance: number }[][]
}

export const path = '/research-atlas/structures'

export function selectedPair(search: string) {
  const ids = new URLSearchParams(search).get('ids')?.split(',') ?? []
  // Original compound links resolve to their GLP-1R entries. New links use
  // PDB IDs so the same peptide can appear twice at distinct receptors.
  const [a, b] = [0, 1].map(i => entries.findIndex(e => e.pdb === ids[i] || (e.receptor === 'GLP-1R' && e.slug === ids[i])))
  return a < 0 || b < 0 || a === b ? [0, 1] : [a, b]
}

export function pairHref(ids: string[]) {
  return path + '?ids=' + ids.join(',')
}

export function connected(a: Point, b: Point) {
  const distance = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  return b[3] === a[3] + 1 && distance >= 2.7 && distance <= 4.5
}
