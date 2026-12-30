// Author chain IDs P and R are common to these three cryo-EM entries.
// The deposited polymer length is an upper bound, not coverage or drug length.
export const entries = [
  { slug: 'semaglutide', pdb: '7KI0', resolution: '2.50', length: 31 },
  { slug: 'tirzepatide', pdb: '7FIM', resolution: '3.40', length: 39 },
  { slug: 'retatrutide', pdb: '8YW3', resolution: '2.68', length: 30 },
] as const

export type Entry = typeof entries[number]
export type Point = [number, number, number, number] // x, y, z (Å), author residue number
export type Trace = { peptide: Point[]; receptor: Point[] }

export const path = '/research-atlas/structures'

export function selectedPair(search: string) {
  const ids = new URLSearchParams(search).get('ids')?.split(',') ?? []
  const a = entries.findIndex(e => e.slug === ids[0])
  const b = entries.findIndex(e => e.slug === ids[1])
  return a < 0 || b < 0 || a === b ? [0, 1] : [a, b]
}

export function pairHref(ids: string[]) {
  return path + '?ids=' + ids.join(',')
}

export function connected(a: Point, b: Point) {
  const distance = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  return b[3] === a[3] + 1 && distance >= 2.7 && distance <= 4.5
}
