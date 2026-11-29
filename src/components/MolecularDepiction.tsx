'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Hexagon } from 'lucide-react'

export default function MolecularDepiction({ cid, formula, name }: {
  cid?: number | string
  formula?: string | null
  name: string
}) {
  const [failedCid, setFailedCid] = useState<typeof cid>()
  return (
    <figure className="bench-well isolate grid min-h-44 place-items-center p-3">
      {cid && failedCid !== cid ? (
        <Image
          src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG?image_size=600x600`}
          alt={`PubChem 2D structure of ${name}`}
          width={168}
          height={168}
          className="molecular-depiction h-40 w-40 max-w-full object-contain"
          onError={() => setFailedCid(cid)}
          loading="lazy"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-center text-ink-muted">
          <Hexagon aria-hidden="true" className="h-7 w-7 text-accent" strokeWidth={1.75} />
          {(formula || cid) && <span className="scientific-badge break-all">{formula ?? `CID ${cid}`}</span>}
          <span className="text-xs">2D structure unavailable</span>
        </div>
      )}
    </figure>
  )
}
