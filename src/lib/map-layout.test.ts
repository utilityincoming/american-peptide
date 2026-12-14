import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mapBase, mapSlugs } from './map-comparison'
import { mapDifferences, mapLayout } from './map-layout'

it('frames every atom at a common median bond scale without reflecting or stretching the drawing', () => {
  for (const slug of mapSlugs) {
    const svg = readFileSync('public' + mapBase(slug) + '-map.svg', 'utf8')
    const { points, paths, transform, unit, fit } = mapLayout(svg)
    const [tx, ty, angle] = transform.match(/[-.\d]+/g)!.map(Number)
    const cos = Math.cos(angle * Math.PI / 180)
    const sin = Math.sin(angle * Math.PI / 180)
    expect(points.length, slug).toBe(Number(svg.match(/data-atoms="(\d+)"/)![1]))
    expect(paths.some(p => p.contact), slug).toBe(slug === 'ghk-cu')
    expect(fit / unit, slug).toBeGreaterThan(0)
    for (const { x, y } of points) {
      expect(Math.abs(x * cos - y * sin + tx) * fit / unit, slug).toBeLessThan(207)
      expect(Math.abs(y * cos + x * sin + ty) * fit / unit, slug).toBeLessThan(112)
    }
  }
})

it('rejects incomplete assets instead of presenting them as matched maps', () => {
  expect(() => mapLayout('<svg/>')).toThrow()
  expect(() => mapLayout('<g data-atoms="2"></g>')).toThrow()
})

it('matches neighborhoods independent of point order and reverses highlights on swap', () => {
  const read = (slug: string) => mapLayout(readFileSync('public' + mapBase(slug) + '-map.svg', 'utf8'))
  for (const slug of mapSlugs) {
    const map = read(slug)
    expect(mapDifferences([map, { ...map, points: map.points.slice().reverse() }]).map(set => set.size), slug).toEqual([0, 0])
  }
  const a = read('cetrorelix')
  const b = read('ganirelix')
  const marks = mapDifferences([a, b])
  expect(marks).toEqual(mapDifferences([b, a]).reverse())
  for (const [i, map] of [a, b].entries()) {
    expect(marks[i].size).toBeGreaterThan(0)
    expect(marks[i].size).toBeLessThan(map.points.length)
    expect(marks[i].has(map.points.findIndex(point => point.symbol === 'Cl'))).toBe(false)
  }
})

it('limits methyl labels to the nitrogen-bound terminal carbon on the reviewed isomers', () => {
  for (const slug of mapSlugs) {
    const svg = readFileSync('public' + mapBase(slug) + '-map.svg', 'utf8')
    const { points, paths } = mapLayout(svg)
    const methyl = points.filter(point => point.methyl)
    const isomer = slug === 'anserine' || slug === 'balenine'
    expect(methyl, slug).toHaveLength(isomer ? 1 : 0)
    expect(svg.includes('>CH₃</text>'), slug).toBe(isomer)
    expect(svg.includes('>Cu</text>'), slug).toBe(slug === 'ghk-cu')
    if (!isomer) continue
    const { x, y, symbol } = methyl[0]
    expect(symbol).toBe('C')
    const position = x.toFixed(2) + ' ' + y.toFixed(2)
    const neighbors = paths.flatMap(({ d }) => d.split('M').map(edge => edge.split('L'))
      .filter(edge => edge.includes(position)).map(([a, b]) => a === position ? b : a))
    expect(neighbors).toHaveLength(1)
    expect(points.find(p => p.x.toFixed(2) + ' ' + p.y.toFixed(2) === neighbors[0])?.symbol).toBe('N')
  }
})
