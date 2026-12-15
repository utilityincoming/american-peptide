import { memo } from 'react'
import { MapGraph } from '@/components/graphics/MapGraph'
import { loadMap, mapDifferences } from '@/lib/map-layout'

const Graph = memo(MapGraph)

export async function loadPair(left: string, right: string, signal: AbortSignal) {
  const maps = await Promise.all([loadMap(left, signal), loadMap(right, signal)])
  return { Graph, maps, differences: mapDifferences(maps) }
}
