import SyringePrecisionSvg from './SyringePrecisionSvg'
import type { BlendResult } from '@/lib/blend'
import { overDeliveryNote } from '@/lib/blend'

export default function BlendDrawVisualizer({ result }: { result: BlendResult }) {
  if (!result.drawMl || !result.doses) return null
  return <figure className="bench-well my-4 p-4 text-sm text-ink tabular-nums">
    <figcaption className="font-semibold">Shared U-100 draw and component delivery</figcaption>
    <SyringePrecisionSvg units={result.units} />
    {result.components.map((c,i) => {
      if (!c.valid) return null
      const scale = Math.max(c.deliveredMcg, c.doseMcg)
      const label = (c.name || 'Component ' + (i+1)) + ' · ' + Number(c.deliveredMcg.toPrecision(6)) + ' mcg delivered / ' + c.doseMcg + ' mcg target'
      return <div key={i} className="my-2">{label}{overDeliveryNote(c.overFraction) && <strong> · Above target by more than 2%</strong>}
        <svg role="img" aria-label={label} viewBox="-1 0 202 14" className="h-4 w-full max-w-sm" preserveAspectRatio="none">
          <title>{label}</title><desc>The filled bar represents delivery. The vertical tick marks the target.</desc>
          <rect x="0" y="4" width={200*c.deliveredMcg/scale} height="6" fill="var(--accent)" />
          <path d={`M${200*c.doseMcg/scale} 0v14`} stroke="var(--ink)" strokeWidth="2" />
        </svg></div>
    })}
  </figure>
}
