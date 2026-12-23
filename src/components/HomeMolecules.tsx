import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { guidePaths } from '@/lib/comparisons'
import { homeAtlas } from '@/lib/home-atlas'
import { mapEntries, mapEntry } from '@/lib/map-entries'
import { atoms } from '@/lib/map-summary'
import { mapLayout } from '@/lib/map-layout'
import { AtlasGallery } from './HomeAtlas'
import HomeComparison from './HomeComparison'

const colors: Record<string, string> = {
  C: 'var(--atom-c)', N: 'var(--atom-n)', O: 'var(--atom-o)', Cu: 'var(--atom-cu)', S: 'var(--atom-s)',
}

function featuredMap(name: string, path: string) {
  const map = mapLayout(readFileSync(join(process.cwd(), 'public', path + '-thumb.svg'), 'utf8'))
  const drawing = (
    <svg viewBox="0 0 480 280" role="img" aria-label={name + ' heavy atom connectivity'} className="h-full w-full">
      <g transform={`translate(240 140) scale(${map.fit / map.unit}) ${map.transform}`}>
        {map.paths.map(({ d, contact }, index) => (
          <path key={index} d={d} fill="none" stroke={contact ? colors.Cu : 'var(--bond)'} strokeWidth={map.unit * 0.09}
            strokeDasharray={contact ? map.unit * 0.15 : undefined} />
        ))}
        {map.points.map(({ x, y, symbol }, index) => (
          <circle data-element={symbol} key={index} cx={x} cy={y} r={map.unit * 0.18} fill={colors[symbol!]} />
        ))}
      </g>
    </svg>
  )
  const elements = atoms.flatMap(([symbol, label]) => {
    const count = map.points.filter(point => point.symbol === symbol).length
    return count ? [{ symbol, label, count, color: colors[symbol] }] : []
  })
  return { drawing, elements }
}

function galleryEntries() {
  const featured = ['glutathione', 'ghk-cu', 'oxytocin']
  const slugs = [...featured, ...homeAtlas.map(entry => entry.slug).filter(slug => !featured.includes(slug))]
  return slugs.map(slug => {
    const { name, path, mass, cid, formula } = mapEntry(slug)
    const map = featured.includes(slug) ? featuredMap(name, path) : { drawing: null, elements: [] }
    return { name, slug, path, mass, cid, formula, ...map }
  })
}

// Reuse the hero’s server-rendered diagrams. Other selections load a single
// static thumbnail on demand instead of sending the entire atlas as SVG.
export function homeMolecules() {
  const entries = galleryEntries()
  const drawings = new Map(entries.filter(e => e.drawing).map(e => [e.slug, e.drawing]))
  const choices = mapEntries().map(({ name, slug, path, cid, mass }) => ({
    name, slug, path, cid, mass, drawing: drawings.get(slug),
  }))
  return {
    gallery: <AtlasGallery entries={entries} />,
    comparison: <HomeComparison choices={choices} guides={guidePaths} />,
  }
}
