import { entries, timelinePath, type Entry } from '../models'

// RCSB entry histories give deposition and public release separately.
// Keep these dates out of the coordinate viewer's payload.
const deposited: Record<Entry['pdb'], string> = {
  '3HHR': '1993-12-30', '1HWG': '1996-11-13', '7KI0': '2020-10-22',
  '7F4H': '2021-06-18', '7RBT': '2021-07-06', '7FIM': '2021-07-31',
  '7PIV': '2021-08-23', '7XMR': '2022-04-26', '7XMS': '2022-04-26',
  '8YW3': '2024-03-29', '8YW4': '2024-03-29', '8YW5': '2024-03-29',
}

type Paper = {
  date: string
  author: string
  journal: string
  title: string
  doi: string
}

// One record per primary citation. Prefer the online publication date
// when supplied by the journal or PubMed, otherwise use the issue date.
export const papers: Record<Entry['pmid'], Paper> = {
  '1549776': {
    date: '1992-01-17', author: 'de Vos', journal: 'Science',
    title: 'Human growth hormone and extracellular domain of its receptor: crystal structure of the complex',
    doi: '10.1126/science.1549776',
  },
  '8943276': {
    date: '1996-12-13', author: 'Sundström', journal: 'Journal of Biological Chemistry',
    title: 'Crystal structure of an antagonist mutant of human growth hormone, G120R, in complex with its receptor at 2.9 Å resolution',
    doi: '10.1074/jbc.271.50.32197',
  },
  '34260945': {
    date: '2021-07-13', author: 'Zhang', journal: 'Cell Reports',
    title: 'Structure and dynamics of semaglutide- and taspoglutide-bound GLP-1R-Gs complexes',
    doi: '10.1016/j.celrep.2021.109374',
  },
  '34453129': {
    date: '2021-08-27', author: 'Ma', journal: 'Cell Research',
    title: 'Structural mechanism of calcium-mediated hormone recognition and Gβ interaction by the human melanocortin-1 receptor',
    doi: '10.1038/s41422-021-00557-y',
  },
  '34561620': {
    date: '2021-09-24', author: 'Heyder', journal: 'Cell Research',
    title: 'Structures of active melanocortin-4 receptor-Gs-protein complexes with NDP-α-MSH and setmelanotide',
    doi: '10.1038/s41422-021-00569-8',
  },
  '35217653': {
    date: '2022-02-25', author: 'F. Zhao', journal: 'Nature Communications',
    title: 'Structural insights into multiplexed pharmacological actions of tirzepatide and peptide 20 at the GIP, GLP-1 or glucagon receptors',
    doi: '10.1038/s41467-022-28683-0',
  },
  '35333651': {
    date: '2022-03-25', author: 'Sun', journal: 'PNAS',
    title: 'Structural determinants of dual incretin receptor agonism by tirzepatide',
    doi: '10.1073/pnas.2116506119',
  },
  '35739238': {
    date: '2022-06-23', author: 'W. Zhao', journal: 'Cell Research',
    title: 'Structural insights into ligand recognition and selectivity of somatostatin receptors',
    doi: '10.1038/s41422-022-00679-x',
  },
  '39019866': {
    date: '2024-07-17', author: 'Li', journal: 'Cell Discovery',
    title: 'Structural insights into the triple agonism at GLP-1R, GIPR and GCGR manifested by retatrutide',
    doi: '10.1038/s41421-024-00700-0',
  },
}

export const records = entries.map(entry => ({
  ...entry, deposited: deposited[entry.pdb], published: papers[entry.pmid].date,
}))
export type Structure = typeof records[number]

export const milestones = {
  published: 'Publication',
  deposited: 'PDB deposit',
  released: 'PDB release',
}
export type Milestone = keyof typeof milestones
export const stages = Object.keys(milestones) as Milestone[]

export function datesFor(record: Structure) {
  return stages.map(stage => ({ stage, date: record[stage], day: Date.parse(record[stage]) / 86400000 }))
    .sort((a, b) => a.day - b.day)
}

export type Filters = { by: Milestone; family: string; receptor: string }

export function timelineHref({ by, family, receptor }: Filters, pdb?: string) {
  const query = new URLSearchParams()
  if (by !== 'published') query.set('by', by)
  if (family) query.set('family', family)
  if (receptor) query.set('receptor', receptor)
  if (pdb) query.set('pdb', pdb)
  return timelinePath + (query.size ? '?' + query : '')
}

export function timelineView(search: string) {
  const params = new URLSearchParams(search)
  const by = stages.find(key => key === params.get('by')) ?? 'published'
  const family = records.find(r => r.family === params.get('family'))?.family ?? ''
  const subset = records.filter(r => !family || r.family === family)
  const receptors = [...new Set(subset.map(r => r.receptor))].sort()
  const receptor = receptors.find(r => r === params.get('receptor')) ?? ''
  const visible = subset.filter(r => !receptor || r.receptor === receptor)
    .sort((a, b) => a[by].localeCompare(b[by]) || a.pdb.localeCompare(b.pdb))
  const selected = visible.find(r => r.pdb === params.get('pdb')?.toUpperCase()) ?? visible[0]
  const groups = new Map<string, Structure[]>()
  for (const record of visible) {
    const key = by === 'published' ? record.pmid : record.pdb
    const group = groups.get(key) ?? []
    group.push(record)
    groups.set(key, group)
  }
  return {
    filters: { by, family, receptor }, receptors, visible, selected,
    groups: [...groups.values()], paperCount: new Set(visible.map(r => r.pmid)).size,
  }
}
