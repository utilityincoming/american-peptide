import { networkTrials } from './network-studies'
import type { LibraryEntry } from './research-library'

// Reviewed against protocolSection.referencesModule.references in each
// https://clinicaltrials.gov/api/v2/studies/{nct} record. Only the selected
// publication is mapped. A registry may also list secondary analyses.
export const incretinStudies = [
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
    context: 'Adults with overweight or obesity without diabetes received intensive behavioral therapy with semaglutide or placebo.',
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
    context: 'This 68-week comparison with placebo enrolled adults with knee osteoarthritis pain and obesity or overweight. The paper also reports a TRIUMPH-1 subgroup. The dates and endpoints here cover TRIUMPH-4 only.',
  },
  {
    name: 'STEP 4', pmid: '33755728', nct: 'NCT03548987', year: 2021,
    title: 'Effect of Continued Weekly Subcutaneous Semaglutide vs Placebo on Weight Loss Maintenance in Adults With Overweight or Obesity: The STEP 4 Randomized Clinical Trial',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'JAMA',
    limitation: 'Randomization followed initial treatment, so the trial addresses maintenance among participants who tolerated the run-in.',
    context: 'Adults with overweight or obesity who reached the target semaglutide dose during a 20-week run-in.',
  },
  {
    name: 'STEP 5', pmid: '36216945', nct: 'NCT03693430', year: 2022,
    title: 'Two-year effects of semaglutide in adults with overweight or obesity: the STEP 5 trial',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'Nature Medicine',
    limitation: 'The two-year comparison tracks outcomes during treatment. It cannot establish durability after withdrawal.',
    context: 'Adults with overweight or obesity without diabetes who received behavioral support.',
  },
  {
    name: 'STEP 8', pmid: '35015037', nct: 'NCT04074161', year: 2022,
    title: 'Effect of Weekly Subcutaneous Semaglutide vs Daily Liraglutide on Body Weight in Adults With Overweight or Obesity Without Diabetes: The STEP 8 Randomized Clinical Trial',
    compounds: ['semaglutide'], comparator: 'Liraglutide',
    area: 'Weight', phase: '3', journal: 'JAMA',
    limitation: 'The active treatments differed in dosing frequency and participants knew which active drug they received.',
    context: 'Adults with overweight or obesity without diabetes receiving lifestyle counseling.',
  },
  {
    name: 'STEP TEENS', pmid: '36322838', nct: 'NCT04102189', year: 2022,
    title: 'Once-Weekly Semaglutide in Adolescents with Obesity',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'Growth affects body mass index. This adolescent endpoint differs from weight change in adult trials.',
    context: 'Adolescents aged 12 to under 18 with obesity or overweight and a weight-related condition.',
  },
  {
    name: 'STEP-HFpEF', pmid: '37622681', nct: 'NCT04788511', year: 2023,
    title: 'Semaglutide in Patients with Heart Failure with Preserved Ejection Fraction and Obesity',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Cardiovascular', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'The symptom score and weight endpoints cannot establish a survival benefit.',
    context: 'Adults with obesity and heart failure with preserved ejection fraction, without diabetes.',
  },
  {
    name: 'STEP-HFpEF DM', pmid: '38587233', nct: 'NCT04916470', year: 2024,
    title: 'Semaglutide in Patients with Obesity-Related Heart Failure and Type 2 Diabetes',
    compounds: ['semaglutide'], comparator: 'Placebo',
    area: 'Cardiovascular', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'The diabetes requirement distinguishes this population from STEP-HFpEF.',
    context: 'Adults with obesity, heart failure with preserved ejection fraction and type 2 diabetes.',
  },
  {
    name: 'SURPASS-1', pmid: '34186022', nct: 'NCT03954834', year: 2021,
    title: 'Efficacy and safety of a novel dual GIP and GLP-1 receptor agonist tirzepatide in patients with type 2 diabetes (SURPASS-1): a double-blind, randomised, phase 3 trial',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    area: 'Diabetes', phase: '3', journal: 'Lancet',
    limitation: 'This monotherapy trial does not address adding tirzepatide to insulin.',
    context: 'Adults whose type 2 diabetes was inadequately controlled with diet and exercise alone.',
  },
  {
    name: 'SURPASS-3', pmid: '34370970', nct: 'NCT03882970', year: 2021,
    title: 'Once-weekly tirzepatide versus once-daily insulin degludec as add-on to metformin with or without SGLT2 inhibitors in patients with type 2 diabetes (SURPASS-3): a randomised, open-label, parallel-group, phase 3 trial',
    compounds: ['tirzepatide'], comparator: 'Insulin degludec',
    area: 'Diabetes', phase: '3', journal: 'Lancet',
    limitation: 'The open-label study used a titrated basal insulin comparator. MRI findings come from a subset.',
    secondary: { pmid: '35468325', label: 'MRI substudy of liver fat' },
    context: 'Insulin-naive adults with type 2 diabetes taking metformin with or without an SGLT2 inhibitor.',
  },
  {
    name: 'SURPASS-4', pmid: '34672967', nct: 'NCT03730662', year: 2021,
    title: 'Tirzepatide versus insulin glargine in type 2 diabetes and increased cardiovascular risk (SURPASS-4): a randomised, open-label, parallel-group, multicentre, phase 3 trial',
    compounds: ['tirzepatide'], comparator: 'Insulin glargine',
    area: 'Diabetes', phase: '3', journal: 'Lancet',
    limitation: 'The kidney analysis was post hoc. Glycemic control was the primary question.',
    secondary: { pmid: '36152639', label: 'Post hoc kidney outcomes' },
    context: 'Adults with type 2 diabetes and increased cardiovascular risk taking oral glucose-lowering drugs.',
  },
  {
    name: 'SURPASS-5', pmid: '35133415', nct: 'NCT04039503', year: 2022,
    title: 'Effect of Subcutaneous Tirzepatide vs Placebo Added to Titrated Insulin Glargine on Glycemic Control in Patients With Type 2 Diabetes: The SURPASS-5 Randomized Clinical Trial',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    area: 'Diabetes', phase: '3', journal: 'JAMA',
    limitation: 'Both groups continued titrated insulin glargine. The comparison measures add-on treatment.',
    context: 'Adults with type 2 diabetes taking insulin glargine with or without metformin.',
  },
  {
    name: 'SURPASS-6', pmid: '37786396', nct: 'NCT04537923', year: 2023,
    title: 'Tirzepatide vs Insulin Lispro Added to Basal Insulin in Type 2 Diabetes: The SURPASS-6 Randomized Clinical Trial',
    compounds: ['tirzepatide'], comparator: 'Insulin lispro',
    area: 'Diabetes', phase: '3', journal: 'JAMA',
    limitation: 'The primary analysis pooled tirzepatide doses and compared two add-on strategies.',
    context: 'Adults with type 2 diabetes inadequately controlled on basal insulin.',
  },
  {
    name: 'SURMOUNT-3', pmid: '37840095', nct: 'NCT04657016', year: 2023,
    title: 'Tirzepatide after intensive lifestyle intervention in adults with overweight or obesity: the SURMOUNT-3 phase 3 trial',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'Nature Medicine',
    limitation: 'The randomized comparison starts after the lifestyle program and excludes people who missed the weight-loss threshold.',
    context: 'Adults with overweight or obesity who lost at least 5% of their weight during a 12-week intensive lifestyle program.',
  },
  {
    name: 'SURMOUNT-4', pmid: '38078870', nct: 'NCT04660643', year: 2024,
    title: 'Continued Treatment With Tirzepatide for Maintenance of Weight Reduction in Adults With Obesity: The SURMOUNT-4 Randomized Clinical Trial',
    compounds: ['tirzepatide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'JAMA',
    limitation: 'The withdrawal design compares continuation with switching to placebo among run-in completers.',
    secondary: { pmid: '41284285', label: 'Post hoc analysis of weight regain' },
    context: 'Adults with overweight or obesity without diabetes who completed a 36-week tirzepatide run-in.',
  },
  {
    name: 'TRANSCEND-T2D-1', pmid: '42250575', nct: 'NCT06354660', year: 2026,
    title: 'Efficacy and safety of retatrutide, a GIP, GLP-1, and glucagon receptor agonist, in people with type 2 diabetes and inadequate glycaemic control with diet and exercise (TRANSCEND-T2D-1): a double-blind, randomised, phase 3 trial',
    compounds: ['retatrutide'], comparator: 'Placebo',
    area: 'Diabetes', phase: '3', journal: 'Lancet',
    limitation: 'A 40-week glycemic endpoint cannot establish long-term cardiovascular outcomes.',
    context: 'Adults with type 2 diabetes inadequately controlled by diet and exercise alone.',
  },
  {
    name: 'TRIUMPH-1', pmid: '42814954', nct: 'NCT05929066', year: 2026,
    title: 'Retatrutide, a Triple Hormone Receptor Agonist, for Treatment of Obesity',
    compounds: ['retatrutide'], comparator: 'Placebo',
    area: 'Weight', phase: '3', journal: 'New England Journal of Medicine',
    limitation: 'The main weight analysis is distinct from the sleep apnea, knee pain and extension subsets registered under the same ID.',
    context: 'Adults with obesity or overweight and a weight-related condition, without diabetes.',
  },
]

export type Study = typeof incretinStudies[number]
// Reviews and pre-registration papers stay in the research network only:
// saved-study matching needs both a publication and a registration.
export const studies: Study[] = [...incretinStudies, ...networkTrials]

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
