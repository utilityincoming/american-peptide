import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mapBase, mapSlugs } from './map-comparison'
import { mapLayout } from './map-layout'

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
