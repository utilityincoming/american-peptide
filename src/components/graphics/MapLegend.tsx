import { atoms } from '@/lib/map-summary'

export function MapLegend({ formula }: { formula: string }) {
  const elements = new Set(formula.match(/[A-Z][a-z]?/g))
  return (
    <div className="map-legend flex flex-wrap justify-center gap-x-3 gap-y-1 border-t border-[#cad8d9] bg-[#f4f2e9] px-3 py-3 text-sm text-[#102e4b]">
      {atoms.filter(([symbol]) => elements.has(symbol)).map(([symbol, label, color]) => (
        <span key={symbol} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: `var(--${symbol}, ${color})` }} />{label}</span>
      ))}
    </div>
  )
}
