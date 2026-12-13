import { sequenceRows } from './geometry'
import { downloadSvg } from './export'

// Read presentation only on explicit export, keeping off-screen tiles out of the live DOM.
export function downloadSequence(strip: HTMLElement, description: string) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  const tiles = Array.from(strip.querySelectorAll('button'))
  const rows = sequenceRows(tiles)
  const width = Math.max(64, ...tiles.map(tile => tile.offsetWidth + 16))
  const w = Math.min(16, tiles.length) * width
  const h = rows.length * 76
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
  svg.setAttribute('role', 'img')
  function element(tag: string, attrs: Record<string, string | number>, text?: string) {
    const node = document.createElementNS(ns, tag)
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value))
    if (text) node.textContent = text
    svg.append(node)
  }
  element('title', {}, 'Catalog sequence strip')
  element('desc', {}, description)
  element('rect', { width: w, height: h, fill: 'var(--panel)' })
  rows.forEach((row, r) => row.forEach((tile, c) => {
    const style = getComputedStyle(tile)
    element('rect', { x: c * width + 2, y: r * 76 + 2, width: width - 4, height: 72, rx: 4, fill: style.backgroundColor, stroke: style.borderTopColor })
    Array.from(tile.children).forEach((span, line) => {
      // The sequence grid paints the highlighted letter independently of its position.
      if (line === 1 && tile.dataset.site) {
        element('rect', { x: c * width + 3, y: r * 76 + 24, width: width - 6, height: 22, fill: getComputedStyle(span).backgroundColor })
      }
      element('text', { x: (c + 0.5) * width, y: r * 76 + 19 + line * 21, 'text-anchor': 'middle', fill: getComputedStyle(span).color, 'font-size': line === 1 ? 15 : 11 }, span.textContent ?? '')
    })
  }))
  svg.style.position = 'absolute'
  strip.append(svg)
  try { downloadSvg(svg, 'catalog-sequence.svg') } finally { svg.remove() }
}
