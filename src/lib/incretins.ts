/** Trial arms from the catalog and curated comparisons. Keep study names and
 * durations alongside the estimates so readers can distinguish populations. */
export const incretins = [
  {
    sourceLabel: 'Compare semaglutide sources',
    slug: 'semaglutide', name: 'Semaglutide', receptors: 'GLP-1', status: 'FDA-approved',
    hue: 'green', targets: ['GLP-1R'], strategy: 'treatment-regimen' as const, study: 'STEP-1', weeks: 68, arm: '2.4 mg', change: -14.9, placebo: -2.4,
    trial: 'STEP-1 · −14.9% at 68 weeks',
    title: 'Semaglutide (Ozempic, Wegovy) — Trial data',
    keywords: ['semaglutide structure', 'Ozempic', 'Wegovy', 'STEP-1 results', 'semaglutide vs tirzepatide', 'semaglutide COA'],
  },
  {
    sourceLabel: 'Review tirzepatide source evidence',
    slug: 'tirzepatide', name: 'Tirzepatide', receptors: 'GIP and GLP-1', status: 'FDA-approved',
    hue: 'sky', targets: ['GLP-1R', 'GIP-R'], strategy: 'efficacy' as const, study: 'SURMOUNT-1', weeks: 72, arm: '15 mg', change: -22.5, placebo: -2.4,
    trial: 'SURMOUNT-1 · −22.5% at 72 weeks (15 mg, efficacy estimate)',
    title: 'Tirzepatide (Mounjaro, Zepbound) — Trial data',
    keywords: ['tirzepatide structure', 'Mounjaro', 'Zepbound', 'SURMOUNT-5 results', 'tirzepatide vs retatrutide', 'tirzepatide COA'],
  },
  {
    sourceLabel: 'Check retatrutide sourcing records',
    slug: 'retatrutide', name: 'Retatrutide', receptors: 'GIP, GLP-1 and glucagon', status: 'Investigational · no FDA approval',
    hue: 'pink', targets: ['GLP-1R', 'GIP-R', 'GCGR'], strategy: 'efficacy' as const, study: 'TRIUMPH-4', weeks: 68, arm: '12 mg', change: -28.7, placebo: -2.1,
    trial: 'TRIUMPH-4 · −28.7% at 68 weeks (12 mg, topline efficacy estimate)',
    title: 'Retatrutide (LY3437943) — Trial data',
    keywords: ['retatrutide sequence', 'LY3437943', 'TRIUMPH-4 results', 'retatrutide vs semaglutide', 'retatrutide COA'],
  },
]

export const incretinFor = (slug: string) => incretins.find(item => item.slug === slug)
export const relatedMetabolicSlugs = ['cagrilintide', 'cagrisema', 'survodutide', 'mazdutide']

export const researchLinks: Record<string, [string, string]> = {
  Obesity: ['/research-areas/weight-loss', 'Obesity and metabolic research'],
  MASH: ['/glossary/mash', 'MASH research'],
  'Obstructive sleep apnea': ['/research-areas/weight-loss', 'Obstructive sleep apnea research'],
  'Knee osteoarthritis': ['https://clinicaltrials.gov/study/NCT05931367', 'Knee osteoarthritis research'],
}

export const referenceEndpoints = [
  { label: 'Developer documentation', href: '/developers' },
  { label: 'llms.txt', href: '/llms.txt' },
  { label: 'MCP endpoint · /api/mcp', href: '/developers#mcp' },
]
