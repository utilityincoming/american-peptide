import { compounds, phases } from './trials'
import { pushAtlasView } from '../use-atlas-search'

export function changeView(left?: string, right?: string, phase?: string) {
  const url = new URL(window.location.href)
  if (left && right) url.searchParams.set('compare', left + ',' + right)
  else url.searchParams.delete('compare')
  if (phase) url.searchParams.set('phase', phase)
  else url.searchParams.delete('phase')
  pushAtlasView(url.pathname + url.search + url.hash)
}

export default function ComparisonControls({ left, right, phase }: { left: string; right: string; phase: string }) {
  const select = 'min-h-11 min-w-0 rounded-md border border-hairline bg-panel px-1 capitalize sm:px-3'
  return (
    <div className="my-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-y border-hairline py-3 text-sm sm:flex sm:gap-4">
      <select className={select} aria-label="First compound" value={left} onChange={e => changeView(e.target.value, right, phase)}>
        {compounds.map(c => <option key={c} disabled={c === right}>{c}</option>)}
      </select>
      <button type="button" className="min-h-11 cursor-pointer text-accent hover:underline" aria-label="Swap compounds"
        onClick={() => changeView(right, left, phase)}>Swap</button>
      <select className={select} aria-label="Second compound" value={right} onChange={e => changeView(left, e.target.value, phase)}>
        {compounds.map(c => <option key={c} disabled={c === left}>{c}</option>)}
      </select>
      <select className={select + ' col-span-3 sm:ml-auto'} aria-label="Trial phase" value={phase} onChange={e => changeView(left, right, e.target.value)}>
        <option value="">All phases</option>
        {phases.map(p => <option key={p} value={p}>Phase {p}</option>)}
      </select>
    </div>
  )
}
