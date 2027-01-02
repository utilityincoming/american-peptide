// Findings, sources and questions for /catalog/enicepatide.
//
// Most clinical results for this compound come from a congress poster and
// company releases, so the source format travels with every figure here. The
// page and the catalog FAQ read this file. Identifiers, approval,
// trials and literature live in data/compounds/enicepatide.json.
//
// Dose labels name trial arms. They are never presented as a protocol.
//
// Record watch, checked 2027-01-02: PubChem still has SID 518139746 and no
// CID; neither Phase 2 trial has a journal article; NCT07889648 (ENI-SPIRE-2,
// recruiting) and NCT07988188 (ENI-SPIRE-3, not yet recruiting) have not
// reported. Both are type 2 diabetes trials with HbA1c as the primary
// outcome. When any of those change, update this file, the catalog record,
// the comparison pages, and the CID-pending tests.

export const CHECKED = '2027-01-02'

export const sources = {
  inn95: { label: 'WHO Recommended INN List 95', href: 'https://cdn.who.int/media/docs/default-source/international-nonproprietary-names-(inn)/rl95.pdf#page=57' },
  inn133: { label: 'WHO Proposed INN List 133', href: 'https://cdn.who.int/media/docs/default-source/international-nonproprietary-names-(inn)/pl133.pdf#page=65' },
  gsrs: { label: 'FDA GSRS · UNII MTP9QR7GYF', href: 'https://gsrs.ncats.nih.gov/api/v1/substances/3672a486-d12c-44b0-9806-f8d983e033fd' },
  sid: { label: 'PubChem SID 518139746', href: 'https://pubchem.ncbi.nlm.nih.gov/substance/518139746' },
  paper: { label: 'Mol Metab 2026 · PMID 41319798', href: 'https://pubmed.ncbi.nlm.nih.gov/41319798/' },
  poster: { label: 'ADA 2026 poster 2813-LB', href: 'https://doi.org/10.2337/db26-2813-lb' },
  slides: { label: 'Roche ADA 2026 slides, pp. 21–28', href: 'https://assets.roche.com/f/176343/x/20033a15c4/ada-ir-event_08-june-2026_final.pdf#page=21' },
  liver: { label: 'ADA 2025 abstract 125-OR', href: 'https://doi.org/10.2337/db25-125-or' },
  phase1b: { label: 'Roche release · 16 May 2024', href: 'https://www.roche.com/media/releases/med-cor-2024-05-16' },
  obesity: { label: 'Roche release · 27 Jan 2026', href: 'https://www.roche.com/media/releases/med-cor-2026-01-27' },
  diabetes: { label: 'Roche release · 22 Sep 2026', href: 'https://www.roche.com/media/releases/med-cor-2026-09-22' },
  deal: { label: 'Roche release · 4 Dec 2023', href: 'https://www.roche.com/media/releases/med-cor-2023-12-04' },
  drugsAtFda: { label: 'Drugs@FDA search', href: 'https://api.fda.gov/drug/drugsfda.json?search=products.active_ingredients.name:%22ENICEPATIDE%22&limit=50' },
  fdaGlp1: { label: 'FDA unapproved GLP-1 statement', href: 'https://www.fda.gov/drugs/drug-alerts-and-statements/fdas-concerns-unapproved-glp-1-drugs-used-weight-loss' },
  wada: { label: 'WADA Prohibited List', href: 'https://www.wada-ama.org/en/prohibited-list' },
  tirzepatide: { label: 'JCI Insight 2020 · PMID 32730231', href: 'https://pubmed.ncbi.nlm.nih.gov/32730231/' },
} as const

export type SourceKey = keyof typeof sources
export const trialHref = (nct: string) => 'https://clinicaltrials.gov/study/' + nct
const study = (nct: string) => ({ label: nct, href: trialHref(nct) })

/** The featured Phase 2 card at the top of the page. */
export const featured = {
  family: 'GIP and GLP-1 receptor agonist · signal-biased',
  summary: 'Investigational once-weekly dual incretin agonist. In Phase 3 for obesity and type 2 diabetes.',
  design: 'Phase 2 trial · congress poster',
  subject: 'Obesity without diabetes · 48 weeks · n=467',
  methods: 'CT388-103 randomized adults to five target dose levels or placebo. Mean BMI was 38.',
  limit: 'Poster 2813-LB at ADA 2026, with no journal publication as of ' + CHECKED + '. Participants had obesity, or overweight with a related condition, and no diabetes. Weight was still falling at week 48, so these results are not a plateau.',
  citation: 'Lingvay et al. ADA Scientific Sessions, 2026. Poster 2813-LB.',
  source: sources.poster,
  receptorNote: 'Receptor lines show targets, not potency. Potency differs by roughly 28-fold between the two receptors (Fig. 2).',
}

export interface Arm {
  label: string
  /** Mean % change from baseline, efficacy estimand. */
  efficacy: number
  /** Placebo-adjusted points and 95% CI, treatment-regimen estimand. */
  regimen?: { diff: number; ci: [number, number] }
  normoglycemia: { n: number; of: number; percent: number }
  reachedTarget?: number
  gi: number
  nausea: number
  vomiting: number
  constipation: number
  diarrhea: number
  serious: number
  aeDiscontinued: number
  anyDiscontinued: number
}

export const placebo: Arm = {
  label: 'Placebo', efficacy: -0.2, normoglycemia: { n: 3, of: 40, percent: 7.5 },
  gi: 28, nausea: 19, vomiting: 0, constipation: 8, diarrhea: 10, serious: 0, aeDiscontinued: 1, anyDiscontinued: 34,
}

export const arms: Arm[] = [
  { label: '4 mg', efficacy: -6.7, regimen: { diff: -5.0, ci: [-8.4, -1.6] }, normoglycemia: { n: 18, of: 40, percent: 45.0 }, reachedTarget: 99, gi: 49, nausea: 33, vomiting: 8, constipation: 26, diarrhea: 14, serious: 4, aeDiscontinued: 1, anyDiscontinued: 17 },
  { label: '8 mg', efficacy: -14.2, regimen: { diff: -10.7, ci: [-14.0, -7.4] }, normoglycemia: { n: 30, of: 43, percent: 69.8 }, reachedTarget: 97, gi: 47, nausea: 36, vomiting: 12, constipation: 23, diarrhea: 14, serious: 3, aeDiscontinued: 3, anyDiscontinued: 14 },
  { label: '12 mg', efficacy: -16.6, regimen: { diff: -11.7, ci: [-15.0, -8.4] }, normoglycemia: { n: 18, of: 34, percent: 52.9 }, reachedTarget: 86, gi: 52, nausea: 39, vomiting: 25, constipation: 22, diarrhea: 16, serious: 3, aeDiscontinued: 14, anyDiscontinued: 31 },
  { label: '16 mg', efficacy: -18.4, regimen: { diff: -13.4, ci: [-16.7, -10.0] }, normoglycemia: { n: 27, of: 39, percent: 69.2 }, reachedTarget: 92, gi: 58, nausea: 41, vomiting: 23, constipation: 24, diarrhea: 18, serious: 1, aeDiscontinued: 5, anyDiscontinued: 19 },
  { label: '24 mg', efficacy: -22.7, regimen: { diff: -18.3, ci: [-21.6, -14.9] }, normoglycemia: { n: 27, of: 37, percent: 73.0 }, reachedTarget: 80, gi: 65, nausea: 46, vomiting: 21, constipation: 24, diarrhea: 32, serious: 5, aeDiscontinued: 7, anyDiscontinued: 19 },
]

/** Highest arm minus placebo, efficacy estimand. */
export const efficacyDifference: { diff: number; ci: [number, number] } = { diff: -22.5, ci: [-25.3, -19.8] }

type Tier = 'reference' | 'clinical' | 'preclinical'

export interface EvidenceCard {
  id: string
  title: string
  format: string
  tier: Tier
  figure: string
  points: string[]
  limit: string
  sources: { label: string; href: string }[]
}

export const evidenceCards: EvidenceCard[] = [
  {
    id: 'signal-bias',
    title: 'Signal bias in cells',
    format: 'Journal article · cell assays',
    tier: 'preclinical',
    figure: '0.087 nM at GLP-1R · 2.47 nM at GIPR',
    points: [
      'cAMP potency (EC50), a difference of about 28-fold.',
      'β-arrestin-2 recruitment reached about 4% of the maximum at GLP-1R and 28% at GIPR.',
      'Receptor internalization reached 6% at GLP-1R and was below detection at GIPR.',
    ],
    limit: '“Fully biased” overstates the GIPR arm. These are cellular readouts and do not show that bias improves weight loss or tolerability in people.',
    sources: [sources.paper],
  },
  {
    id: 'phase-1b',
    title: 'Phase 1b weight change',
    format: 'Company release · 24 weeks',
    tier: 'clinical',
    figure: '−18.8% placebo-adjusted (p<0.001)',
    points: [
      'Share of treated participants losing more than 5, 10, 15 and 20% of body weight: 100, 85, 70 and 45%.',
      'Congress abstracts for the same cohort give 18.9% (95% CI 14–24) in 31 participants.',
    ],
    limit: 'A small single-cohort result. The release names no estimand.',
    sources: [sources.phase1b, study('NCT04838405')],
  },
  {
    id: 'phase-2-obesity',
    title: 'Phase 2 in obesity',
    format: 'Congress poster · 48 weeks · n=467',
    tier: 'clinical',
    figure: '−22.7% vs −0.2% · efficacy estimand, 24 mg arm',
    points: [
      'Placebo-adjusted, efficacy estimand: −22.5 points (95% CI −25.3 to −19.8).',
      'Placebo-adjusted, treatment-regimen estimand: −18.3 points (95% CI −21.6 to −14.9).',
      'In the 24 mg arm, 95.7, 87.0, 47.8 and 26.1% lost at least 5, 10, 20 and 30%. These rates cover participants who reached week 48, and the 30% threshold was exploratory.',
    ],
    limit: 'Not journal-published. No participant had diabetes.',
    sources: [sources.poster, sources.slides, study('NCT06525935')],
  },
  {
    id: 'phase-2-diabetes',
    title: 'Phase 2 in type 2 diabetes',
    format: 'Company release · 48 weeks · n=447',
    tier: 'clinical',
    figure: 'HbA1c −2.65 points from 8.1% · 24 mg arm only',
    points: [
      '90% reached HbA1c of 6.5% or lower, and 62% fell below 5.7%.',
      'Mean body weight change was −15.5%.',
    ],
    limit: 'Highest arm only, and absolute change from baseline. The release gives no placebo result, confidence interval, p value or estimand for these figures.',
    sources: [sources.diabetes, study('NCT06628362')],
  },
  {
    id: 'prediabetes',
    title: 'Blood glucose in prediabetes',
    format: 'Congress poster · subgroup, n=233',
    tier: 'clinical',
    figure: '73.0% reached normal glucose in the 24 mg arm vs 7.5% on placebo',
    points: [
      'Arms from lowest to highest: 45.0, 69.8, 52.9, 69.2 and 73.0%.',
      'The pattern is not monotonic. The middle arm (52.9%) fell below the second arm (69.8%).',
    ],
    limit: 'A subgroup of 34 to 43 people per arm, all measured at week 48. Normal readings on treatment do not establish lasting remission.',
    sources: [sources.slides],
  },
  {
    id: 'liver-mouse',
    title: 'Fatty liver disease in mice',
    format: 'Journal article · GAN-DIO mice, 8 weeks',
    tier: 'preclinical',
    figure: 'About 20% weight reduction at 6 nmol/kg vs 1% in controls',
    points: [
      'ALT and AST fell. Steatosis, ballooning and the NAFLD activity score were lower than in control mice.',
    ],
    limit: 'A mouse model of MASH. No human trial has reported liver histology.',
    sources: [sources.paper],
  },
  {
    id: 'liver-human',
    title: 'Liver fat on MRI',
    format: 'Congress abstract · 24 weeks · n=27',
    tier: 'clinical',
    figure: '−59% liver fat, placebo-adjusted (95% CI 31–86)',
    points: [
      '21 participants received the compound and 6 received placebo.',
      'Iron-corrected T1, an MRI marker, fell by 52 ms (95% CI 8–95).',
    ],
    limit: 'Very small, and every placebo participant was male. Imaging cannot show whether MASH improved.',
    sources: [sources.liver],
  },
]

export const timeline: { when: string; text: string; source: { label: string; href: string }; planned?: boolean }[] = [
  { when: 'Apr 2021', text: 'First-in-human trial begins at Carmot Therapeutics.', source: study('NCT04838405') },
  { when: 'Dec 2023', text: 'Roche agrees to buy Carmot for $2.7 billion up front and up to $400 million in milestones. The deal closes on 29 January 2024.', source: sources.deal },
  { when: 'May 2024', text: 'Phase 1b weight results announced.', source: sources.phase1b },
  { when: 'Jan 2026', text: 'Phase 2 obesity topline announced.', source: sources.obesity },
  { when: 'Mar 2026', text: 'ENITH-1 and ENITH-2 begin.', source: study('NCT07351045') },
  { when: 'May 2026', text: 'ZYNERGY registers enicepatide with petrelintide, Zealand and Roche’s amylin analog.', source: study('NCT07589686') },
  { when: 'Jun 2026', text: 'Full Phase 2 obesity results presented at ADA.', source: sources.poster },
  { when: 'Sep 2026', text: 'Phase 2 type 2 diabetes topline announced.', source: sources.diabetes },
  { when: 'Dec 2026', text: 'A cardiovascular outcomes trial (Enith-MACE) and an open-label trial against tirzepatide (ENI-SPIRE-2) begin.', source: study('NCT07918846') },
  { when: '2028', text: 'Registry primary completion dates for ENITH-1 (March) and ENITH-2 (August). Sponsors often revise these.', source: study('NCT07351058'), planned: true },
]

export const notations: { system: string; count: string; cap: string; sites: string; source?: { label: string; href: string } }[] = [
  {
    system: 'WHO INN (authoritative)',
    count: '38 positions',
    cap: 'N-[2-(3-cyano-5-fluorophenyl)-2-methylpropanoyl] on β-alanine 1',
    sites: 'Aib12 · Lys19 · Ser38-NH2',
    source: sources.inn95,
  },
  {
    system: 'MedChemExpress listing',
    count: 'Cap written as one unit, {3′CN,2′F-phenylisobutyric-βAla}, before 37 residues',
    cap: '3′-cyano, 2′-fluoro on the same ring',
    sites: 'No position numbers printed',
  },
]

export interface SourcedQuestion {
  q: string
  a: string
  /** Evidence tier and source format, in words. */
  basis: string
  sources: { label: string; href: string }[]
}

export const questions: SourcedQuestion[] = [
  {
    q: 'What is enicepatide?',
    a: 'An investigational 38-residue peptide that activates both the GLP-1 and GIP receptors. It was designed to signal through cAMP while recruiting little β-arrestin-2. Carmot Therapeutics discovered it as CT-388. Roche completed its purchase of Carmot in January 2024 and uses the codes RO7795068 and RG6640. Trials give it as a once-weekly subcutaneous injection, and its half-life was 123–151 hours in Phase 1. It is now in Phase 3.',
    basis: 'Reference (WHO INN) · Clinical (Phase 1 paper)',
    sources: [sources.inn95, sources.paper],
  },
  {
    q: 'Is enicepatide approved?',
    a: `No. Drugs@FDA listed no application for it on ${CHECKED}, and Roche describes it as investigational. It has no brand name, product label or ATC code. FDA’s statement on unapproved GLP-1 drugs does not name it, and neither do the five August 2026 warning letters to peptide sellers that we checked. That silence is not permission to sell it for human use.`,
    basis: 'Reference (FDA records)',
    sources: [sources.drugsAtFda, sources.fdaGlp1],
  },
  {
    q: 'How much weight loss did enicepatide produce?',
    a: 'A 48-week Phase 2 trial studied 467 adults with obesity and without diabetes. The highest arm lost 22.7% on the efficacy estimand against 0.2% on placebo, a difference of 22.5 points. The treatment-regimen estimand, which counts people who stopped treatment, gives a placebo-adjusted difference of 18.3 points. Lower arms lost 6.7% to 18.4% on the efficacy estimand. Weight was still falling at week 48, so none of these is a plateau.',
    basis: 'Clinical (congress poster, no journal publication)',
    sources: [sources.poster, sources.slides],
  },
  {
    q: 'What is the difference between the 22.5% and 18.3% figures?',
    a: 'They come from the same trial analyzed two ways. The efficacy estimand estimates the effect if every participant had stayed on treatment. The treatment-regimen estimand includes people who stopped. The first asks how well it works when taken, and the second asks what happens across everyone assigned to it. The 4.2-point gap is almost a fifth of the headline figure, so this page shows both.',
    basis: 'Clinical (congress poster, no journal publication)',
    sources: [sources.poster, sources.obesity],
  },
  {
    q: 'How does enicepatide compare with tirzepatide?',
    a: 'They are close structural relatives. Residues 2–38 of enicepatide match residues 3–39 of tirzepatide, including the C20 fatty diacid side chain. The N-terminus differs and the receptor balance inverts. Enicepatide is about 28 times more potent at GLP-1R than at GIPR (cAMP EC50 0.087 and 2.47 nM), while tirzepatide favors GIPR. No head-to-head trial has reported. Roche has registered ENI-SPIRE-2 against tirzepatide (NCT07889648) and ENI-SPIRE-3 against semaglutide (NCT07988188). Both are type 2 diabetes trials with HbA1c as the primary outcome, so they will not rank the obesity poster against SURMOUNT or STEP 1. The comparison pages keep those separate-trial figures side by side and refuse to rank them.',
    basis: 'Preclinical (cell assays) · Clinical (trial registry)',
    sources: [sources.paper, sources.tirzepatide, study('NCT07889648'), study('NCT07988188')],
  },
  {
    q: 'What are the side effects of enicepatide?',
    a: 'Mostly gastrointestinal, in line with the incretin class. In the obesity trial 47–65% of each treated group reported one, versus 28% on placebo. By arm, nausea reached 46%, diarrhea 32%, constipation 26% and vomiting 25%. Serious adverse events ran 1–5%, with none on placebo and no deaths. Roche described most gastrointestinal events as mild to moderate. Both Phase 2 trials excluded people with a personal or family history of medullary thyroid cancer, and both excluded past pancreatitis. Those are precautions common to the class and not evidence of harm from this compound.',
    basis: 'Clinical (congress poster, company release and trial registry)',
    sources: [sources.slides, sources.obesity, study('NCT06525935')],
  },
  {
    q: 'How many people stopped because of side effects?',
    a: 'In the obesity trial, 5.9% of treated participants stopped treatment for an adverse event, versus 1.3% on placebo. The arms were uneven. Study withdrawal for adverse events was 14% in the middle arm and 7% in the highest, and 80% of the highest arm reached its target dose. In the type 2 diabetes trial the rates were 2.0% and 0.0%. Stopping for any reason was more common on placebo (34%) than in the treated arms (14–31%).',
    basis: 'Clinical (congress poster and company releases)',
    sources: [sources.slides, sources.obesity, sources.diabetes],
  },
  {
    q: 'Does biased signaling make enicepatide work better or cause fewer side effects?',
    a: 'Unproven. The bias was measured in cell lines, where β-arrestin-2 recruitment reached about 4% at GLP-1R and 28% at GIPR, so “fully biased” overstates the GIPR arm. Reduced internalization was measured. Longer-lasting activity is inferred from it. No trial has compared enicepatide with an unbiased agonist of the same potency, so the design idea has never been isolated in people. Gastrointestinal events were common in Phase 2.',
    basis: 'Preclinical (cell assays)',
    sources: [sources.paper],
  },
  {
    q: 'Does enicepatide have 38 residues or 39?',
    a: '38, counting the β-alanine at the N-terminus as the first position. That places Aib at 12 and the acylated lysine at 19. Counting the aromatic cap as its own unit gives 39 and shifts every position by one. WHO’s INN lists are the authoritative numbering and FDA’s GSRS record agrees with them. The sequence section shows the supplier notation beside it.',
    basis: 'Reference (WHO INN and FDA GSRS)',
    sources: [sources.inn95, sources.inn133, sources.gsrs],
  },
  {
    q: 'Why does enicepatide have no PubChem CID?',
    a: 'PubChem holds an FDA-deposited substance record (SID 518139746) and no compound record. Our Chemistry verified badge requires a matching CID, so it is withheld and the page shows “CID pending.” The formula C226H345FN48O67 comes from the WHO INN lists. The mass of 4,825.44 Da comes from the Phase 1 paper and a supplier listing, because the INN lists give no molecular weight.',
    basis: 'Reference (WHO INN, FDA GSRS and PubChem)',
    sources: [sources.sid, sources.inn95, sources.gsrs],
  },
  {
    q: 'When could enicepatide be approved?',
    a: `No date is knowable. ENITH-1 (2,000 participants) and ENITH-2 (1,600 with type 2 diabetes) both measure their primary outcome at week 72. The registry gave primary completion dates of March and August 2028 when checked on ${CHECKED}. Further Phase 3 trials cover blood glucose, heart failure and cardiovascular outcomes. An application and its review would come after the results.`,
    basis: 'Clinical (trial registry)',
    sources: [study('NCT07351045'), study('NCT07351058'), study('NCT07918846')],
  },
  {
    q: 'Is enicepatide banned in sport, and is anything sold as enicepatide genuine?',
    a: 'It is prohibited at all times. The World Anti-Doping Agency list does not name it, but class S0 covers any substance with no current approval for human therapeutic use. On identity, there is no approved product, no brand and no compound record to check against, so a vial sold under this name rests on the supplier’s own certificate. We list no supplier for it and cannot verify any material sold as enicepatide.',
    basis: 'Reference (WADA list and FDA records)',
    sources: [sources.wada, sources.drugsAtFda],
  },
]

/** A signed figure with a true minus sign and one decimal. */
export const points = (value: number) => (value < 0 ? '−' : '') + Math.abs(value).toFixed(1)
export const interval = ([low, high]: [number, number]) => points(low) + ' to ' + points(high)
