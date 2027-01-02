// Regenerate from PubChem 2D V2000 files named <CID>.sdf. See docs/atlas-figures.md.
import { expandedMaps } from '../src/lib/atlas-expansion.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { atlasPath, atlasSlugs } from '../src/lib/atlas-figures.ts'
import { plateSchematic, schematicMarkup, THUMB_DUST_RADIUS } from '../src/lib/thumb-schematic.ts'

const colors = {
  C: ['Carbon', '#0c2942'], N: ['Nitrogen', '#00769a'], O: ['Oxygen', '#c4344a'],
  P: ['Phosphorus', '#79429b'], S: ['Sulfur', '#997400'], Cu: ['Copper', '#b36319'], Cl: ['Chlorine', '#387d46'], F: ['Fluorine', '#5f7a00'],
}

function geometry(sdf, cid, formula) {
  const lines = sdf.split(/\r?\n/)
  assert.equal(lines[0].split(' ')[0].trim(), String(cid))
  assert.match(lines[3], /V2000/)
  const n = Number(lines[3].slice(0, 3))
  const m = Number(lines[3].slice(3, 6))
  const atoms = lines.slice(4, 4 + n).map((line, i) => ({
    id: i + 1, x: Number(line.slice(0, 10)), y: -Number(line.slice(10, 20)), element: line.slice(31, 34).trim(),
  })).filter(atom => atom.element !== 'H')
  const counts = Object.fromEntries([...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)]
    .filter(([, e]) => e !== 'H').map(([, e, num]) => [e, Number(num || 1)]))
  for (const [element, count] of Object.entries(counts)) {
    assert(colors[element])
    assert.equal(atoms.filter(a => a.element === element).length, count, String(cid))
  }
  assert(atoms.every(atom => counts[atom.element]))
  const bonds = lines.slice(4 + n, 4 + n + m).map(line => [Number(line.slice(0, 3)), Number(line.slice(3, 6))])
  // Only these two reviewed PubChem records get an N-methyl callout.
  if (cid === 112072 || cid === 10198648) {
    const methyl = atoms.filter(atom => {
      if (atom.element !== 'C') return false
      const adjacent = bonds.filter(edge => edge.includes(atom.id))
        .map(([a, b]) => lines[3 + (a === atom.id ? b : a)].slice(31, 34).trim())
      return adjacent.sort().join('') === 'HHHN'
    })
    assert.equal(methyl.length, 1)
    methyl[0].methyl = true
  }
  const coordination = []
  const start = lines.indexOf('> <PUBCHEM_NONSTANDARDBOND>')
  if (start >= 0) {
    for (let i = start + 1; lines[i]; i++) {
      const [a, b, type] = lines[i].trim().split(/\s+/).map(Number)
      assert.equal(type, 6)
      coordination.push([a, b])
    }
  }
  // Rotate the long axis horizontally. Keep the first heavy atom on the left.
  const mean = key => atoms.reduce((sum, a) => sum + a[key], 0) / atoms.length
  const cx = mean('x')
  const cy = mean('y')
  let cross = 0
  let diff = 0
  for (const { x, y } of atoms) {
    cross += 2 * (x - cx) * (y - cy)
    diff += (x - cx) ** 2 - (y - cy) ** 2
  }
  const angle = Math.atan2(cross, diff) / 2
  const points = atoms.map(({ id, x, y, element, methyl }) => ({
    id, element, methyl,
    x: (x - cx) * Math.cos(angle) + (y - cy) * Math.sin(angle),
    y: (y - cy) * Math.cos(angle) - (x - cx) * Math.sin(angle),
  }))
  return { points, bonds, coordination }
}

function draw({ points, bonds, coordination }, thumb) {
  const bounds = key => {
    const values = points.map(point => point[key])
    const min = Math.min(...values)
    const max = Math.max(...values)
    return { center: (min + max) / 2, size: max - min }
  }
  const x = bounds('x')
  const y = bounds('y')
  const scale = Math.min((thumb ? 82 : 340) / x.size, (thumb ? 82 : 252) / y.size)
  const rotation = points[0].x > 0 ? -scale : scale
  const radius = Math.min(thumb ? 4 : 8, Math.max(thumb ? 0.43 : 1.15, scale * 0.22))
  const positions = new Map()
  let annotation = ''
  const circles = points.map(atom => {
    const u = ((atom.x - x.center) * rotation + (thumb ? 50 : 210)).toFixed(2)
    const v = ((atom.y - y.center) * rotation + (thumb ? 50 : 240)).toFixed(2)
    positions.set(atom.id, u + ' ' + v)
    const copper = atom.element === 'Cu'
    const r = copper ? (thumb ? radius * 1.4 : 16) : radius
    const methyl = !thumb && atom.methyl
    if (!thumb && copper) {
      annotation = `<text x="${u}" y="${v}" dy="5" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="15" font-weight="700">Cu</text>`
    } else if (methyl) {
      annotation = `<g transform="translate(${u} ${v})"><path d="M-11 7L-76 52" stroke="#006964" stroke-dasharray="4 3" stroke-width="2"/><circle r="13" fill="none" stroke="#006964" stroke-width="2"/><rect x="-110" y="37" width="60" height="30" rx="8" fill="#d5f3ea"/><text x="-80" y="58" text-anchor="middle" fill="#005a55" font-size="18" font-weight="700" font-family="Arial, sans-serif">CH₃</text></g>`
    }
    return `<circle cx="${u}" cy="${v}" r="${r.toFixed(2)}" fill="${colors[atom.element][1]}"${methyl ? ' data-methyl="true"' : ''}/>`
  })
  const path = links => links.filter(([i, j]) => positions.has(i) && positions.has(j))
    .map(([i, j]) => 'M' + positions.get(i) + 'L' + positions.get(j)).join('')
  const dashed = coordination.length ? `<path d="${path(coordination)}" stroke="#b36319" stroke-dasharray="3 3" stroke-width="2"/>` : ''
  if (thumb && radius < THUMB_DUST_RADIUS) {
    const placed = [...positions.entries()].map(([id, spot]) => {
      const [x, y] = spot.split(' ').map(Number)
      const atom = points.find(point => point.id === id)
      return { id, x, y, fill: colors[atom.element][1] }
    })
    const lookup = new Map(placed.map((atom, index) => [atom.id, index]))
    const plate = plateSchematic(placed, bonds.map(([a, b]) => [lookup.get(a), lookup.get(b)]).filter(edge => edge[0] >= 0 && edge[1] >= 0))
    if (plate) return schematicMarkup(plate.atoms, plate.bonds, points.length) + annotation
  }
  return `<g data-atoms="${points.length}"><path d="${path(bonds)}" stroke="#486c82" stroke-width="${Math.max(thumb ? 0.3 : 0.85, radius * 0.5).toFixed(2)}"/>${dashed}${circles.join('')}</g>${annotation}`
}

// No PubChem compound exists for these. The V2000 file is drawn from the named
// WHO structure and checked in; see docs/atlas-figures.md.
const pending = {
  enicepatide: { id: 'WHO-INN', label: 'CID pending · SID 518139746', source: 'WHO Recommended INN List 95, p. 71 · CID pending · https://pubchem.ncbi.nlm.nih.gov/substance/518139746' },
}
const slugs = process.argv.includes('--pending') ? Object.keys(pending)
  : process.argv.includes('--monograph-only') ? ['nad-plus']
  : process.argv.includes('--expanded') ? expandedMaps : atlasSlugs
for (const slug of slugs) {
  const record = JSON.parse(readFileSync(`data/compounds/${slug}.json`, 'utf8'))
  const draft = pending[slug]
  const cid = draft ? draft.id : record.pubchemCid.value
  const formula = record.molecularFormula.value
  const model = geometry(readFileSync(join(process.argv[2], (draft ? slug : cid) + '.sdf'), 'utf8'), cid, formula)
  const source = draft ? draft.source : `PubChem CID ${cid} · https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`
  const legend = Object.entries(colors).filter(([e]) => model.points.some(atom => atom.element === e))
    .map(([, [label, color]], i) => `<circle cx="${29 + i * 95}" cy="402" r="4" fill="${color}"/><text x="${39 + i * 95}" y="407" font-size="14">${label}</text>`).join('')
  const note = slug === 'ghk-cu' ? 'Anion map · Neutral mass · Dashed Cu–N contacts' : 'Heavy atoms · Bond order and stereochemistry omitted'
  const thumbNote = note + ' · Thumbnail schematic of the same layout'
  for (const thumb of [false, true]) {
    const w = thumb ? 100 : 420
    const h = thumb ? 100 : 540
    const body = draw(model, thumb)
    const caption = body.includes('data-schematic') ? thumbNote : note
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<title>${record.name} · Molecular map</title>
<metadata>AmericanPeptide.com · Research use only · ${source} · ${caption} · Not to scale</metadata>
<rect width="${w}" height="${h}" fill="#fffcf4"/>
${body}
${thumb ? '' : `<g font-family="Arial, sans-serif" fill="#0c2942">
<g font-size="13" font-weight="700" fill="#006988"><text x="23" y="32">AMERICAN PEPTIDE</text><text x="397" y="32" text-anchor="end">01 / STRUCTURE</text></g>
<path d="M23 47H397M23 424H397M23 479H397" stroke="#81aab9"/>
<text x="23" y="87" font-family="Georgia, serif" font-size="${record.name.length > 16 ? 30 : 36}">${record.name}</text>
${legend}
<text x="23" y="449" font-size="18" font-family="monospace" font-weight="700">${formula}</text>
<text x="397" y="449" text-anchor="end" fill="#006988" font-size="17" font-weight="700">${record.molecularWeight.value} Da</text>
<text x="23" y="469" font-size="13">${note}</text>
<text x="23" y="502" font-size="14" font-weight="700">${draft ? draft.label : 'PubChem CID ' + cid} · Not to scale</text>
<text x="23" y="524" font-size="12" fill="#006988">Research use only · AmericanPeptide.com</text></g>`}
</svg>
`
    writeFileSync(`public${atlasPath(slug)}/${slug}-${thumb ? 'thumb' : 'map'}.svg`, svg)
  }
}
