// PDB author chain IDs. Length counts deposited polymer positions, which
// may include terminal groups or omit part of the full ligand sequence.
const incretin = { family: 'Incretins', ligand: 'P', chains: 'R', method: 'Cryo-EM' } as const
const melanocortin = { family: 'Melanocortins', slug: 'melanotan-1', chains: 'R', method: 'Cryo-EM' } as const
const growth = { family: 'Growth hormone', slug: 'somatropin', receptor: 'GHR', ligand: 'A', chains: 'BC', method: 'X-ray' } as const
const sst = { family: 'Somatostatin', slug: 'somatostatin', ligand: 'L', chains: 'R', method: 'Cryo-EM' } as const

export const entries = [
  { ...incretin, slug: 'semaglutide', pdb: '7KI0', receptor: 'GLP-1R', pmid: '34260945', released: '2021-08-04', resolution: '2.50', length: 31 },
  { ...incretin, slug: 'tirzepatide', pdb: '7FIM', receptor: 'GLP-1R', pmid: '35217653', released: '2022-03-02', resolution: '3.40', length: 39 },
  { ...incretin, slug: 'retatrutide', pdb: '8YW3', receptor: 'GLP-1R', pmid: '39019866', released: '2024-09-18', resolution: '2.68', length: 30 },
  { ...incretin, slug: 'tirzepatide', pdb: '7RBT', receptor: 'GIPR', pmid: '35333651', released: '2022-04-13', resolution: '3.08', length: 39 },
  { ...incretin, slug: 'retatrutide', pdb: '8YW4', receptor: 'GIPR', pmid: '39019866', released: '2024-09-18', resolution: '3.26', length: 27 },
  { ...incretin, slug: 'retatrutide', pdb: '8YW5', receptor: 'GCGR', pmid: '39019866', released: '2024-08-07', resolution: '2.84', length: 30 },
  { ...melanocortin, pdb: '7F4H', receptor: 'MC1R', ligand: 'F', pmid: '34453129', released: '2021-09-08', resolution: '2.70', length: 13 },
  { ...melanocortin, pdb: '7PIV', receptor: 'MC4R', ligand: 'P', pmid: '34561620', released: '2021-11-17', resolution: '2.86', length: 15 },
  { ...growth, pdb: '3HHR', pmid: '1549776', released: '1994-04-30', resolution: '2.80', length: 190 },
  { ...growth, pdb: '1HWG', pmid: '8943276', released: '1997-11-19', resolution: '2.50', length: 191 },
  { ...sst, pdb: '7XMR', receptor: 'SSTR2', pmid: '35739238', released: '2022-08-03', resolution: '3.10', length: 14 },
  { ...sst, pdb: '7XMS', receptor: 'SSTR4', pmid: '35739238', released: '2022-08-03', resolution: '2.90', length: 14 },
] as const

export const names = {
  semaglutide: 'Semaglutide', tirzepatide: 'Tirzepatide', retatrutide: 'Retatrutide',
  'melanotan-1': 'Afamelanotide', somatropin: 'Human growth hormone', somatostatin: 'Somatostatin-14',
}

export const comparisons = [
  { family: 'Incretins', pair: ['7KI0', '7FIM'], note: 'Compare semaglutide and tirzepatide at GLP-1R.' },
  { family: 'Melanocortins', pair: ['7F4H', '7PIV'], note: 'Compare afamelanotide (NDP-α-MSH) at MC1R and MC4R.' },
  { family: 'Growth hormone', pair: ['3HHR', '1HWG'], note: 'Two crystal structures show one growth hormone bound to two extracellular receptor domains. Neither includes the membrane or intracellular domains.' },
  { family: 'Somatostatin', pair: ['7XMR', '7XMS'], note: 'Compare somatostatin-14 at SSTR2 and SSTR4. The backbone trace omits the disulfide bridge.' },
] as const

export type Entry = typeof entries[number]
export type Point = [number, number, number, number] // x, y, z (Å), author residue number
export type Trace = {
  peptide: Point[]
  receptor: Point[]
  receptorSplit: number
  receptorNames?: string[] // retained for matching GLP-1R positions even outside the cutoff
  residues: string[]
  contacts: { index: number; residue: string; distance: number }[][]
}

export const path = '/research-atlas/structures'
export const browsePath = path + '/browse'
export const timelinePath = path + '/timeline'

export function selectedPair(search: string) {
  const ids = new URLSearchParams(search).get('ids')?.split(',') ?? []
  // Original compound links resolve to their GLP-1R entries. New links use
  // PDB IDs so the same peptide can appear twice at distinct receptors.
  const [a, b] = [0, 1].map(i => entries.findIndex(e => e.pdb === ids[i] || e.slug === ids[i]))
  return a < 0 || b < 0 || a === b ? [0, 1] : [a, b]
}

export function pairHref(ids: readonly string[]) {
  return path + '?ids=' + ids.join(',')
}

export function connected(a: Point, b: Point) {
  const distance = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  return b[3] === a[3] + 1 && distance >= 2.7 && distance <= 4.5
}
