// Research network records (Atlas 3.9).
//
// Each record was opened against its primary source on `verified`:
//   PubMed  https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id={pmid}&rettype=abstract
//   CT.gov  https://clinicaltrials.gov/api/v2/studies/{nct} (statusModule, designModule.phases,
//           referencesModule.references for the paper ↔ registry link)
// Registry start and primary completion dates keep ClinicalTrials.gov precision.
// A trial published before registration (no nct) carries no registry dates, and a
// review carries neither: neither is drawn as a bar.
// compounds lists only mapped monographs. The arm description covers the full comparison.
// setting uses the homepage atlas vocabulary (Human, Review, ...). mechanism describes a
// named compound's receptor action and says nothing about the trial's result; outcome does.

export type MechanismStatus = 'Established' | 'Proposed' | 'Unresolved'

type Base = {
  name: string
  pmid: string
  area: string
  title: string
  journal: string
  year: number
  compounds: string[]
  comparator: string
  arms: string
  context: string
  endpoint: string
  limitation: string
  setting: 'Human' | 'Review'
  verified: string
  // The receptor action of ONE named compound, matching its monograph. In a
  // two-compound record it never describes the other arm (leuprolide, the comparator
  // in CS21 and PRONOUNCE, is an agonist; degarelix is an antagonist).
  mechanism: { compound: string; label: string; status: MechanismStatus }
  outcome: Outcome
}

// What the paper's own abstract reports for its primary comparison, which may not
// involve the mapped compound as the treatment (NETTER-1: octreotide is the comparator).
//   met            primary endpoint met for the named comparison
//   mixed          primary endpoint met, with a harm the authors report against it
//   no-difference  no difference found; this alone cannot establish equivalence
//   pooled         a review's pooled estimate across existing trials
// quote is verbatim from the PubMed abstract (whitespace normalized), checked by
// npm run verify:network.
export type Outcome = {
  result: 'met' | 'mixed' | 'no-difference' | 'pooled'
  comparison: string
  quote: string
}

export const outcomeLabel: Record<Outcome['result'], string> = {
  met: 'Primary endpoint met',
  mixed: 'Endpoint met, with a reported harm',
  'no-difference': 'No difference found',
  pooled: 'Pooled estimate',
}

export type RegisteredTrial = Base & { kind: 'trial'; nct: string; phase: string; start: string; primary: string }
export type UnregisteredTrial = Base & { kind: 'trial'; nct?: undefined; phase: string; start?: undefined; primary?: undefined }
export type NetworkReview = Base & { kind: 'review'; nct?: undefined; phase?: undefined; start?: undefined; primary?: undefined }
export type NetworkRecord = RegisteredTrial | UnregisteredTrial | NetworkReview

const verified = '2026-12-17'

export const networkStudies: NetworkRecord[] = [
  {
    kind: 'trial', name: 'FPT', pmid: '11346808', phase: '3', area: 'Bone health',
    title: 'Effect of parathyroid hormone (1-34) on fractures and bone mineral density in postmenopausal women with osteoporosis',
    journal: 'New England Journal of Medicine', year: 2001,
    compounds: ['teriparatide'], comparator: 'Placebo',
    arms: 'Parathyroid hormone (1-34) at two doses versus placebo',
    context: 'Postmenopausal women with prior vertebral fractures. Results apply to the population studied.',
    endpoint: 'New vertebral fractures on radiographs, with a median observation of 21 months.',
    limitation: 'The paper predates trial registration, so it has no registry dates. Both doses reduced fracture risk similarly, which cannot establish a dose-response for fractures.',
    setting: 'Human', verified,
    mechanism: { compound: 'teriparatide', label: 'PTH1 receptor activation', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Parathyroid hormone (1-34) versus placebo',
      quote: 'Treatment of postmenopausal osteoporosis with parathyroid hormone (1-34) decreases the risk of vertebral and nonvertebral fractures',
    },
  },
  {
    kind: 'trial', name: 'ACTIVE', nct: 'NCT01343004', pmid: '27533157', phase: '3', area: 'Bone health',
    title: 'Effect of Abaloparatide vs Placebo on New Vertebral Fractures in Postmenopausal Women With Osteoporosis: A Randomized Clinical Trial',
    journal: 'JAMA', year: 2016, start: '2011-04', primary: '2014-10',
    compounds: ['teriparatide'], comparator: 'Placebo and open-label teriparatide',
    arms: 'Abaloparatide versus placebo, with an open-label teriparatide arm',
    context: 'Postmenopausal women with osteoporosis and elevated fracture risk.',
    endpoint: 'New vertebral fractures over 18 months.',
    limitation: 'The primary comparison was abaloparatide versus placebo. Teriparatide was an open-label reference arm.',
    setting: 'Human', verified,
    mechanism: { compound: 'teriparatide', label: 'PTH1 receptor activation', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Abaloparatide versus placebo. Teriparatide was an open-label reference arm',
      quote: 'the use of subcutaneous abaloparatide, compared with placebo, reduced the risk of new vertebral and nonvertebral fractures over 18 months',
    },
  },
  {
    kind: 'trial', name: 'VERO', nct: 'NCT01709110', pmid: '29129436', phase: '4', area: 'Bone health',
    title: 'Effects of teriparatide and risedronate on new fractures in post-menopausal women with severe osteoporosis (VERO): a multicentre, double-blind, double-dummy, randomised controlled trial',
    journal: 'Lancet', year: 2018, start: '2012-10', primary: '2016-07',
    compounds: ['teriparatide'], comparator: 'Risedronate',
    arms: 'Teriparatide versus risedronate',
    context: 'Postmenopausal women with severe osteoporosis and existing vertebral fractures.',
    endpoint: 'Proportion with new vertebral fractures over 24 months.',
    limitation: 'VERO used an active comparator and longer follow-up than ACTIVE. The trial populations also differed in fracture history.',
    setting: 'Human', verified,
    mechanism: { compound: 'teriparatide', label: 'PTH1 receptor activation', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Teriparatide versus risedronate',
      quote: 'the risk of new vertebral and clinical fractures is significantly lower in patients receiving teriparatide than in those receiving risedronate',
    },
  },
  {
    kind: 'trial', name: 'PROMID', nct: 'NCT00171873', pmid: '19704057', phase: '3', area: 'Neuroendocrine tumors',
    title: 'Placebo-controlled, double-blind, prospective, randomized study on the effect of octreotide LAR in the control of tumor growth in patients with metastatic neuroendocrine midgut tumors: a report from the PROMID Study Group',
    journal: 'Journal of Clinical Oncology', year: 2009, start: '2001-09', primary: '2008-06',
    compounds: ['octreotide'], comparator: 'Placebo',
    arms: 'Octreotide LAR versus placebo',
    context: 'Treatment-naive adults with well-differentiated metastatic midgut neuroendocrine tumors.',
    endpoint: 'Time to tumor progression.',
    limitation: 'The report comes from a planned interim analysis. Few deaths had occurred, so the authors did not treat the survival analysis as confirmatory.',
    setting: 'Human', verified,
    mechanism: { compound: 'octreotide', label: 'Somatostatin receptor activation', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Octreotide LAR versus placebo',
      quote: 'Octreotide LAR significantly lengthens time to tumor progression compared with placebo',
    },
  },
  {
    kind: 'trial', name: 'CLARINET', nct: 'NCT00353496', pmid: '25014687', phase: '3', area: 'Neuroendocrine tumors',
    title: 'Lanreotide in metastatic enteropancreatic neuroendocrine tumors',
    journal: 'New England Journal of Medicine', year: 2014, start: '2006-06', primary: '2013-04',
    compounds: ['lanreotide'], comparator: 'Placebo',
    arms: 'Lanreotide versus placebo',
    context: 'Adults with advanced, nonfunctioning, somatostatin receptor–positive enteropancreatic neuroendocrine tumors.',
    endpoint: 'Progression-free survival.',
    limitation: 'Most participants had stable disease before enrollment. NETTER-1 required progressive disease.',
    setting: 'Human', verified,
    mechanism: { compound: 'lanreotide', label: 'Somatostatin receptor activation', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Lanreotide versus placebo',
      quote: 'Lanreotide was associated with significantly prolonged progression-free survival',
    },
  },
  {
    kind: 'trial', name: 'NETTER-1', nct: 'NCT01578239', pmid: '28076709', phase: '3', area: 'Neuroendocrine tumors',
    title: 'Phase 3 Trial of (177)Lu-Dotatate for Midgut Neuroendocrine Tumors',
    journal: 'New England Journal of Medicine', year: 2017, start: '2012-09-06', primary: '2015-07-31',
    compounds: ['octreotide'], comparator: 'High-dose octreotide',
    arms: 'Lutetium-177 dotatate plus octreotide versus high-dose octreotide',
    context: 'Adults with progressive, somatostatin receptor–positive midgut neuroendocrine tumors.',
    endpoint: 'Progression-free survival.',
    limitation: 'Both groups received octreotide. This study cannot isolate the effect of octreotide alone or compare it with lanreotide.',
    setting: 'Human', verified,
    mechanism: { compound: 'octreotide', label: 'Somatostatin receptor activation', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Lutetium-177 dotatate versus high-dose octreotide. Octreotide was the comparator',
      quote: 'Treatment with 177Lu-Dotatate resulted in markedly longer progression-free survival and a significantly higher response rate than high-dose octreotide LAR',
    },
  },
  {
    kind: 'trial', name: 'ATHOS-3', nct: 'NCT02338843', pmid: '28528561', phase: '3', area: 'Vasodilatory shock',
    title: 'Angiotensin II for the Treatment of Vasodilatory Shock',
    journal: 'New England Journal of Medicine', year: 2017, start: '2015-03', primary: '2016-12-01',
    compounds: ['angiotensin-ii'], comparator: 'Placebo',
    arms: 'Angiotensin II versus placebo, added to background vasopressors',
    context: 'Adults with vasodilatory shock despite high-dose vasopressors.',
    endpoint: 'Mean arterial pressure response at hour 3.',
    limitation: 'The primary endpoint was a blood-pressure response. The trial cannot establish a survival benefit: 28-day mortality did not differ significantly.',
    setting: 'Human', verified,
    mechanism: { compound: 'angiotensin-ii', label: 'AT1 receptor activation', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Angiotensin II versus placebo',
      quote: 'Angiotensin II effectively increased blood pressure in patients with vasodilatory shock that did not respond to high doses of conventional vasopressors',
    },
  },
  {
    kind: 'review', name: 'Vasopressin in distributive shock', pmid: '29801010', area: 'Vasodilatory shock',
    title: 'Association of Vasopressin Plus Catecholamine Vasopressors vs Catecholamines Alone With Atrial Fibrillation in Patients With Distributive Shock: A Systematic Review and Meta-analysis',
    journal: 'JAMA', year: 2018,
    compounds: ['vasopressin'], comparator: 'Catecholamines alone',
    arms: 'Vasopressin plus catecholamines versus catecholamines alone, pooled across 23 randomized trials',
    context: 'A systematic review pooling randomized trials in adults with distributive shock. It summarizes existing trials and reports no new randomization.',
    endpoint: 'Atrial fibrillation, with mortality and renal replacement therapy as other outcomes.',
    limitation: 'The mortality estimate favored vasopressin overall but not when limited to trials at low risk of bias. Pooled trials differed in population and comparator dosing.',
    setting: 'Review', verified,
    mechanism: { compound: 'vasopressin', label: 'V1a receptor activation', status: 'Established' },
    outcome: {
      result: 'pooled', comparison: 'Vasopressin plus catecholamines versus catecholamines alone',
      quote: 'the addition of vasopressin to catecholamine vasopressors compared with catecholamines alone was associated with a lower risk of atrial fibrillation. Findings for secondary outcomes varied.',
    },
  },
  {
    kind: 'trial', name: 'CONFIRM', nct: 'NCT02770716', pmid: '33657294', phase: '3', area: 'Hepatorenal syndrome',
    title: 'Terlipressin plus Albumin for the Treatment of Type 1 Hepatorenal Syndrome',
    journal: 'New England Journal of Medicine', year: 2021, start: '2016-07-13', primary: '2019-07-24',
    compounds: ['terlipressin'], comparator: 'Placebo',
    arms: 'Terlipressin versus placebo, with albumin recommended in both groups',
    context: 'Adults with cirrhosis and type 1 hepatorenal syndrome.',
    endpoint: 'Verified reversal of hepatorenal syndrome.',
    limitation: 'Kidney function improved, but deaths from respiratory disorders within 90 days were more frequent with terlipressin. A renal endpoint alone cannot establish net benefit.',
    setting: 'Human', verified,
    mechanism: { compound: 'terlipressin', label: 'V1 receptor activation', status: 'Established' },
    outcome: {
      result: 'mixed', comparison: 'Terlipressin versus placebo',
      quote: 'terlipressin was more effective than placebo in improving renal function but was associated with serious adverse events, including respiratory failure',
    },
  },
  {
    kind: 'trial', name: 'CS21', nct: 'NCT00295750', pmid: '19035858', phase: '3', area: 'Prostate cancer',
    title: 'The efficacy and safety of degarelix: a 12-month, comparative, randomized, open-label, parallel-group phase III study in patients with prostate cancer',
    journal: 'BJU International', year: 2008, start: '2006-02', primary: '2007-10',
    compounds: ['degarelix', 'leuprolide'], comparator: 'Leuprolide',
    arms: 'Two degarelix maintenance regimens versus monthly leuprolide',
    context: 'Men with prostate cancer of any stage for whom androgen deprivation was indicated.',
    endpoint: 'Testosterone suppression to 0.5 ng/mL or below from day 28 to day 364.',
    limitation: 'The open-label trial tested non-inferiority on a hormonal endpoint. It cannot establish differences in survival or cardiovascular events.',
    setting: 'Human', verified,
    mechanism: { compound: 'degarelix', label: 'GnRH receptor antagonism', status: 'Established' },
    outcome: {
      result: 'met', comparison: 'Degarelix versus leuprolide, non-inferiority',
      quote: 'Degarelix was not inferior to leuprolide at maintaining low testosterone levels over a 1-year treatment period',
    },
  },
  {
    kind: 'trial', name: 'PRONOUNCE', nct: 'NCT02663908', pmid: '34459214', phase: '3', area: 'Prostate cancer',
    title: 'Cardiovascular Safety of Degarelix Versus Leuprolide in Patients With Prostate Cancer: The Primary Results of the PRONOUNCE Randomized Trial',
    journal: 'Circulation', year: 2021, start: '2016-04-19', primary: '2021-03-29',
    compounds: ['degarelix', 'leuprolide'], comparator: 'Leuprolide',
    arms: 'Degarelix versus leuprolide for 12 months',
    context: 'Men with prostate cancer and established atherosclerotic cardiovascular disease.',
    endpoint: 'Time to first major adverse cardiovascular event through 12 months.',
    limitation: 'The trial stopped early with 545 of 900 planned participants and fewer events than expected. It found no difference and cannot establish equivalence: the authors call the question unresolved.',
    setting: 'Human', verified,
    mechanism: { compound: 'degarelix', label: 'GnRH receptor antagonism', status: 'Established' },
    outcome: {
      result: 'no-difference', comparison: 'Degarelix versus leuprolide',
      quote: 'no difference in major adverse cardiovascular events at 1 year between patients assigned to degarelix or leuprolide was observed',
    },
  },
  {
    kind: 'review', name: 'Cochrane review of degarelix', pmid: '34350976', area: 'Prostate cancer',
    title: 'Degarelix for treating advanced hormone-sensitive prostate cancer',
    journal: 'Cochrane Database of Systematic Reviews', year: 2021,
    compounds: ['degarelix'], comparator: 'Standard androgen suppression',
    arms: 'Degarelix versus standard androgen suppression, pooled across 11 randomized trials',
    context: 'A Cochrane systematic review of randomized trials with three to 14 months of follow-up. It grades the certainty of existing evidence rather than adding a new trial.',
    endpoint: 'Overall survival and serious adverse events.',
    limitation: 'No included trial reported overall survival. The cardiovascular estimate came from 80 high-risk participants and has very low certainty.',
    setting: 'Review', verified,
    mechanism: { compound: 'degarelix', label: 'GnRH receptor antagonism', status: 'Established' },
    outcome: {
      result: 'pooled', comparison: 'Degarelix versus standard androgen suppression',
      quote: 'Degarelix may result in little to no difference in serious adverse events compared to standard androgen suppression therapy',
    },
  },
]

export const networkPath = '/research-atlas/network'
export const networkId = (record: NetworkRecord) => record.nct ?? record.pmid
export const networkHref = (id: string) => networkPath + '?trial=' + id
export const isRegistered = (record: NetworkRecord): record is RegisteredTrial => record.nct !== undefined
export const networkTrials = networkStudies.filter(isRegistered)
