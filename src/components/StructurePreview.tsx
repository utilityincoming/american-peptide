import StructureCard, { type StructureProps } from './StructureCard'
import { StructureDiagram, ModificationStrip } from './graphics/StructureDiagram'
import { incretinFor } from '@/lib/incretins'

// Keep the static diagrams on the server. Only zoom and image fallback need JS.
export default function StructurePreview(props: StructureProps) {
  const { name, formula, peptide, molecularWeight } = props
  if (!props.inlineOnly || !incretinFor(name.toLowerCase())) return <StructureCard {...props} />

  const mass = typeof molecularWeight === 'number'
    ? molecularWeight.toLocaleString('en-US', { maximumFractionDigits: 6 })
    : molecularWeight ?? null

  return (
    <StructureCard
      {...props}
      preview={name === 'Retatrutide' ? <ModificationStrip /> : undefined}
      diagram={<StructureDiagram name={name} formula={formula} mass={mass} sequence={peptide?.sequence} />}
    />
  )
}
