import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { homeAtlas } from '@/lib/home-atlas'
import { mapEntry } from '@/lib/map-entries'
import { mapLayout } from '@/lib/map-layout'
import { AtlasGallery } from './HomeAtlas'

const colors: Record<string, string> = {
  C: '#f4f8ef', N: '#57dece', O: '#ff886e', Cu: '#ffc07f', S: '#f4d06e',
}

// Reuse the Atlas coordinates and copper contacts. Only the three featured
// structures need the wider, dark-background drawing on the homepage.
function FeaturedMap({ name, path }: { name: string; path: string }) {
  const map = mapLayout(readFileSync(join(process.cwd(), 'public', path + '-thumb.svg'), 'utf8'))
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label={name + ' heavy atom connectivity'} className="h-full w-full">
      <g transform={`translate(240 140) scale(${map.fit / map.unit}) ${map.transform}`}>
        {map.paths.map(({ d, contact }, index) => (
          <path key={index} d={d} fill="none" stroke={contact ? colors.Cu : '#90afc2'} strokeWidth={map.unit * 0.09}
            strokeDasharray={contact ? map.unit * 0.15 : undefined} />
        ))}
        {map.points.map(({ x, y, symbol }, index) => (
          <circle key={index} cx={x} cy={y} r={map.unit * 0.18} fill={colors[symbol!]} />
        ))}
      </g>
    </svg>
  )
}

export default function HomeMolecules() {
  const featured = ['glutathione', 'ghk-cu', 'oxytocin']
  const slugs = [...featured, ...homeAtlas.map(entry => entry.slug).filter(slug => !featured.includes(slug))]
  const entries = slugs.map(slug => {
    const { name, path, mass, cid, formula } = mapEntry(slug)
    return { name, slug, path, mass, cid, formula, drawing: featured.includes(slug) ? <FeaturedMap name={name} path={path} /> : null }
  })
  return <AtlasGallery entries={entries} />
}
