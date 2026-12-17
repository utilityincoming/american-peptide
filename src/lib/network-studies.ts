// ClinicalTrials.gov start and primary completion dates retain registry precision.
// compounds lists only mapped monographs. The arm description covers the full comparison.
export const networkStudies = [
  {
    name: 'ACTIVE', nct: 'NCT01343004', pmid: '27533157', phase: '3', area: 'Bone health',
    title: 'Effect of Abaloparatide vs Placebo on New Vertebral Fractures in Postmenopausal Women With Osteoporosis: A Randomized Clinical Trial',
    journal: 'JAMA', year: 2016, start: '2011-04', primary: '2014-10',
    compounds: ['teriparatide'], comparator: 'Placebo and open-label teriparatide',
    arms: 'Abaloparatide versus placebo, with an open-label teriparatide arm',
    context: 'Postmenopausal women with osteoporosis and elevated fracture risk.',
    endpoint: 'New vertebral fractures over 18 months.',
    limitation: 'The primary comparison was abaloparatide versus placebo. Teriparatide was an open-label reference arm.',
  },
  {
    name: 'VERO', nct: 'NCT01709110', pmid: '29129436', phase: '4', area: 'Bone health',
    title: 'Effects of teriparatide and risedronate on new fractures in post-menopausal women with severe osteoporosis (VERO): a multicentre, double-blind, double-dummy, randomised controlled trial',
    journal: 'Lancet', year: 2018, start: '2012-10', primary: '2016-07',
    compounds: ['teriparatide'], comparator: 'Risedronate',
    arms: 'Teriparatide versus risedronate',
    context: 'Postmenopausal women with severe osteoporosis and existing vertebral fractures.',
    endpoint: 'Proportion with new vertebral fractures over 24 months.',
    limitation: 'VERO used an active comparator and longer follow-up than ACTIVE. The trial populations also differed in fracture history.',
  },
  {
    name: 'CLARINET', nct: 'NCT00353496', pmid: '25014687', phase: '3', area: 'Neuroendocrine tumors',
    title: 'Lanreotide in metastatic enteropancreatic neuroendocrine tumors',
    journal: 'New England Journal of Medicine', year: 2014, start: '2006-06', primary: '2013-04',
    compounds: ['lanreotide'], comparator: 'Placebo',
    arms: 'Lanreotide versus placebo',
    context: 'Adults with advanced, nonfunctioning, somatostatin receptor–positive enteropancreatic neuroendocrine tumors.',
    endpoint: 'Progression-free survival.',
    limitation: 'Most participants had stable disease before enrollment. NETTER-1 required progressive disease.',
  },
  {
    name: 'NETTER-1', nct: 'NCT01578239', pmid: '28076709', phase: '3', area: 'Neuroendocrine tumors',
    title: 'Phase 3 Trial of (177)Lu-Dotatate for Midgut Neuroendocrine Tumors',
    journal: 'New England Journal of Medicine', year: 2017, start: '2012-09-06', primary: '2015-07-31',
    compounds: ['octreotide'], comparator: 'High-dose octreotide',
    arms: 'Lutetium-177 dotatate plus octreotide versus high-dose octreotide',
    context: 'Adults with progressive, somatostatin receptor–positive midgut neuroendocrine tumors.',
    endpoint: 'Progression-free survival.',
    limitation: 'Both groups received octreotide. This study cannot isolate the effect of octreotide alone or compare it with lanreotide.',
  },
]

export const networkPath = '/research-atlas/network'
export const networkHref = (nct: string) => networkPath + '?trial=' + nct
