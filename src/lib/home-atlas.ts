import type { AtlasSlug } from './atlas-figures'
import { getCompoundRecord } from './compound-records'

// The setting describes a selected publication, never the compound's entire evidence base.
const selections = [
  {
    slug: 'ghk-cu', pmid: '37062921', setting: 'Laboratory',
    mechanism: 'Copper coordination', status: 'Established',
    context: 'The study tested GHK-Cu with hyaluronic acid in fibroblasts and skin samples. It cannot establish a clinical benefit from GHK-Cu alone.',
  },
  {
    slug: 'tesamorelin', pmid: '25038357', setting: 'Human',
    mechanism: 'GHRH receptor activation', status: 'Established',
    context: 'A randomized trial measured visceral and liver fat in people with HIV and abdominal fat accumulation. Results apply to the population studied.',
  },
  {
    slug: 'bpc-157', pmid: '20225319', setting: 'Animal',
    mechanism: 'Repair signaling', status: 'Proposed',
    context: 'A rat study examined ligament healing. It cannot establish human outcomes or confirm the proposed signaling pathways in people.',
  },
  {
    slug: 'epitalon', pmid: '40908429', setting: 'Laboratory',
    mechanism: 'Telomere regulation', status: 'Proposed',
    context: 'Researchers measured telomeres in cultured human cells. The study did not measure lifespan in people.',
  },
  {
    slug: 'ipamorelin', pmid: '10496658', setting: 'Human',
    mechanism: 'Ghrelin receptor activation', status: 'Established',
    context: 'A volunteer study modeled blood concentrations and growth hormone release. A hormone response alone does not establish clinical benefit.',
  },
  {
    slug: 'tb-500', pmid: '38382158', setting: 'Animal + lab',
    mechanism: 'Actin interaction', status: 'Proposed',
    context: 'Researchers measured the fragment and its metabolites in rats and screened wound healing in vitro. Results for full-length thymosin β4 require separate review.',
  },
  {
    slug: 'mots-c', pmid: '36687680', setting: 'Animal',
    mechanism: 'Metabolic signaling', status: 'Proposed',
    context: 'A diabetic rat model examined cardiac injury and signaling. Human cardiovascular benefit remains unproven.',
  },
  {
    slug: 'cjc-1295-with-dac', pmid: '16352683', setting: 'Human',
    mechanism: 'GHRH receptor activation', status: 'Established',
    context: 'The long-acting analog was studied in healthy adults. The paper reports growth hormone and IGF-1 responses.',
  },
  {
    slug: 'cjc-1295-no-dac', pmid: '16352683', setting: 'Related only',
    mechanism: 'GHRH receptor activation', status: 'Proposed',
    context: 'The paper studied long-acting CJC-1295. Its results cannot be assigned to the no-DAC form.',
  },
  {
    slug: 'sermorelin', pmid: '18046908', setting: 'Commentary',
    mechanism: 'GHRH receptor activation', status: 'Established',
    context: 'This article discusses growth hormone insufficiency in adults. It is commentary on the research question and offers no new randomized outcomes.',
  },
] as const satisfies readonly {
  slug: AtlasSlug
  pmid: string
  setting: string
  mechanism: string
  status: 'Established' | 'Proposed'
  context: string
}[]

// Keep the compound index on the server. Only the selected citations cross the client boundary.
export const homeAtlas = selections.map(selection => {
  const record = getCompoundRecord(selection.slug)
  const paper = record?.pmids.items.find(item => item.pmid === selection.pmid)
  if (!record || !paper || !('value' in record.pubchemCid) || !('value' in record.molecularWeight)) {
    throw new Error(`Check homepage sources for ${selection.slug} (PMID ${selection.pmid})`)
  }
  return {
    ...selection, paper, name: record.name, verified: record.lastVerified,
    cid: record.pubchemCid.value, mass: record.molecularWeight.value,
  }
})

export type HomeEntry = typeof homeAtlas[number]
