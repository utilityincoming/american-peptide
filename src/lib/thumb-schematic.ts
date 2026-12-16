// Catalog plates are 48–52px. A full heavy-atom drawing below this radius
// collapses into dust, so the thumbnail keeps the same layout and drops atoms
// until the marks clear one another. The 420×540 map stays the full deposit.

export const THUMB_DUST_RADIUS = 0.72
export const SCHEMATIC_GAP = 5.4
export const SCHEMATIC_RADIUS = 2.15
export const SCHEMATIC_STROKE = 1.4

export type PlateAtom = { x: number; y: number; fill: string }

export function plateSchematic(
  atoms: PlateAtom[],
  bonds: Array<[number, number]>,
): { atoms: PlateAtom[]; bonds: Array<[number, number]> } | null {
  if (atoms.length < 24) return null
  const order = atoms.map((_, index) => index)
    .sort((a, b) => atoms[a].x - atoms[b].x || atoms[a].y - atoms[b].y)
  const kept: number[] = []
  for (const index of order) {
    const atom = atoms[index]
    const clear = kept.every(other => {
      const next = atoms[other]
      return Math.hypot(atom.x - next.x, atom.y - next.y) >= SCHEMATIC_GAP
    })
    if (clear) kept.push(index)
  }
  if (kept.length < 4 || kept.length > atoms.length * 0.85) return null
  const keep = new Set(kept)
  const adjacent = atoms.map(() => [] as number[])
  for (const [a, b] of bonds) {
    if (a === b || a < 0 || b < 0 || a >= atoms.length || b >= atoms.length) continue
    adjacent[a].push(b)
    adjacent[b].push(a)
  }
  const bridges = new Set<string>()
  for (const start of kept) {
    const seen = new Set([start])
    const queue = [start]
    while (queue.length) {
      const node = queue.shift()!
      for (const next of adjacent[node]) {
        if (keep.has(next)) {
          const from = atoms[start]
          const to = atoms[next]
          const near = Math.hypot(from.x - to.x, from.y - to.y) <= SCHEMATIC_GAP * 2.15
          if (next !== start && near) bridges.add([start, next].sort((a, b) => a - b).join('-'))
        } else if (!seen.has(next)) {
          seen.add(next)
          queue.push(next)
        }
      }
    }
  }
  const indexOf = new Map(kept.map((id, index) => [id, index]))
  return {
    atoms: kept.map(id => ({ ...atoms[id] })),
    bonds: [...bridges].map(key => {
      const [a, b] = key.split('-').map(Number)
      return [indexOf.get(a)!, indexOf.get(b)!] as [number, number]
    }),
  }
}

export function schematicMarkup(
  atoms: PlateAtom[],
  bonds: Array<[number, number]>,
  heavyAtoms: number,
): string {
  const positions = atoms.map(atom => `${atom.x.toFixed(2)} ${atom.y.toFixed(2)}`)
  const path = bonds
    .map(([a, b]) => 'M' + positions[a] + 'L' + positions[b])
    .join('')
  const circles = atoms.map((atom, index) =>
    `<circle cx="${positions[index].split(' ')[0]}" cy="${positions[index].split(' ')[1]}" r="${SCHEMATIC_RADIUS.toFixed(2)}" fill="${atom.fill}"/>`,
  ).join('')
  return `<g data-atoms="${heavyAtoms}" data-schematic="true"><path d="${path}" stroke="#486c82" stroke-width="${SCHEMATIC_STROKE.toFixed(2)}"/>${circles}</g>`
}
