import { atoms } from './map-summary'

// Read only the connectivity layer of our own exported maps. Never insert downloaded markup.
export function mapLayout(svg: string) {
  const layer = svg.match(/<g data-atoms="(\d+)">([\s\S]*?)<\/g>/)
  if (!layer) throw new Error('Missing atom layer')
  const points = Array.from(layer[2].matchAll(/<circle cx="([.\d]+)" cy="([.\d]+)" r="[.\d]+" fill="(#[a-f0-9]+)"/g),
    ([, x, y, color]) => ({ x: Number(x), y: Number(y), symbol: atoms.find(a => a[2] === color)?.[0] }))
  const paths = Array.from(layer[2].matchAll(/<path d="([ML.\d ]+)"([^>]*)>/g),
    ([, d, style]) => ({ d, contact: style.includes('stroke-dasharray') }))
  const lengths = paths.filter(path => !path.contact).flatMap(({ d }) =>
    Array.from(d.matchAll(/M([.\d]+) ([.\d]+)L([.\d]+) ([.\d]+)/g),
      ([, a, b, x, y]) => Math.hypot(Number(x) - Number(a), Number(y) - Number(b))))
    .sort((a, b) => a - b)
  const unit = (lengths[Math.floor((lengths.length - 1) / 2)] + lengths[Math.floor(lengths.length / 2)]) / 2
  if (!(unit > 0) || !points.length || points.length !== Number(layer[1]) || points.some(p => !p.symbol)) {
    throw new Error('Invalid map geometry')
  }

  // Rotate rigidly for the 480 × 280 viewport. No reflection or chemical alignment.
  function frame(angle: number) {
    const cos = Math.cos(angle * Math.PI / 180)
    const sin = Math.sin(angle * Math.PI / 180)
    const xs = points.map(p => p.x * cos - p.y * sin)
    const ys = points.map(p => p.y * cos + p.x * sin)
    const x = (Math.max(...xs) + Math.min(...xs)) / 2
    const y = (Math.max(...ys) + Math.min(...ys)) / 2
    const width = (Math.max(...xs) - Math.min(...xs)) / unit + 1
    const height = (Math.max(...ys) - Math.min(...ys)) / unit + 1
    const fit = Math.min(414 / width, 224 / height)
    const sulfur = points.reduce((sum, p, i) => sum + (p.symbol === 'S' ? xs[i] - x : 0), 0)
    const transform = sulfur > 0 ? `translate(${x} ${y}) rotate(${angle + 180})` : `translate(${-x} ${-y}) rotate(${angle})`
    return { fit, transform }
  }

  let best = frame(0)
  for (let angle = -90; angle < 90; angle++) {
    const next = frame(angle)
    if (next.fit > best.fit) best = next
  }
  return { ...best, unit, paths, points }
}

export async function loadMap(path: string, signal: AbortSignal) {
  const response = await fetch(path + '-map.svg', { signal })
  if (!response.ok) throw new Error(path)
  return mapLayout(await response.text())
}
