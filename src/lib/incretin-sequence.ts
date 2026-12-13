// Keep the catalog independent of the full compound registry and its parser.
import semaglutide from '../../data/compounds/semaglutide.json'
import tirzepatide from '../../data/compounds/tirzepatide.json'
import retatrutide from '../../data/compounds/retatrutide.json'

const records = [semaglutide, tirzepatide, retatrutide]

export function sequenceLabels(slug: string) {
  const sequence = records.find((record) => record.slug === slug)?.sequence
  const residue = sequence?.modifications.residues.find((item) => typeof item !== 'string')
  if (!sequence || !residue || sequence.value[residue.local - 1] !== 'K') {
    throw new Error('Missing or invalid lysine position for ' + slug)
  }
  const reference = residue.reference ? ' (' + residue.reference + ')' : ''
  const { cTerm } = sequence.modifications
  const amide = /\((Ser)(\d+)-NH2\)/.exec(cTerm)
  const end = cTerm.split(' (')[0]
  return {
    backbone: sequence.value,
    lysine: residue.local,
    site: 'Lys' + residue.local + reference + ' acylated',
    linker: residue.acylation.split(' via ')[1],
    terminal: amide ? amide[1] + ' ' + amide[2] + '–NH₂' : end,
    note: amide ? amide[1] + amide[2] + ' amide' : 'C-terminal ' + end,
  }
}

export function incretinSequence(slug: string, substitutions: string) {
  const { backbone, site, note } = sequenceLabels(slug)
  return backbone + ' (' + [substitutions, site, note].join('; ') + ')'
}
