import { entries, pairHref, type Trace } from './models'

// Only these three deposits share the GLP-1R chain R numbering used here.
// Do not match positions by array index, or across receptor families.
export const deposits = ['7KI0', '7FIM', '8YW3'].map(id =>
  entries.find(e => e.pdb === id && e.receptor === 'GLP-1R' && e.chains === 'R')!)

export type SiteCell = {
  index: number
  hits: { ligand: number; distance: number }[]
}

export type Site = {
  id: string
  label: string
  cells: (SiteCell | null)[]
  group: 'three' | 'two' | 'one' | 'incomplete'
}

export function fingerprint(models: { pdb: string; trace: Trace | null }[]): Site[] {
  const positions = new Map<string, { number: number; label: string }>()
  const columns = deposits.map(entry => {
    const trace = models.find(m => m.pdb === entry.pdb)?.trace
    const lookup = new Map<string, SiteCell>()
    if (!trace?.receptorNames) return lookup
    const keys = trace.receptor.map((point, index) => {
      const name = trace.receptorNames?.[index]
      if (!name) return
      const id = name + '-' + point[3]
      lookup.set(id, { index, hits: [] })
      return id
    })
    trace.contacts.forEach((contacts, ligand) => {
      for (const { index, residue, distance } of contacts) {
        const id = keys[index]
        if (!id) continue
        const number = trace.receptor[index][3]
        positions.set(id, { number, label: residue + ' ' + number })
        lookup.get(id)!.hits.push({ ligand, distance })
      }
    })
    for (const cell of lookup.values()) cell.hits.sort((a, b) => a.distance - b.distance)
    return lookup
  })

  return [...positions].sort((a, b) => a[1].number - b[1].number).map<Site>(([id, { label }]) => {
    const cells = columns.map(column => column.get(id) ?? null)
    const count = cells.filter(cell => cell?.hits.length).length
    const group = cells.includes(null) ? 'incomplete' : count === 3 ? 'three' : count === 2 ? 'two' : 'one'
    return { id, label, cells, group }
  })
}

export function cellFor(site: Site, pdb: string) {
  return site.cells[deposits.findIndex(d => d.pdb === pdb)]
}

// Keep a visible model in its lane. A third model replaces B only.
export function siteHref(ids: string[], pdb: string, site: Site) {
  return pairHref(ids.includes(pdb) ? ids : [ids[0], pdb]) + '&site=' + site.id
}
