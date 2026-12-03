// CSS color-mix() may resolve to CSS Color 4 syntax. Use conventional sRGB
// channels in standalone SVGs for readers without a CSS Color 4 parser.
export function portablePaint(value: string): string {
  const match = /^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)(?: \/ ([\d.e+-]+))?\)$/.exec(value)
  if (!match) return value
  const rgb = match.slice(1, 4).map(channel => Math.round(Math.min(1, Math.max(0, Number(channel))) * 255))
  return match[4] ? `rgba(${rgb.join(', ')}, ${match[4]})` : `rgb(${rgb.join(', ')})`
}

export function serializeCleanSvg(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const nodes = [svg, ...svg.querySelectorAll('*')]
  const copies = [copy, ...copy.querySelectorAll('*')]
  nodes.forEach((node, index) => {
    const target = copies[index]
    const style = getComputedStyle(node)
    const properties = node.localName === 'text'
      ? ['fill', 'font-family', 'font-weight', 'font-size', 'font-variant-numeric', 'text-anchor']
      : ['fill', 'stroke', 'stroke-width', 'vector-effect']
    if (!['desc', 'title'].includes(node.localName)) {
      for (const property of properties) {
        target.setAttribute(property, portablePaint(style.getPropertyValue(property)))
      }
    }
    target.removeAttribute('class')
  })
  copy.removeAttribute('style')
  copy.setAttribute('width', String(svg.viewBox.baseVal.width))
  copy.setAttribute('height', String(svg.viewBox.baseVal.height))
  const metadata = document.createElementNS(svg.namespaceURI, 'metadata')
  metadata.textContent = 'Graphic by AmericanPeptide.com · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · Research and educational use only.'
  copy.prepend(metadata)
  return new XMLSerializer().serializeToString(copy)
}

export function downloadSvg(svg: SVGSVGElement, filename: string) {
  const url = URL.createObjectURL(new Blob([serializeCleanSvg(svg)], { type: 'image/svg+xml' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
