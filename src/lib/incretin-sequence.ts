// Keep the catalog independent of the full compound registry and its parser.
import semaglutide from '../../data/compounds/semaglutide.json'
import tirzepatide from '../../data/compounds/tirzepatide.json'
import retatrutide from '../../data/compounds/retatrutide.json'
import enicepatide from '../../data/compounds/enicepatide.json'

const records = [semaglutide, tirzepatide, retatrutide, enicepatide]

export function sequenceLabels(slug: string) {
  const sequence = records.find((record) => record.slug === slug)?.sequence
  const residue = sequence?.modifications.residues.find((item) => typeof item !== 'string')
  if (!sequence || !residue || sequence.value[residue.local - 1] !== 'K') {
    throw new Error('Missing or invalid lysine position for ' + slug)
  }
  const reference = residue.reference ? ' (' + residue.reference + ')' : ' (GLP-1 position not applicable)'
  const { cTerm } = sequence.modifications
  const amide = /\((Ser\d+-NH2)\)/.exec(cTerm)?.[1]
  const end = cTerm.split(' (')[0]
  return {
    annotations: sequence.modifications.residues.filter(item => typeof item === 'string'),
    acylation: residue.acylation,
    backbone: sequence.value,
    lysine: residue.local,
    site: 'Lys' + residue.local + reference + ' acylated',
    linker: residue.acylation.split(' via ')[1],
    cTerm,
    terminal: amide ?? end,
    note: amide ?? 'C-terminal ' + end,
  }
}

export function sequenceGrid(slug: string) {
  const { lysine, site, terminal, annotations, acylation } = sequenceLabels(slug)
  // Only local labels count. Parenthesized GLP-1 reference positions are external.
  const positions = annotations.flatMap(label =>
    Array.from(label.matchAll(/(?:Aib|Arg|at )(\d+)/g), match => Number(match[1])))
  return { lysine, site, terminal, annotations, acylation, positions }
}

export function incretinSequence(slug: string, substitutions: string) {
  const { backbone, site, note } = sequenceLabels(slug)
  return backbone + ' (' + [substitutions, site, note].join('; ') + ')'
}
