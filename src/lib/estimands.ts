// TRIUMPH-1 (Phase 3, n=2,339, 80 weeks) as reported under both pre-declared
// estimands. Kept as one table so the two columns can never drift apart — the
// mistake this section exists to teach readers to spot.
export const ESTIMAND_ROWS = [
  { arm: 'Retatrutide 12 mg', efficacy: '−28.3%', regimen: '−25.0%' },
  { arm: 'Retatrutide 9 mg', efficacy: '−25.9%', regimen: '−23.7%' },
  { arm: 'Retatrutide 4 mg', efficacy: '−19.0%', regimen: '−17.6%' },
  { arm: 'Placebo', efficacy: '−2.2%', regimen: '−3.9%' },
]

interface TrialAnalysis {
  trial: string
  outcome: string
  rows: [string, string][]
  pmid: string
  registry: string
}

// STEP 1 reports both modeled treatment differences in the registry. Its
// descriptive in-trial/on-treatment means are not the estimand estimates.
export const analyses: Record<string, TrialAnalysis> = {
  semaglutide: {
    trial: 'STEP 1 · Semaglutide 2.4 mg at 68 weeks',
    outcome: 'Weight change versus placebo (percentage points)',
    rows: [['Hypothetical (trial product)', '−14.42'], ['Treatment policy', '−12.44']],
    pmid: '33567185', registry: 'NCT03548935',
  },
  tirzepatide: {
    trial: 'SURMOUNT-1 · Tirzepatide 15 mg at 72 weeks',
    outcome: 'Mean weight change from baseline',
    rows: [['Efficacy', '−22.5%'], ['Treatment regimen', '−20.9%']],
    pmid: '35658024', registry: 'NCT04184622',
  },
  retatrutide: {
    trial: 'TRIUMPH-1 · Retatrutide 12 mg at 80 weeks',
    outcome: 'Mean weight change from baseline',
    rows: [['Efficacy', ESTIMAND_ROWS[0].efficacy], ['Treatment regimen', ESTIMAND_ROWS[0].regimen]],
    pmid: '42814954', registry: 'NCT05929066',
  },
}

export const interpretation = 'An estimand defines the question a trial is trying to answer. The first row estimates what would happen if participants continued their assigned treatment. The second includes the effects of stopping or changing treatment. Both rows describe the same trial population.'
