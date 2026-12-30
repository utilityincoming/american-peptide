import type { ExportModel } from './researchExport'
import { papers } from './timeline/records'

type View = { yaw: number; tilt: number; zoom: number; isolated: boolean }

// Copy only the viewer's drawing primitives and presentation attributes.
// The file needs no app styles, external images, event handlers or scripts.
const elements = new Set(['g', 'path', 'circle', 'line', 'text', 'title'])
const attributes = new Set([
  'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'd', 'fill', 'opacity', 'stroke',
  'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'font-size', 'text-anchor',
])

function node(tag: string, attrs: Record<string, string | number> = {}, text?: string) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value))
  if (text) el.textContent = text
  return el
}

function copyDrawing(source: Element, target: Element) {
  for (const child of Array.from(source.children)) {
    if (!elements.has(child.localName)) continue
    const el = node(child.localName)
    for (const { name, value } of Array.from(child.attributes)) {
      if (attributes.has(name) && !/url\s*\(/i.test(value)) el.setAttribute(name, value)
    }
    if (child.localName === 'title' || child.localName === 'text') el.textContent = child.textContent
    else copyDrawing(child, el)
    target.append(el)
  }
}

export function comparisonFigure(pair: ExportModel[], panels: HTMLDivElement, view: View) {
  const svg = node('svg', {
    width: 864, height: 580, viewBox: '0 0 864 580', role: 'img',
    'font-family': 'Arial, Helvetica, sans-serif', fill: '#102c40',
  })
  const caption = view.isolated
    ? 'Ligand backbones only. Rings mark selected residues.'
    : 'Colored ligand traces and pale receptor traces. Dashes mark residue pairs with heavy atoms within 4 Å.'
  svg.append(
    node('title', {}, pair.map(m => m.name + ' · ' + m.receptor + ' · ' + m.pdb).join(' versus ')),
    node('desc', {}, caption + ' Both panels use the same scale and independent centers.'),
    node('rect', { width: 864, height: 580, fill: 'white' }),
  )
  function label(x: number, y: number, text: string, size = 14, bold = false) {
    svg.append(node('text', { x, y, 'font-size': size, 'font-weight': bold ? 700 : 400 }, text))
  }
  pair.forEach((m, i) => {
    const source = panels.querySelector('#model-' + m.pdb + ' svg')
    if (!source || !m.trace) throw new Error('Missing structure preview')
    const x = 24 + i * 416
    label(x, 32, (i ? 'B' : 'A') + '   ' + m.name + ' · ' + m.receptor, 19, true)
    label(x, 56, 'PDB ' + m.pdb + '   /   ' + m.method + '   /   ' + m.resolution + ' Å')
    const panel = node('svg', { x, y: 72, width: 400, height: 340, viewBox: '0 0 400 340',
      color: '#edf6fe', overflow: 'hidden' })
    panel.append(node('rect', { width: 400, height: 340, fill: '#071a2a' }))
    copyDrawing(source, panel)
    svg.append(panel)
    const chains = m.chains === 'BC' ? 'B (blue), C (violet)' : m.chains
    label(x, 435, 'Ligand ' + m.ligand + (view.isolated ? '' : '   /   Receptor ' + chains))
    label(x, 457, source.getAttribute('data-focus') ?? '')
    label(x, 479, 'PMID ' + m.pmid + '   /   doi.org/' + papers[m.pmid].doi, 12)
  })
  svg.append(node('path', { d: 'M24 496H840', stroke: '#b6c7d0' }))
  label(24, 518, caption)
  label(24, 540, 'Cα traces at a common scale. Each structure is centered independently without structural alignment.')
  label(24, 562, 'americanpeptide.com   /   Rotation ' + view.yaw + '°   /   Tilt ' + view.tilt + '°   /   Zoom ' + view.zoom + '×', 13, true)
  return new XMLSerializer().serializeToString(svg)
}
