'use client'

import { lazy, Suspense, type ComponentProps } from 'react'

const MapViewer = lazy(() => import('@/app/research-atlas/MapViewer').then(module => ({ default: module.MapViewer })))

export default function LazyMapViewer(props: ComponentProps<typeof MapViewer>) {
  return (
    <Suspense fallback={<span role="status">Opening map…</span>}>
      <MapViewer {...props} />
    </Suspense>
  )
}
