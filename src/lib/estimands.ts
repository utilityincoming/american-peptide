import type { incretins } from './incretins'

// TRIUMPH-1 (Phase 3, n=2,339, 80 weeks) as reported under both pre-declared
// estimands. Kept as one table so the two columns can never drift apart — the
// mistake this section exists to teach readers to spot.
export const ESTIMAND_ROWS = [
  { arm: 'Retatrutide 12 mg', efficacy: '−28.3%', regimen: '−25.0%' },
  { arm: 'Retatrutide 9 mg', efficacy: '−25.9%', regimen: '−23.7%' },
  { arm: 'Retatrutide 4 mg', efficacy: '−19.0%', regimen: '−17.6%' },
  { arm: 'Placebo', efficacy: '−2.2%', regimen: '−3.9%' },
]

export const strategyLabels = {
  efficacy: 'Efficacy estimand',
  'treatment-regimen': 'Treatment-regimen estimand',
} as const

export interface TrialAnalysis {
  trial: string
  dose: string
  weeks: number
  participants: number
  featuredAnalysis: 'treatment-policy' | 'treatment-regimen'
  pmid: string
  nct: string
  unit: 'mean change from baseline'
  // Each estimate needs the placebo mean from the same analysis.
  rows: [
    { strategy: 'efficacy', value: number, placebo: number },
    { strategy: 'treatment-regimen', value: number, placebo: number },
  ]
}

export const supplementalResults: Record<string, { label: string; href: string }> = {
  NCT03548935: { label: 'Both STEP 1 estimates', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8089593/' },
}

export const estimandHeading = 'Two ways to read the same trial'

export const analyses: Record<string, TrialAnalysis> = {
  semaglutide: {
    trial: 'STEP 1', dose: '2.4 mg', weeks: 68, pmid: '33567185', nct: 'NCT03548935',
    participants: 1961, featuredAnalysis: 'treatment-policy',
    unit: 'mean change from baseline',
    // Trial product and treatment policy arm means, reported together in PMC8089593.
    rows: [{ strategy: 'efficacy', value: -16.9, placebo: -2.4 }, { strategy: 'treatment-regimen', value: -14.9, placebo: -2.4 }],
  },
  tirzepatide: {
    trial: 'SURMOUNT-1', dose: '15 mg', weeks: 72, pmid: '35658024', nct: 'NCT04184622',
    participants: 2539, featuredAnalysis: 'treatment-regimen',
    unit: 'mean change from baseline',
    rows: [{ strategy: 'efficacy', value: -22.5, placebo: -2.4 }, { strategy: 'treatment-regimen', value: -20.9, placebo: -3.1 }],
  },
  retatrutide: {
    trial: 'TRIUMPH-4', dose: '12 mg', weeks: 68, pmid: '43001755', nct: 'NCT05931367',
    participants: 445, featuredAnalysis: 'treatment-policy',
    unit: 'mean change from baseline',
    rows: [{ strategy: 'efficacy', value: -28.7, placebo: -2.1 }, { strategy: 'treatment-regimen', value: -23.7, placebo: -4.6 }],
  },
}

export type TrialCompound = typeof incretins[number]

export function trialCaption(study: TrialAnalysis) {
  return study.trial + ' · ' + study.dose + ' · ' + study.weeks + ' weeks'
}

// The three-panel chart shows one placebo bar, labelled with its analysis.
export function trialRows(compound: TrialCompound) {
  return [
    ...analyses[compound.slug].rows.map(({ strategy, value }) => ({ label: strategyLabels[strategy], value })),
    { label: 'Placebo (' + compound.strategy + ')', value: compound.placebo },
  ]
}

export const percent = (value: number) => (value < 0 ? '−' : value > 0 ? '+' : '') + Math.abs(value).toFixed(1) + '%'
