'use client'

import dynamic from 'next/dynamic'

function ChartPlaceholder() {
  return <div className="h-[260px]" role="status"><span className="sr-only">Loading chart</span></div>
}

export const HydropathyChart = dynamic(() => import('./PropertyCharts').then((charts) => charts.HydropathyChart), {
  ssr: false,
  loading: ChartPlaceholder,
})

export const ChargeChart = dynamic(() => import('./PropertyCharts').then((charts) => charts.ChargeChart), {
  ssr: false,
  loading: ChartPlaceholder,
})

export const PropertyBars = dynamic(() => import('./PropertyCharts').then((charts) => charts.PropertyBars), {
  ssr: false,
  loading: ChartPlaceholder,
})

export const PhaseDistributionChart = dynamic(() => import('./PropertyCharts').then((charts) => charts.PhaseDistributionChart), {
  ssr: false,
  loading: () => <div className="h-[240px]" role="status"><span className="sr-only">Loading chart</span></div>,
})
