import type { LibraryEntry } from './research-library'

// Reviewed against protocolSection.referencesModule.references in each
// https://clinicaltrials.gov/api/v2/studies/{nct} record. Only the selected
// publication is mapped. A registry may also list secondary analyses.
export const studies = [
  {
    name: 'STEP 1', pmid: '33567185', nct: 'NCT03548935', year: 2021,
    title: 'Once-Weekly Semaglutide in Adults with Overweight or Obesity',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'This population excluded diabetes. Compare treatments directly using SURMOUNT-5.',
    context: 'Adults with overweight or obesity without diabetes received semaglutide or placebo alongside lifestyle intervention for 68 weeks.',
  },
  {
    name: 'STEP 2', pmid: '33667417', nct: 'NCT03552757', year: 2021,
    title: 'Semaglutide 2.4 mg once a week in adults with overweight or obesity, and type 2 diabetes (STEP 2): a randomised, double-blind, double-dummy, placebo-controlled, phase 3 trial',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'Lancet',
    limitation: 'Both semaglutide doses were studied alongside lifestyle intervention.',
    context: 'STEP 2 assessed weight change in adults with overweight or obesity and type 2 diabetes.',
  },
  {
    name: 'STEP 3', pmid: '33625476', nct: 'NCT03611582', year: 2021,
    title: 'Effect of Subcutaneous Semaglutide vs Placebo as an Adjunct to Intensive Behavioral Therapy on Body Weight in Adults With Overweight or Obesity: The STEP 3 Randomized Clinical Trial',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'JAMA',
    limitation: 'Both groups received intensive behavioral therapy, which limits comparisons with less intensive programs.',
    context: 'STEP 3 compared semaglutide with placebo alongside intensive behavioral therapy.',
  },
  {
    name: 'SELECT', pmid: '37952131', nct: 'NCT03574597', year: 2023,
    title: 'Semaglutide and Cardiovascular Outcomes in Obesity without Diabetes',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Cardiovascular', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'These results concern secondary prevention in people with existing cardiovascular disease.',
    secondary: { pmid: '38796653', label: 'Long-term kidney outcomes' },
    context: 'SELECT evaluated major cardiovascular events in adults with established cardiovascular disease and overweight or obesity without diabetes.',
  },
  {
    name: 'FLOW', pmid: '38785209', nct: 'NCT03819153', year: 2024,
    title: 'Effects of Semaglutide on Chronic Kidney Disease in Patients with Type 2 Diabetes',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Kidney', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'The primary composite included cardiovascular death as well as kidney events.',
    context: 'FLOW studied kidney outcomes in people with type 2 diabetes and chronic kidney disease.',
  },
  {
    name: 'SURMOUNT-5', pmid: '40353578', nct: 'NCT05822830', year: 2025,
    title: 'Tirzepatide as Compared with Semaglutide for the Treatment of Obesity',
    compounds: ['tirzepatide', 'semaglutide'], comparator: 'Head-to-head',
    area: 'Weight', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'Check the trial doses and estimand before interpreting the difference in weight change.',
    context: 'This open-label trial directly compared tirzepatide and semaglutide over 72 weeks in adults with obesity without diabetes.',
  },
  {
    name: 'SURPASS-2', pmid: '34170647', nct: 'NCT03987919', year: 2021,
    title: 'Tirzepatide versus Semaglutide Once Weekly in Patients with Type 2 Diabetes',
    compounds: ['tirzepatide', 'semaglutide'], comparator: 'Head-to-head',
    area: 'Diabetes', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'The primary endpoint was HbA1c change. The comparator was semaglutide 1 mg.',
    context: 'SURPASS-2 compared tirzepatide with semaglutide in adults with type 2 diabetes taking metformin.',
  },
  {
    name: 'SURMOUNT-1', pmid: '35658024', nct: 'NCT04184622', year: 2022,
    title: 'Tirzepatide Once Weekly for the Treatment of Obesity',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'STEP 1 enrolled a separate population. See SURMOUNT-5 for a direct comparison.',
    context: 'Adults with overweight or obesity without diabetes received one of three tirzepatide doses or placebo alongside lifestyle intervention for 72 weeks.',
  },
  {
    name: 'SURMOUNT-2', pmid: '37385275', nct: 'NCT04657003', year: 2023,
    title: 'Tirzepatide once weekly for the treatment of obesity in people with type 2 diabetes (SURMOUNT-2): a double-blind, randomised, multicentre, placebo-controlled, phase 3 trial',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'Lancet',
    limitation: 'Diabetes status differs from SURMOUNT-1 and can affect cross-trial comparisons.',
    context: 'SURMOUNT-2 studied tirzepatide and placebo in people with overweight or obesity and type 2 diabetes.',
  },
  {
    name: 'SUMMIT', pmid: '39555826', nct: 'NCT04847557', year: 2025,
    title: 'Tirzepatide for Heart Failure with Preserved Ejection Fraction and Obesity',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    area: 'Cardiovascular', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'The population had preserved ejection fraction. Other heart failure phenotypes require separate evidence.',
    secondary: { pmid: '39551891', label: 'Circulatory overload and end-organ damage' },
    context: 'SUMMIT studied tirzepatide in people with obesity and heart failure with preserved ejection fraction.',
  },
  {
    name: 'Retatrutide phase 2', pmid: '37366315', nct: 'NCT04881760', year: 2023,
    title: 'Triple-Hormone-Receptor Agonist Retatrutide for Obesity — A Phase 2 Trial',
    compounds: ['retatrutide'], comparator: 'Placebo',
    area: 'Weight', phase: '2', journal: 'New England Journal of Medicine',
    limitation: 'The primary endpoint was measured at week 24. Week 48 was a secondary time point.',
    context: 'This 48-week trial compared retatrutide with placebo in adults with obesity or overweight. The primary weight endpoint was at 24 weeks.',
  },
  {
    name: 'Retatrutide T2D', pmid: '37385280', nct: 'NCT04867785', year: 2023,
    title: 'Retatrutide, a GIP, GLP-1 and glucagon receptor agonist, for people with type 2 diabetes: a randomised, double-blind, placebo and active-controlled, parallel-group, phase 2 trial conducted in the USA',
    compounds: ['retatrutide'], comparator: 'Placebo and dulaglutide',
    area: 'Diabetes', phase: '2', journal: 'Lancet',
    limitation: 'The primary endpoint was HbA1c change. Neither semaglutide nor tirzepatide was a comparator.',
    context: 'This phase 2 trial evaluated retatrutide in adults with type 2 diabetes. The control groups received placebo or dulaglutide.',
  },
  {
    name: 'TRIUMPH-4', pmid: '43001755', nct: 'NCT05931367', year: 2026,
    title: 'Retatrutide Once Weekly in Adults with Knee Osteoarthritis Pain and Obesity',
    compounds: ['retatrutide'], comparator: 'Placebo',
    area: 'Joint pain', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'The knee osteoarthritis eligibility criteria limit generalization to broader obesity populations.',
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
export type StudyFilters = { compound: string; area: string; phase: string }

export function matchesStudy(study: Study, filters: StudyFilters) {
  return (!filters.compound || study.compounds.includes(filters.compound)) &&
    (!filters.area || study.area === filters.area) &&
    (!filters.phase || study.phase === filters.phase)
}

export function evidenceMap(entries: LibraryEntry[], filters?: StudyFilters) {
  const saved = savedStudies(entries)
  const trials = studies.filter(study => saved.includes(study) && (!filters || matchesStudy(study, filters)))
  const compounds = studyCompounds.filter(slug => trials.some(study => study.compounds.includes(slug)))
  return { trials, compounds }
}
