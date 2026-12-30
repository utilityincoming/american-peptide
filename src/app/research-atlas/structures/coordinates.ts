import { connected, type Entry, type Point, type Trace } from './models'

// Accept one model and one conformer. Include nonstandard peptide residues
// such as AIB, and exclude calcium ions and unrelated heteroatoms.
export function parseTrace(text: string, entry: Entry): Trace {
  if (!text.startsWith('HEADER') || text.slice(62, 66) !== entry.pdb) throw Error('Wrong PDB entry')
  const peptide: Point[] = []
  const receptor: Point[] = []
  for (const line of text.split('\n')) {
    if (line.startsWith('ENDMDL')) break
    if (!/^(ATOM  |HETATM)/.test(line) || line.slice(12, 16).trim() !== 'CA' ||
        line.slice(76, 78).trim() !== 'C' || ![' ', 'A'].includes(line[16])) continue
    const chain = line[21] === 'P' ? peptide : line[21] === 'R' ? receptor : null
    if (!chain) continue
    const fields = [line.slice(30, 38), line.slice(38, 46), line.slice(46, 54), line.slice(22, 26)]
    if (fields.some(v => !v.trim() || !Number.isFinite(Number(v)))) throw Error('Invalid coordinate')
    const point: Point = [+fields[0], +fields[1], +fields[2], +fields[3]]
    if (line[26] !== ' ' || !Number.isInteger(point[3]) || (chain.length && chain[chain.length - 1][3] >= point[3])) {
      throw Error('Ambiguous residue numbering')
    }
    chain.push(point)
  }
  if (peptide.length < 20 || peptide.length > entry.length || receptor.length < 250 || receptor.length > 500) {
    throw Error('Unexpected chain coverage')
  }
  for (const chain of [peptide, receptor]) {
    if (chain.filter((p, i) => i && connected(chain[i - 1], p)).length < chain.length * 0.85) {
      throw Error('Disconnected backbone')
    }
  }
  return { peptide, receptor }
}

export async function readTrace(entry: Entry) {
  for (const url of [
    'https://files.rcsb.org/download/' + entry.pdb + '.pdb',
    'https://www.ebi.ac.uk/pdbe/entry-files/download/pdb' + entry.pdb.toLowerCase() + '.ent',
  ]) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: 'force-cache' })
      if (response.ok) return parseTrace(await response.text(), entry)
    } catch {
      // Try the archive mirror before showing a source-only panel.
    }
  }
  console.warn('No validated trace for ' + entry.pdb)
  return null
}
