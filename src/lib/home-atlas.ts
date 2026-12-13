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
  {
    slug: 'semax', pmid: '16996037', setting: 'Animal',
    mechanism: 'Neurotrophin signaling', status: 'Proposed',
    context: 'Researchers studied BDNF and TrkB expression in the rat hippocampus. These measurements cannot establish a cognitive benefit in people.',
  },
  {
    slug: 'selank', pmid: '28293190', setting: 'Laboratory',
    mechanism: 'GABAergic modulation', status: 'Proposed',
    context: 'The study measured gene expression in IMR-32 cells. Changes in these genes do not demonstrate direct binding to GABA receptors.',
  },
  {
    slug: 'dsip', pmid: '16539679', setting: 'Review',
    mechanism: 'Sleep regulation', status: 'Unresolved',
    context: 'This review examines the sleep-factor hypothesis. The authors describe unresolved questions about the peptide’s origin and receptor.',
  },
  {
    slug: 'pt-141', pmid: '31599840', setting: 'Human',
    mechanism: 'Melanocortin receptor activation', status: 'Established',
    context: 'Two phase 3 trials studied bremelanotide in premenopausal women with hypoactive sexual desire disorder. Clinical endpoints cannot isolate the role of a single receptor.',
  },
  {
    slug: 'kpv', pmid: '18061177', setting: 'Animal + lab',
    mechanism: 'Inflammatory signaling', status: 'Proposed',
    context: 'Researchers studied PepT1-mediated uptake in cells and intestinal inflammation in mice. Human efficacy remains uncertain.',
  },
  {
    slug: 'semaglutide', pmid: '28266779', setting: 'Human',
    mechanism: 'GLP-1 receptor activation', status: 'Established',
    context: 'The study measured appetite and energy intake in adults with obesity. These short-term findings cannot establish long-term weight maintenance.',
  },
  {
    slug: 'tirzepatide', pmid: '40353578', setting: 'Human',
    mechanism: 'GIP and GLP-1 receptor activation', status: 'Established',
    context: 'SURMOUNT-5 compared tirzepatide and semaglutide in adults with obesity without diabetes. The findings apply to the doses and population studied.',
  },
  {
    slug: 'retatrutide', pmid: '37366315', setting: 'Human',
    mechanism: 'GIP, GLP-1 and glucagon receptor activation', status: 'Established',
    context: 'This phase 2 trial studied weight change in adults with obesity. Retatrutide remains investigational.',
  },
  {
    slug: 'cagrilintide', pmid: '34798060', setting: 'Human',
    mechanism: 'Amylin and calcitonin receptor activation', status: 'Established',
    context: 'This phase 2 study evaluated cagrilintide alone. Results from trials combining it with semaglutide address a separate question.',
  },
  {
    slug: 'aod-9604', pmid: '41966639', setting: 'Review',
    mechanism: 'Lipid metabolism', status: 'Proposed',
    context: 'This review examines evidence for peptides marketed for sports injuries, including AOD-9604. It provides no new clinical trial results.',
  },
] as const satisfies readonly {
  slug: AtlasSlug
  pmid: string
  setting: string
  mechanism: string
  status: 'Established' | 'Proposed' | 'Unresolved'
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
