// Rewrite dust-scale thumbnails in place. Full maps are untouched.
import { readFileSync, writeFileSync } from 'node:fs'
import { globSync } from 'node:fs'
import { plateSchematic, schematicMarkup, THUMB_DUST_RADIUS } from '../src/lib/thumb-schematic.ts'

const files = globSync('public/graphics/**/*-thumb.svg')
let changed = 0
for (const file of files) {
  const svg = readFileSync(file, 'utf8')
  if (svg.includes('data-schematic="true"')) continue
  const layer = svg.match(/<g data-atoms="(\d+)">([\s\S]*?)<\/g>/)
  if (!layer) throw new Error(file)
  const circles = [...layer[2].matchAll(/<circle cx="([.\d]+)" cy="([.\d]+)" r="([.\d]+)" fill="(#[a-f0-9]+)"/g)]
  if (!circles.length || Number(circles[0][3]) >= THUMB_DUST_RADIUS) continue
  const atoms = circles.map(circle => ({ x: Number(circle[1]), y: Number(circle[2]), fill: circle[4] }))
  const bonds = [...layer[2].matchAll(/M([.\d]+) ([.\d]+)L([.\d]+) ([.\d]+)/g)].map(edge => {
    const from = atoms.findIndex(atom => atom.x === Number(edge[1]) && atom.y === Number(edge[2]))
    const to = atoms.findIndex(atom => atom.x === Number(edge[3]) && atom.y === Number(edge[4]))
    return [from, to]
  }).filter(([a, b]) => a >= 0 && b >= 0)
  const plate = plateSchematic(atoms, bonds)
  if (!plate) continue
  const markup = schematicMarkup(plate.atoms, plate.bonds, Number(layer[1]))
  const next = svg
    .replace(layer[0], markup)
    .replace(' · Not to scale</metadata>', ' · Thumbnail schematic of the same layout · Not to scale</metadata>')
  writeFileSync(file, next)
  changed++
  console.log(`${file}: ${atoms.length} → ${plate.atoms.length}`)
}
console.log('rewrote', changed)
