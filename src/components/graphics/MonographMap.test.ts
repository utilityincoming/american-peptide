import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { mapBase, mapSlugs } from '@/lib/map-comparison'
import { atoms } from '@/lib/map-summary'
import { MonographMap } from './MonographMap'

it.each([...mapSlugs, 'nad-plus'])('renders the %s atom layer and keeps the original download target', slug => {
  const asset = mapBase(slug) + '-map.svg'
  const source = readFileSync('public' + asset, 'utf8')
  const html = renderToStaticMarkup(createElement(MonographMap, { slug }))
  expect(html).toContain('href="' + asset + '"')
  expect(html).not.toContain('<img')
  expect(html).not.toContain('<metadata')
  expect(html).toContain(source.match(/data-atoms="(\d+)"/)![1] + ' heavy atoms')
  for (const [symbol, label, color] of atoms) {
    const count = source.split('</g>')[0].split('fill="' + color + '"').length - 1
    expect(html.split('fill="var(--' + symbol + ')"').length - 1, symbol).toBe(count)
    if (count) expect(html).toContain(label)
  }
  expect(html.includes('>CH₃</text>')).toBe(slug === 'anserine' || slug === 'balenine')
  expect(html.includes('>Cu</text>')).toBe(slug === 'ghk-cu')
  expect(html.includes('stroke-dasharray=')).toBe(slug === 'ghk-cu' || slug === 'anserine' || slug === 'balenine')
})
