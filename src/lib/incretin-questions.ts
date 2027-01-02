import { analyses } from './estimands'
import type { incretins } from './incretins'

export interface MonographQuestion {
  q: string
  a: string
  basis?: string
  sources?: { label: string; href: string }[]
}

const brainHealth = {
  label: 'CDC · Cannabis and brain health',
  href: 'https://www.cdc.gov/cannabis/health-effects/brain-health.html',
}
const cbdSafety = {
  label: 'FDA · CBD and drug interactions',
  href: 'https://www.fda.gov/consumers/consumer-updates/what-you-need-know-and-what-were-working-find-out-about-products-containing-cannabis-or-cannabis',
}
const cohort = {
  label: 'Molecular Psychiatry · Observational study',
  href: 'https://doi.org/10.1038/s41380-024-02498-5',
}

export function cognitionQuestions({ slug, name }: typeof incretins[number]): MonographQuestion[] {
  const study = analyses[slug]
  const trial = { label: `${study.trial} · ${study.nct}`, href: `https://clinicaltrials.gov/study/${study.nct}` }
  return [
    {
      q: `Can cannabis and ${slug} improve focus or memory (“brainmaxxing”)?`,
      a: `There is no established cognitive benefit from combining them. Recent cannabis use can impair attention and memory. The weight changes reported in ${study.trial} cannot tell us whether people think more clearly. A useful study would test attention and recall directly, track sleep and cannabis exposure, and measure whether any change lasts after intoxication wears off.`,
      sources: [brainHealth, trial],
    },
    {
      q: `What does research on cannabis use disorder tell us about ${slug}?`,
      a: 'A retrospective study of medical records found fewer new and repeat cannabis use disorder diagnoses among people prescribed semaglutide than among those prescribed other weight or diabetes medications outside the GLP-1 class. Differences between patients could help explain the association. ' +
        (slug === 'semaglutide'
          ? 'The study cannot establish that semaglutide prevents relapse or improves cognition.'
          : `${name} was outside the scope of this comparison. Its effects on cannabis use disorder would need separate testing.`),
      sources: [cohort],
    },
    {
      q: `Is it safe to use CBD with ${slug}?`,
      a: 'The FDA warns that CBD can change how other medicines work. That general warning does not establish a specific interaction or a safe combination with ' + slug + '. ' +
        (slug === 'retatrutide'
          ? 'Retatrutide remains investigational. Trial participants should discuss cannabis and CBD products with their study team.'
          : 'A pharmacist or prescriber can review the specific product and other medicines involved.'),
      sources: [cbdSafety],
    },
  ]
}
