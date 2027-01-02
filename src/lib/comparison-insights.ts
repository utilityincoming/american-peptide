import { stages } from './catalog-evidence'
import { getCompoundRecord } from './compound-records'
import { evidenceSnapshot } from './evidence-snapshot'
import { homeAtlas } from './home-atlas'
import { incretinFor } from './incretins'

// Only curated receptor assignments count. A text match can describe an indirect effect.
export function receptorTargets(slug: string) {
  // These have no atlas entry. Sources: Glemway label, section 12.1; PMID 33727283 (pramlintide is amylin-receptor selective); Mol Metab 2026, PMID 41319798 (enicepatide is a dual GLP-1/GIP agonist).
  if (slug === 'cagrisema') return ['GLP-1R', 'Amylin receptor', 'Calcitonin receptor']
  if (slug === 'pramlintide') return ['Amylin receptor']
  if (slug === 'enicepatide') return ['GLP-1R', 'GIP-R']
  const entry = homeAtlas.find(item => item.slug === slug)
  if (!entry || entry.status !== 'Established') return []
  const incretin = incretinFor(slug)
  if (incretin) return incretin.targets
  switch (entry.mechanism) {
    case 'GHRH receptor activation': return ['GHRH receptor']
    case 'Ghrelin receptor activation': return ['GHS-R1a']
    case 'Melanocortin receptor activation': return ['Melanocortin receptors']
    case 'Amylin and calcitonin receptor activation': return ['Amylin receptor', 'Calcitonin receptor']
    default: return []
  }
}

export function comparisonInsights(slugs: string[]) {
  const entries = slugs.map(slug => {
    const record = getCompoundRecord(slug)
    if (!record) throw new Error(`Missing comparison record for ${slug}`)
    return { record, evidence: evidenceSnapshot(record), targets: receptorTargets(slug) }
  })
  const shared = entries[0].targets.filter(target => entries.every(item => item.targets.includes(target)))
  const phases = stages.flatMap(([key, label]) => {
    const names = entries.filter(item => item.evidence.stage === key).map(item => item.record.name)
    return names.length ? [label + ' · ' + names.join(', ')] : []
  })
  const gaps = entries.flatMap(({ record, evidence }) => {
    const missing = []
    if (!evidence.citations) missing.push('PubMed citations')
    if (!evidence.studies) missing.push('registered studies')
    if (evidence.stage === 'unphased') missing.push('trial phase')
    return missing.length ? [record.name + ' · No ' + missing.join(' or ') + ' listed'] : []
  })
  return { entries, shared, phases, gaps }
}
