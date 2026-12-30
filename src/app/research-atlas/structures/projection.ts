import { connected, type Point, type Trace } from './models'

type Vec = [number, number, number]
const diff = (a: number[], b: number[]): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: Vec, b: Vec) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
const cross = (a: Vec, b: Vec): Vec => [
  a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0],
]
function unit(a: Vec): Vec {
  const n = Math.hypot(...a)
  if (!n) throw Error('Degenerate axis')
  return [a[0]/n, a[1]/n, a[2]/n]
}

export function frame({ peptide, receptor }: Pick<Trace, 'peptide' | 'receptor'>, isolated: boolean) {
  const points = isolated ? peptide : [...peptide, ...receptor]
  const center: Vec = [0, 0, 0]
  for (const p of points) for (let k = 0; k < 3; k++) center[k] += p[k] / points.length
  const radius = Math.max(...points.map(p => Math.hypot(...diff(p, center))))
  const y = unit(diff(peptide[peptide.length - 1], peptide[0]))
  const x = unit(cross(y, Math.abs(y[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]))
  const z = cross(x, y)
  function local(p: Point): Vec {
    const v = diff(p, center)
    return [dot(v, x), dot(v, y), dot(v, z)]
  }
  return { radius, peptide: peptide.map(local), receptor: isolated ? [] : receptor.map(local) }
}

export function project([x, y, z]: Vec, yaw: number, tilt: number, scale: number) {
  const a = yaw * Math.PI / 180
  const b = tilt * Math.PI / 180
  const depth = z * Math.cos(a) - x * Math.sin(a)
  return {
    x: +(200 + scale * (x * Math.cos(a) + z * Math.sin(a))).toFixed(2),
    y: +(160 - scale * (y * Math.cos(b) - depth * Math.sin(b))).toFixed(2),
    z: depth * Math.cos(b) + y * Math.sin(b),
  }
}

export function drawing(points: ReturnType<typeof project>[], residues: Point[]) {
  return points.map((p, i) => (i && connected(residues[i - 1], residues[i]) ? 'L' : 'M') + p.x + ' ' + p.y).join(' ')
}
