import type { Molecule } from '@/lib/map-summary'

const style = `
body{max-width:780px;margin:4% auto;padding:0 4%;font:15px/1.55 system-ui;color:#102e4b}
.title,h2{font-family:Georgia,serif;line-height:1.2}
.brand{border-bottom:3px solid #00617c;padding-bottom:10px;font-weight:bold}
.columns{display:grid;grid-template-columns:1fr 1fr;gap:4%}
article{min-width:0;overflow-wrap:anywhere}
img{width:100%;height:160px;background:#fffcf4}
a{color:#00617c}
.notes{border-top:1px solid #cad8d9;margin-top:1em;padding-top:1em;font-size:13px}
@media print{body{margin:0;font-size:11pt}img{height:35mm}}
`

export async function downloadSheet(copy: HTMLDivElement, pair: Molecule[]) {
  await Promise.all(pair.map(async (m, i) => {
    const response = await fetch(m.path + '-thumb.svg')
    if (!response.ok) throw new Error(m.slug)
    const image = document.createElement('img')
    image.alt = m.name + ' heavy atom map'
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(await response.text())
    copy.querySelectorAll('article')[i].prepend(image)
  }))
  const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>American Peptide · Molecular comparison</title><style>' + style + '</style><body>' + copy.innerHTML + '</body></html>'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
  link.download = pair.map(m => m.slug).join('-vs-') + '.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
