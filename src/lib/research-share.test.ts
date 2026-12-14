import { expect, it } from 'vitest'
import atlas from '@/app/research-atlas/opengraph-image'
import areas from '@/app/research-areas/opengraph-image'
import gallery from '@/app/research-atlas/gallery/opengraph-image'
import maps from '@/app/research-atlas/compare/opengraph-image'

it('renders research share cards at 1200 × 630', async () => {
  for (const draw of [atlas, areas, maps, gallery]) {
    const image = await draw()
    const png = Buffer.from(await image.arrayBuffer())
    expect(png.readUInt32BE(16)).toBe(1200)
    expect(png.readUInt32BE(20)).toBe(630)
  }
}, 30000)
