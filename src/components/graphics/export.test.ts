import { expect, it } from 'vitest'
import { portablePaint } from './export'

it('serializes resolved sRGB colors including alpha for standalone graphics', () => {
  expect(portablePaint('color(srgb 0.5 1 0 / 0.2)')).toBe('rgba(128, 255, 0, 0.2)')
  expect(portablePaint('color(srgb 0 0 1)')).toBe('rgb(0, 0, 255)')
  expect(portablePaint('none')).toBe('none')
})
