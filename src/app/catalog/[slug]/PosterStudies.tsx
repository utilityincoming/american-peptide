import type { ReactNode } from 'react'
import { arms, efficacyDifference, featured, interval, placebo, points, sources } from '@/lib/enicepatide'
import { Receptors, WeightChange } from './MolecularPortrait'

// Featured studies with no PubMed record. They stay out of `introductions` and
// `readings`, which feed study comparisons keyed by PMID.
interface PosterStudy {
  intro: { family: string; summary: string; study: string; evidence: string; pmid: string }
  design: string
  subject: string
  methods: string
  finding: string
  limit: string
  details?: string
  citation: string
  caption: string
  regulatory: string
  source: { label: string; href: string }
  policy: { label: string; href: string }
  portrait: { picture: ReactNode; result?: ReactNode; note: string; compareEstimates: boolean }
}

const top = arms[arms.length - 1]
const regimen = top.regimen!

export const posterStudies = new Map<string, PosterStudy>([
  ['enicepatide', {
    intro: { family: featured.family, summary: featured.summary, study: featured.design, evidence: featured.subject, pmid: '' },
    design: featured.design,
    subject: featured.subject,
    methods: featured.methods,
    finding: 'Weight fell in every arm, with larger reductions in higher arms.',
    limit: featured.limit,
    citation: featured.citation,
    caption: 'Fig. 1. Enicepatide, 38 residues with a capped N-terminus and a fatty acid side chain at Lys19',
    regulatory: 'Not FDA-approved. FDA’s statement on unapproved GLP-1 drugs does not name enicepatide, and neither do the five August 2026 warning letters to peptide sellers that we checked.',
    source: featured.source,
    policy: sources.fdaGlp1,
    portrait: {
      picture: <Receptors name="Enicepatide" targets={['GLP-1R', 'GIP-R']} caption={featured.receptorNote} />,
      result: (
        <>
          <span className="portrait-outcomes">
            <span><strong>{points(top.efficacy)}% vs {points(placebo.efficacy)}%</strong> Efficacy estimand, highest arm vs placebo. Difference {points(efficacyDifference.diff)} points (95% CI {interval(efficacyDifference.ci)}).</span>
            <span><strong>{points(regimen.diff)} points</strong> Treatment-regimen estimand, highest arm, placebo-adjusted (95% CI {interval(regimen.ci)}).</span>
          </span>
          <WeightChange weeks={48} analysis="efficacy estimand"
            arms={[...arms.map(arm => [arm.label, arm.efficacy] as [string, number]), ['Placebo', placebo.efficacy]]} />
        </>
      ),
      compareEstimates: true,
      note: 'Among highest-arm participants who reached week 48, 95.7% lost at least 5% of body weight, 87.0% at least 10%, 47.8% at least 20% and 26.1% at least 30%. Labels name trial arms.',
    },
  }],
])
