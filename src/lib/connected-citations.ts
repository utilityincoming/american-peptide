import type { LibraryEntry } from './research-library'

// Reviewed against protocolSection.referencesModule.references in each
// https://clinicaltrials.gov/api/v2/studies/{nct} record. Only the selected
// publication is mapped. A registry may also list secondary analyses.
export const studies = [
  {
    name: 'STEP 1', pmid: '33567185', nct: 'NCT03548935', year: 2021,
    title: 'Once-Weekly Semaglutide in Adults with Overweight or Obesity',
    compounds: ['semaglutide'], comparator: 'Placebo',
    context: 'Adults with overweight or obesity without diabetes received semaglutide or placebo alongside lifestyle intervention for 68 weeks.',
  },
  {
    name: 'SURMOUNT-5', pmid: '40353578', nct: 'NCT05822830', year: 2025,
    title: 'Tirzepatide as Compared with Semaglutide for the Treatment of Obesity',
    compounds: ['tirzepatide', 'semaglutide'], comparator: 'Head-to-head',
    context: 'This open-label trial directly compared tirzepatide and semaglutide over 72 weeks in adults with obesity without diabetes.',
  },
  {
    name: 'SURMOUNT-1', pmid: '35658024', nct: 'NCT04184622', year: 2022,
    title: 'Tirzepatide Once Weekly for the Treatment of Obesity',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    context: 'Adults with overweight or obesity without diabetes received one of three tirzepatide doses or placebo alongside lifestyle intervention for 72 weeks.',
  },
  {
    name: 'Retatrutide phase 2', pmid: '37366315', nct: 'NCT04881760', year: 2023,
    title: 'Triple-Hormone-Receptor Agonist Retatrutide for Obesity — A Phase 2 Trial',
    compounds: ['retatrutide'], comparator: 'Placebo',
    context: 'This 48-week trial compared retatrutide with placebo in adults with obesity or overweight. The primary weight endpoint was at 24 weeks.',
  },
  {
    name: 'TRIUMPH-4', pmid: '43001755', nct: 'NCT05931367', year: 2026,
    title: 'Retatrutide Once Weekly in Adults with Knee Osteoarthritis Pain and Obesity',
    compounds: ['retatrutide'], comparator: 'Placebo',
    context: 'This 68-week comparison with placebo enrolled adults with knee osteoarthritis pain and obesity or overweight. This registry link covers TRIUMPH-4 only.',
  },
]

export type Study = typeof studies[number]

export function connectedStudy({ kind, value }: Pick<LibraryEntry, 'kind' | 'value'>) {
  return studies.find(s => (kind === 'article' && s.pmid === value) || (kind === 'trial' && s.nct === value))
}

export function savedStudies(entries: LibraryEntry[]) {
  return [...new Set(entries.map(connectedStudy).filter(s => s !== undefined))]
}

export const studyCompounds = [...new Set(studies.flatMap(study => study.compounds))]

// Keep the shared comparison between the two single-compound trials,
// regardless of the order in which the reader saved the records.
export function evidenceMap(entries: LibraryEntry[]) {
  const saved = savedStudies(entries)
  const trials = studies.filter(study => saved.includes(study))
  const compounds = studyCompounds.filter(slug => trials.some(study => study.compounds.includes(slug)))
  return { trials, compounds }
}
