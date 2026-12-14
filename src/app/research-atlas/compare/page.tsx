import { expandedMaps } from '@/lib/atlas-expansion'
import { atlasPath, atlasSlugs, hasAtlasFigures } from '@/lib/atlas-figures'
import { getCompoundRecord } from '@/lib/compound-records'
import { evidenceSnapshot } from '@/lib/evidence-snapshot'
import PairExplorer from './PairExplorer'

export const metadata = { title: 'Compare molecular maps', robots: { index: false, follow: false } }

export default function Page() {
  const entries = [...atlasSlugs, ...expandedMaps].map(slug => {
    const record = getCompoundRecord(slug)!
    const { name, pubchemCid, molecularFormula, molecularWeight } = record
    if (!('value' in pubchemCid && 'value' in molecularFormula && 'value' in molecularWeight)) throw new Error(slug)
    const dir = hasAtlasFigures(slug) ? atlasPath(slug) : '/graphics/atlas'
    return {
      name, slug, path: dir + '/' + slug, mass: molecularWeight.value, formula: molecularFormula.value,
      cid: pubchemCid.value, evidence: evidenceSnapshot(record),
    }
  }).sort((a, b) => a.name.localeCompare(b.name))
  return <PairExplorer entries={entries} />
}
