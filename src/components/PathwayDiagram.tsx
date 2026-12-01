import { ArrowRight } from 'lucide-react'
import type { Peptide } from '@/lib/peptides'

// Compact readings of the corresponding catalog mechanisms. Keep concurrent
// receptor targets together so arrows only connect successive events.
const pathways: Record<string, string[]> = {
  'bpc-157': ['VEGFR2', 'Akt', 'eNOS / NO', 'Angiogenesis in repair models'],
  insulin: ['Insulin receptor', 'PI3K / Akt', 'GLUT4 translocation', 'Muscle and fat glucose uptake'],
  glucagon: ['Hepatic glucagon receptor', 'cAMP', 'Hepatic glucose release'],
  tirzepatide: ['GIP + GLP-1 receptor agonism', 'Insulin secretion and satiety'],
  retatrutide: ['GIP + GLP-1 + glucagon receptor agonism', 'Insulin secretion, satiety and energy expenditure'],
  semaglutide: ['GLP-1 receptor agonism', 'Glucose-dependent insulin secretion and appetite suppression'],
  liraglutide: ['GLP-1 receptor agonism', 'Glucose-dependent insulin secretion and appetite reduction'],
}

export default function PathwayDiagram({ peptide }: { peptide: Peptide }) {
  if (!peptide.mechanism) return null
  const bpc = peptide.slug === 'bpc-157'
  const [action, effect] = peptide.mechanism.split(' → ')
  // Preserve qualifiers and parallel targets from the curated mechanism text.
  const nodes = pathways[peptide.slug] ?? (effect ? [action, effect.split('. ')[0]]
    : [peptide.name, action.split(/(?<=\.) (?=[A-Z])/)[0]])
  return <figure className="bench-well mb-4 p-3">
    <figcaption className="mb-2 text-xs font-semibold text-ink-muted">
      {bpc ? 'Proposed tissue-repair signaling · cell and rodent studies · PMID 27847966' : 'Reported mechanism'}
    </figcaption>
    <ol className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      {nodes.map((node, i) => <li key={i} className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        {i > 0 && <ArrowRight aria-hidden="true" className="size-4 shrink-0 rotate-90 text-accent sm:rotate-0" />}
        <span className="rounded-md border border-hairline bg-panel px-3 py-2 text-sm text-ink">{node}</span>
      </li>)}
    </ol>
  </figure>
}
