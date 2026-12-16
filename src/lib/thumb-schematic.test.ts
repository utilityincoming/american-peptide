import { expect, it } from 'vitest'
import { plateSchematic, SCHEMATIC_GAP } from './thumb-schematic'

it('thins a crowded chain and keeps its ends', () => {
  const atoms = Array.from({ length: 40 }, (_, index) => ({
    x: index * 2,
    y: index % 2 === 0 ? 0 : 1.2,
    fill: index % 7 === 0 ? '#c4344a' : '#0c2942',
  }))
  const bonds = atoms.slice(1).map((_, index) => [index, index + 1] as [number, number])
  const plate = plateSchematic(atoms, bonds)
  expect(plate).not.toBeNull()
  expect(plate!.atoms.length).toBeLessThan(atoms.length / 2)
  expect(plate!.atoms[0]).toMatchObject({ x: 0, fill: '#c4344a' })
  expect(plate!.atoms.at(-1)!.x).toBeGreaterThan(70)
  for (let i = 1; i < plate!.atoms.length; i++) {
    const a = plate!.atoms[i - 1]
    const b = plate!.atoms[i]
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(SCHEMATIC_GAP - 0.01)
  }
  expect(plate!.bonds.length).toBeGreaterThan(0)
  expect(plate!.bonds.length).toBeLessThan(plate!.atoms.length)
})

it('leaves a short plate alone', () => {
  const atoms = Array.from({ length: 8 }, (_, index) => ({ x: index * 8, y: 0, fill: '#0c2942' }))
  expect(plateSchematic(atoms, [])).toBeNull()
})
