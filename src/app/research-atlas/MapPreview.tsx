import { Maximize2 } from 'lucide-react'
import LocalImage from '@/components/LocalImage'
import type { Molecule } from '@/lib/map-summary'

export default function MapPreview({ entry: m, eager, onOpen }: {
  entry: Molecule
  eager: boolean
  onOpen: () => void
}) {
  return (
    <div className="relative border-y border-hairline bg-[#fffcf4] text-[#31546a]">
      <span className="pointer-events-none absolute top-3 left-4 font-mono text-xs">CID {m.cid}</span>
      <button aria-label={'Enlarge ' + m.name + ' map'} className="flex w-full justify-center px-1 pt-8 pb-5 focus-visible:-outline-offset-4" onClick={onOpen}>
        <span className="absolute top-3 right-4 inline-flex items-center gap-1 text-xs font-semibold">
          <Maximize2 size={14} /> Enlarge
        </span>
        <span className="relative block aspect-[420/280] w-full max-w-[344px] overflow-hidden">
          <LocalImage loading={eager ? 'eager' : 'lazy'} src={m.path + '-map.svg'} width={420} height={540} alt={`Molecular map of ${m.name}, PubChem CID ${m.cid}`} className="absolute -top-[35.714%] w-full" />
        </span>
      </button>
      {m.slug === 'ghk-cu' && <span className="pointer-events-none absolute bottom-1 left-4 text-xs">Anion map · Neutral mass</span>}
    </div>
  )
}
