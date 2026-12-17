'use client'

import SequenceLengthBar, { type Specimen } from './SequenceLengthBar'
import dynamic from 'next/dynamic'
import LocalImage from './LocalImage'
import { useId, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Maximize2, X } from 'lucide-react'
import { formulaParts } from '@/lib/chemical-formula'

// Only live compound searches need the remote image proxy.
const RemoteImage = dynamic(() => import('next/image'))

const PUBCHEM = 'https://pubchem.ncbi.nlm.nih.gov'

export interface StructureProps {
  cid?: number | string | null
  formula?: string | null
  molecularWeight?: number | string | null
  peptide?: Specimen
  inlineOnly?: boolean
  compact?: boolean
  name: string
  id?: string
  formulaEvidence?: ReactNode
  weightEvidence?: ReactNode
  diagram?: ReactNode
  preview?: ReactNode
}

export default function CompoundStructureCard({ peptide, compact, inlineOnly, cid, formula, molecularWeight, name, id, formulaEvidence, weightEvidence, diagram, preview }: StructureProps) {
  const [failedCid, setFailedCid] = useState<typeof cid>()
  const schematic = Boolean(diagram)
  const dialogId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const figure = useRef<HTMLElement>(null)
  const heading = useId()
  const validCid = cid != null && /^[1-9]\d*$/.test(String(cid)) ? cid : null
  const complex = peptide?.components?.length || peptide?.syntheticFeatures?.some(f => /acylation|linker|recombinant|antibody|tissue extract|glycosylated|copper/i.test(f)) || /multi.chain|two.chain|conjugat|chain [AB]:/i.test(peptide?.sequence ?? '')
  const apelin = Number(validCid) === 25078060
  const hasImage = !schematic && (apelin || !complex) && validCid !== null && failedCid !== validCid
  // Catalog pages use pinned images. Live searches can return CIDs outside the catalog.
  const src = apelin ? '/structures/apelin-13.webp'
    : inlineOnly ? `/structures/${validCid}.png`
    : `${PUBCHEM}/rest/pug/compound/cid/${validCid}/PNG?image_size=600x600`
  const mass = typeof molecularWeight === 'number'
    ? molecularWeight.toLocaleString('en-US', { maximumFractionDigits: 6 })
    : molecularWeight?.trim() || null
  const parts = formulaParts(formula?.trim() ?? '')

  function specimen(large = false) {
    if (large && diagram) return diagram
    if (preview) return preview
    if (hasImage) {
      const Image = inlineOnly || apelin ? LocalImage : RemoteImage
      const size = large ? 600 : 256
      return (
        <span className={`inline-flex rounded-md bg-white p-2 ring-1 ring-black/15 ${compact ? 'w-full' : large ? 'max-w-[min(65vh,600px)]' : 'max-w-56'}`}>
          <Image
            src={src}
            alt={apelin ? 'Native Apelin-13 with N-terminal glutamine and a free C-terminal phenylalanine' : `PubChem 2D structure of ${name}`}
            width={size}
            height={size}
            className={`mx-auto aspect-square w-full bg-white object-contain ${compact ? 'h-20' : ''}`}
            // A local image can fail before hydration attaches onError.
            ref={image => {
              if (image?.complete && !image.naturalWidth) setFailedCid(validCid)
            }}
            onError={() => setFailedCid(validCid)}
            loading="lazy"
          />
        </span>
      )
    }

    if (peptide) return <SequenceLengthBar peptide={peptide} />
    const identity = formula || (validCid ? `CID ${validCid}` : 'Formula unavailable')
    return (
      <svg viewBox="0 0 360 160" role="img" aria-label={`Molecular specimen for ${name}: ${identity}, ${mass ? `${mass} grams per mole` : 'mass unavailable'}`}
        className="mx-auto aspect-[360/160] w-full max-w-sm font-scientific">
        <title>{`${name} molecular identity`}</title>
        <desc>{identity}</desc>
        <path aria-hidden="true" d="M20 34V20h14m292 0h14v14M20 126v14h14m292 0h14v-14" fill="none" stroke="var(--gfx-muted)" />
        <path d="M40 102h280" stroke="var(--gfx-grid)" />
        <text x="180" y="79" textAnchor="middle" fill="var(--gfx-ink)" fontSize={Math.min(22, 485 / Math.max(identity.length, 1))}>
          {parts.length > 0 ? parts.map(({ text, subscript }, index) => (
            <tspan key={index} baselineShift={subscript ? 'sub' : 'baseline'} fontSize={subscript ? '75%' : '100%'}>{text}</tspan>
          )) : identity}
        </text>
        <text x="180" y="124" textAnchor="middle" fill="var(--gfx-muted)" fontSize="13">{mass ? `${mass} g/mol` : 'Mass unavailable'}</text>
      </svg>
    )
  }

  if (compact) return <div className="grid gap-2">{specimen()}{hasImage && peptide && <SequenceLengthBar peptide={peptide} />}</div>

  return (
    <figure id={id} ref={figure} tabIndex={-1} className="bench-well scroll-mt-20 overflow-hidden">
      <div className="relative isolate grid min-h-44 place-items-center px-3 py-2">
        {schematic ? <div className="w-full pt-9">{specimen()}</div> : specimen()}
        {(hasImage || (schematic && validCid)) && (
          <button ref={trigger} type="button" className="scientific-badge absolute right-2 top-2 min-h-11 bg-panel text-accent"
            aria-label={`Zoom 2D structure of ${name}`} aria-haspopup="dialog" {...{ commandfor: dialogId, command: 'show-modal' }}
            onClick={event => { event.preventDefault(); dialog.current?.showModal() }}>
            <Maximize2 aria-hidden="true" focusable="false" className="h-3.5 w-3.5" /> Zoom
          </button>
        )}
      </div>
      <figcaption className="border-t border-hairline px-3 py-3">
        <p className="mb-2 text-small font-medium text-ink-muted">{hasImage ? 'PubChem 2D structure' : inlineOnly ? 'Catalog structure summary' : '2D structure unavailable'}</p>
        <dl className="grid gap-2 text-small sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-ink-muted">Molecular formula</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <span className="break-all font-scientific">
                {parts.length ? parts.map(({ text, subscript }, index) => subscript ? <sub key={index}>{text}</sub> : <span key={index}>{text}</span>) : '—'}
              </span>
              {formulaEvidence}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Molecular weight</dt>
            <dd className="flex flex-wrap items-center gap-2"><span className="font-scientific">{mass ? `${mass} g/mol` : '—'}</span>{weightEvidence}</dd>
          </div>
        </dl>
        {validCid && (
          <a href={`${PUBCHEM}/compound/${validCid}`} target="_blank" rel="noopener noreferrer"
            className="scientific-badge mt-3 min-h-11 text-accent underline underline-offset-2" aria-label={`View NIH PubChem compound CID ${validCid}`}>
            CID {validCid} <ArrowUpRight aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
          </a>
        )}
      </figcaption>
      {validCid && (
        <dialog id={dialogId} ref={dialog} aria-labelledby={heading}
          onClose={() => { (trigger.current ?? figure.current)?.focus() }}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,680px)] overflow-auto rounded-md border border-hairline bg-panel p-4 text-ink backdrop:bg-black/65">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h3 className="text-h3 font-semibold" id={heading}>{name} · 2D structure</h3>
            <button type="button" className="scientific-badge min-h-11 shrink-0" {...{ commandfor: dialogId, command: 'close' }} onClick={event => { event.preventDefault(); dialog.current?.close() }}>
              <X aria-hidden="true" focusable="false" className="h-4 w-4" /> Close
            </button>
          </div>
          <div className="bench-well isolate p-2">{specimen(true)}</div>
        </dialog>
      )}
    </figure>
  )
}
