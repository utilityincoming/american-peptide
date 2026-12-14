import { portablePaint } from './export'

async function rasterize(svg: string, scale = 2) {
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth * scale
  canvas.height = image.naturalHeight * scale
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas unavailable')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(), 'image/png')
  })
}

export async function saveFigure(source: HTMLElement, format: 'svg' | 'png', name: string, portrait: boolean, assetUrl?: string) {
  const image = source.querySelector('img')
  let svg: string
  const url = assetUrl ?? image?.src
  if (portrait && url) {
    const response = await fetch(url)
    if (!response.ok || !response.headers.get('content-type')?.includes('image/svg+xml')) throw new Error('Missing SVG')
    svg = await response.text()
  } else {
    const figure = source.querySelector('svg')
    if (!figure) throw new Error('Missing figure')
    const copy = figure.cloneNode(true) as SVGSVGElement
    const style = getComputedStyle(figure)
    copy.removeAttribute('class')
    copy.setAttribute('font-size', style.fontSize)
    copy.setAttribute('width', portrait ? '420' : '1200')
    copy.setAttribute('height', portrait ? '540' : '800')
    const originals = [figure, ...figure.querySelectorAll('[fill], [stroke]')]
    const copies = [copy, ...copy.querySelectorAll('[fill], [stroke]')]
    originals.forEach((node, i) => {
      for (const key of ['fill', 'stroke'] as const) {
        if (node.getAttribute(key)?.startsWith('var(')) {
          copies[i].setAttribute(key, portablePaint(getComputedStyle(node)[key]))
        }
      }
    })
    const metadata = document.createElementNS(copy.namespaceURI, 'metadata')
    metadata.textContent = 'Graphic by AmericanPeptide.com · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/'
    if (portrait) metadata.textContent += ' · ClinicalTrials.gov · PubMed · https://americanpeptide.com/catalog/' + name.replace(/-evidence$/, '') + '#specification'
    copy.prepend(metadata)
    svg = new XMLSerializer().serializeToString(copy)
  }
  const file = format === 'png' ? await rasterize(svg, portrait ? 3 : 2) : new Blob([svg], { type: 'image/svg+xml' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = `americanpeptide-${name}.${format}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
