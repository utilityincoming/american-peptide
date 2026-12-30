import { connected, type Entry, type Point, type Trace } from './models'

// Accept one model and one conformer. Include nonstandard peptide residues
// such as AIB, and exclude calcium ions and unrelated heteroatoms.
export function parseTrace(text: string, entry: Entry): Trace {
  if (!text.startsWith('HEADER') || text.slice(62, 66) !== entry.pdb) throw Error('Wrong PDB entry')
  const atoms = new Map<string, Point[]>()
  const names = new Map<string, string>()
  const peptide: Point[] = []
  const partners = Array.from(entry.chains, () => [] as Point[])
  for (const line of text.split('\n')) {
    if (line.startsWith('ENDMDL')) break
    if (!/^(ATOM  |HETATM)/.test(line) || ![' ', 'A'].includes(line[16])) continue
    const element = line.slice(76, 78).trim()
    if (!element || ['H', 'D'].includes(element) || line[26] !== ' ' || Number(line.slice(54, 60)) <= 0) continue
    const chain = line[21] === entry.ligand ? peptide : partners[entry.chains.indexOf(line[21])]
    if (!chain) continue
    const fields = [line.slice(30, 38), line.slice(38, 46), line.slice(46, 54), line.slice(22, 26)]
    if (fields.some(v => !v.trim() || !Number.isFinite(Number(v)))) throw Error('Invalid coordinate')
    const point: Point = [+fields[0], +fields[1], +fields[2], +fields[3]]
    const name = line.slice(17, 20).trim()
    const key = line[21] + point[3]
    const atomKey = key + ':' + name
    const group = atoms.get(atomKey) ?? []
    group.push(point)
    atoms.set(atomKey, group)
    if (line.slice(12, 16).trim() !== 'CA' || element !== 'C') continue
    names.set(key, name)
    if (!Number.isInteger(point[3]) || (chain.length && chain[chain.length - 1][3] >= point[3])) {
      throw Error('Ambiguous residue numbering')
    }
    chain.push(point)
  }
  const minLigand = entry.family === 'Incretins' ? 20 : Math.ceil(entry.length * 0.6)
  const minReceptor = entry.receptor === 'GHR' ? 150 : 250
  if (peptide.length < minLigand || peptide.length > entry.length ||
      partners.some(chain => chain.length < minReceptor || chain.length > 500)) {
    throw Error('Unexpected chain coverage')
  }
  for (const chain of [peptide, ...partners]) {
    if (chain.filter((p, i) => i && connected(chain[i - 1], p)).length < chain.length * 0.85) {
      throw Error('Disconnected backbone')
    }
  }
  // Only atom groups with a validated alpha carbon can participate.
  // Send residue-level minima to the browser, not the full atom tables.
  function group(chain: string, p: Point) {
    const key = chain + p[3]
    const name = names.get(key)!
    return { name, points: atoms.get(key + ':' + name)! }
  }
  // Different receptor chains can reuse residue numbers. Preserve identity
  // through the distance calculation and never join their rendered traces.
  const receptor = partners.flat()
  const targets = partners.flatMap((chain, i) => chain.map(p => group(entry.chains[i], p)))
  const residues = peptide.map(p => group(entry.ligand, p))
  const contacts = residues.map(source => targets.flatMap((target, index) => {
    let min = Infinity
    for (const a of source.points) for (const b of target.points) {
      const d2 = (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2
      if (d2 < min) min = d2
    }
    return min <= 16 ? [{ index, residue: target.name, distance: Number(Math.sqrt(min).toFixed(2)) }] : []
  }).sort((a, b) => a.distance - b.distance))
  return {
    peptide, receptor, receptorSplit: partners[0].length, residues: residues.map(r => r.name), contacts,
    ...(entry.receptor === 'GLP-1R' && { receptorNames: targets.map(r => r.name) }),
  }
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
