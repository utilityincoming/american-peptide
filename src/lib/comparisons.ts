import { pairKey } from './comparison-ids'
import { arms, points } from './enicepatide'
import { analyses, percent, trialCaption } from './estimands'
import { getPeptideBySlug } from './peptides'

// Programmatic comparison engine.
//
// Each "X vs Y" page is now data, not a bespoke 600-line file: the dynamic
// route at /compare/[pair] renders this model + catalog chemistry + verified
// PubChem provenance + the shared EvidenceContext module. Add a comparison by
// appending an entry here — no new page file.

export interface CompareRow {
  dim: string
  a: string
  b: string
}

export interface CompareTable {
  title: string
  rows: CompareRow[]
  note?: string
}

export interface CompareColumns {
  title: string
  columns: { heading: string; accent: 'a' | 'b' | 'neutral'; points: string[] }[]
}

export interface CompareProse {
  title: string
  paragraphs: string[]
}

export interface CompareTrial {
  pmid?: string
  estimatesHref?: string
  name: string
  arm: string
  n?: string
  duration?: string
  endpoint?: string
  result: string
  note?: string
}

export interface Comparison {
  slug: string
  /** Catalog peptide slugs — used for verified-PubChem provenance + chemistry. */
  aSlug?: string
  bSlug?: string
  aName: string
  bName: string
  /** Hero pills, e.g. "GLP-1R · FDA approved". */
  aPill: string
  bPill: string
  metaTitle: string
  metaDescription: string
  keywords?: string[]
  /** ISO date (YYYY-MM-DD) of last editorial review; drives freshness schema + the visible stamp. */
  updated?: string
  breadcrumb: { label: string; href: string }
  headline: string
  intro: string[]
  atAGlance: CompareRow[]
  incretinFigures?: string
  columnSections?: CompareColumns[]
  proseSections?: CompareProse[]
  trials?: CompareTrial[]
  tables?: CompareTable[]
  verdict?: { title: string; paragraphs: string[] }
  faqs: { q: string; a: string }[]
  /** Sources other than the trials' PubMed records, such as FDA labels. */
  sources?: { label: string; url: string }[]
  /** Research-area slugs — feed EvidenceContext + cross-links. */
  relatedAreas?: string[]
  /** JSON-LD Drug entries for `about`. */
  about?: { name: string; alternateName?: string }[]
}

// Keep the result beside the featured paper on the same analysis. The other
// estimate uses its own placebo mean and answers a different question.
function weightTrial(slug: string, name: string): CompareTrial {
  const study = analyses[slug]
  const [efficacy, featured] = study.rows
  return {
    name: study.trial,
    arm: name + ' ' + study.dose,
    n: String(study.participants),
    duration: study.weeks + ' wk',
    endpoint: 'Mean body-weight change (' + study.featuredAnalysis + ' estimand)',
    result: percent(featured.value) + ' vs ' + percent(featured.placebo) + ' (placebo)',
    note: 'Assuming continued treatment, the efficacy estimate was ' + percent(efficacy.value) + ' vs ' + percent(efficacy.placebo) + ' with placebo.',
    pmid: study.pmid,
    estimatesHref: '/catalog/' + slug + '#estimands',
  }
}

function weightSummary(slug: string) {
  const study = analyses[slug]
  return percent(study.rows[1].value) + ' (' + trialCaption(study) + ')'
}

// Enicepatide's published mean is an efficacy estimate, while the approved drugs lead with the
// analysis that counts people who stopped. Give both for each, so neither looks better by method.
const topArm = arms[arms.length - 1]
const enicepatideWeight = points(topArm.efficacy) + '% efficacy estimand; ' + points(topArm.regimen!.diff)
  + ' points vs placebo, treatment-regimen estimand (Phase 2 poster · ' + topArm.label + ' · 48 weeks)'

function weightBothWays(slug: string) {
  const study = analyses[slug]
  const [efficacy, featured] = study.rows
  return percent(efficacy.value) + ' efficacy estimand; ' + percent(featured.value) + ' vs ' + percent(featured.placebo)
    + ' placebo, ' + study.featuredAnalysis + ' estimand (' + trialCaption(study) + ')'
}

// Figures from the Glemway label, Table 3. The paper's treatment-policy analysis gives
// −11.5% for cagrilintide and −3.0% for placebo in the same trial.
const redefine1: CompareTrial = {
  name: 'REDEFINE 1', arm: 'CagriSema vs semaglutide vs cagrilintide vs placebo', n: '3417', duration: '68 wk',
  endpoint: 'Mean body-weight change, no diabetes (FDA label, intention-to-treat)',
  result: '−20.4% vs −14.9% (semaglutide) vs −11.3% (cagrilintide) vs −2.8% (placebo)',
  note: 'CagriSema beat semaglutide by 5.5 percentage points (95% CI 4.3 to 6.7). The published paper used a slightly different analysis and reports −11.5% for cagrilintide and −3.0% for placebo.',
  pmid: '40544433',
}

const retatrutidePhase2: CompareTrial = {
  name: 'Retatrutide Phase 2', arm: 'Retatrutide 12 mg', n: '338', duration: '48 wk',
  endpoint: 'Least-squares mean body-weight change', result: '−24.2% vs −2.1% (placebo)',
  note: 'The primary endpoint was at 24 weeks. These are the 48-week results.',
  pmid: '37366315',
}

// A PubChem deposit may describe a different charge state from the monograph.
function catalogMass(slug: string) {
  const weight = getPeptideBySlug(slug)?.molecularWeight
  return weight == null ? 'Unavailable' : weight + ' Da'
}

function massRow(a: string, b: string): CompareRow {
  return { dim: 'Molecular weight', a: catalogMass(a), b: catalogMass(b) }
}

const tb500Findings = [
  'TB-500 is an acetylated seven-residue fragment of thymosin β4',
  'Full-length thymosin β4 contains 43 residues',
  'The cell study tested the fragment and its breakdown products separately',
  'Only the breakdown product Ac-LKKTE significantly improved gap closure',
]

export const COMPARISONS: Comparison[] = [
  {
    slug: 'semaglutide-vs-tirzepatide',
    incretinFigures: 'Receptor activity across three incretins',
    updated: '2026-12-12',
    aSlug: 'semaglutide',
    bSlug: 'tirzepatide',
    aName: 'Semaglutide',
    bName: 'Tirzepatide',
    aPill: 'GLP-1R · FDA approved',
    bPill: 'GIP/GLP-1R · FDA approved',
    metaTitle:
      'Semaglutide vs Tirzepatide — Trial Data',
    metaDescription:
      'Research comparison of semaglutide (Ozempic/Wegovy) and tirzepatide (Mounjaro/Zepbound) — mechanism differences (GLP-1R mono vs GIP/GLP-1R dual agonism), head-to-head trial data, synthesis complexity, and the case for retatrutide.',
    keywords: [
      'semaglutide vs tirzepatide',
      'ozempic vs mounjaro',
      'wegovy vs zepbound',
      'GLP-1 vs dual agonist',
      'SURMOUNT-5 results',
      'incretin comparison',
    ],
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'mechanism, trials, and key differences',
    intro: [
      'Both are once-weekly incretin agonists approved for type 2 diabetes and obesity — but different receptor targets, trial outcomes, and synthesis profiles distinguish them. This page covers what the research actually shows.',
    ],
    atAGlance: [
      { dim: 'Generic name', a: 'Semaglutide', b: 'Tirzepatide' },
      { dim: 'Brand names', a: 'Ozempic · Wegovy · Rybelsus', b: 'Mounjaro · Zepbound' },
      { dim: 'Developer', a: 'Novo Nordisk', b: 'Eli Lilly' },
      { dim: 'Receptor targets', a: 'GLP-1R only', b: 'GIP-R + GLP-1R' },
      { dim: 'Agonism class', a: 'Mono-agonist', b: 'Dual-agonist ("twincretin")' },
      { dim: 'Chain length', a: '31 amino acids', b: '39 amino acids' },
      { dim: 'Half-life', a: '~168 h (once-weekly)', b: '~120 h (once-weekly)' },
      { dim: 'Approved: T2D', a: 'Yes (2017, Ozempic)', b: 'Yes (2022, Mounjaro)' },
      { dim: 'Approved: obesity', a: 'Yes (2021, Wegovy)', b: 'Yes (2023, Zepbound)' },
      { dim: 'Mean weight change in separate trials', a: weightSummary('semaglutide'), b: weightSummary('tirzepatide') },
      { dim: 'Mean weight change in the same trial', a: '−13.7% (SURMOUNT-5 · 72 weeks)', b: '−20.2% (SURMOUNT-5 · 72 weeks)' },
      { dim: 'CV outcome trial', a: 'SELECT (MACE reduction confirmed)', b: 'SURPASS-CVOT (noninferior; not superior)' },
    ],
    columnSections: [
      {
        title: 'How the mechanisms differ',
        columns: [
          {
            heading: 'GLP-1R agonism (shared)',
            accent: 'neutral',
            points: [
              'Glucose-dependent insulin secretion from pancreatic β-cells',
              'Glucagon suppression from α-cells',
              'Slowed gastric emptying → prolonged satiety',
              'Hypothalamic appetite suppression via CNS GLP-1 receptors',
            ],
          },
          {
            heading: 'GIP-R agonism (tirzepatide only)',
            accent: 'b',
            points: [
              'Complementary insulinotropic signal through pancreatic GIPR',
              'Adipose-tissue signaling via GIPR — studied for lipid handling',
              'CNS GIP receptors reported to contribute to satiety in rodent work',
              'Dual-receptor engagement is the proposed basis for superior weight endpoints',
            ],
          },
        ],
      },
    ],
    trials: [
      weightTrial('semaglutide', 'Semaglutide'),
      weightTrial('tirzepatide', 'Tirzepatide'),
      { name: 'SURMOUNT-5', arm: 'Tirzepatide vs semaglutide', n: '751', duration: '72 wk', endpoint: 'Mean body-weight change (modified treatment-regimen estimand)', result: '−20.2% vs −13.7%', note: 'Mean weight change was −20.2% with tirzepatide and −13.7% with semaglutide.', pmid: '40353578' },
      { name: 'SELECT', arm: 'Semaglutide 2.4 mg', n: '17604', duration: '39.8 months mean follow-up', endpoint: 'MACE (intention-to-treat hazard ratio estimand)', result: '20% relative reduction vs placebo', note: 'Established CV benefit in obesity without T2D' },
      {
        name: 'SURPASS-CVOT', arm: 'Tirzepatide vs dulaglutide', n: '13,299 randomized',
        duration: 'up to 259 weeks', endpoint: 'Cardiovascular death, myocardial infarction or stroke (modified intention-to-treat hazard ratio estimand)',
        result: '12.2% vs 13.1% (HR 0.92, 95.3% CI 0.83–1.01)',
        note: 'The primary outcome occurred in 12.2% of participants on tirzepatide and 13.1% on dulaglutide (HR 0.92, 95.3% CI 0.83–1.01). Tirzepatide met the noninferiority criterion. The trial did not establish superiority.',
        pmid: '41406444',
      },
      {
        name: 'SURPASS-2', arm: 'Tirzepatide vs semaglutide', n: '1879', duration: '40 weeks',
        endpoint: 'Change in HbA1c in type 2 diabetes (treatment-regimen estimand)',
        result: '−2.30 vs −1.86 percentage points',
        note: 'Mean HbA1c fell by 2.30 percentage points in the tirzepatide 15 mg group and by 1.86 points in the semaglutide group. The comparator was semaglutide 1 mg for diabetes. This trial did not test the Wegovy obesity dose.',
        pmid: '34170647',
      },
    ],
    tables: [
      {
        title: 'Synthesis & manufacturing',
        note: 'A credible certificate of analysis is the minimum bar for research-grade material of either compound.',
        rows: [
          { dim: 'Chain length', a: '31 AA', b: '39 AA — more coupling cycles, more deletion impurities' },
          { dim: 'Receptor design', a: 'Native GLP-1 backbone with Aib substitutions', b: 'Chimeric GIP/GLP-1 — de novo pharmacophore' },
          { dim: 'Analytical', a: 'RP-HPLC + SEC + MS', b: 'Same, plus more complex impurity profile' },
        ],
      },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'In SURMOUNT-5, adults with obesity without diabetes had a greater mean weight reduction with tirzepatide than with semaglutide at 72 weeks. This direct comparison applies to the population and doses studied. Trial averages cannot predict individual results.',
        'Retatrutide also activates the glucagon receptor. SURMOUNT-5 did not include retatrutide, and its separate placebo-controlled trials cannot establish how it compares with either drug.',
      ],
    },
    faqs: [
      { q: 'What is the main difference between semaglutide and tirzepatide?', a: 'Semaglutide activates only the GLP-1 receptor (mono-agonism). Tirzepatide simultaneously activates both the GIP and GLP-1 receptors (dual agonism). This additional GIP-receptor engagement is associated with larger body-weight reductions in both placebo-controlled and direct head-to-head trials.' },
      { q: 'Which produces more weight loss — semaglutide or tirzepatide?', a: 'In the SURMOUNT-5 direct head-to-head trial, mean weight loss at 72 weeks was 20.2% with tirzepatide and 13.7% with semaglutide under the modified treatment-regimen estimand (PMID 40353578). The difference was statistically significant on the primary endpoint. Individual responses vary, and these are population means — not predictions for any individual.' },
      { q: 'Are Ozempic and Mounjaro the same as Wegovy and Zepbound?', a: 'Ozempic and Wegovy are both semaglutide at different doses: Ozempic (≤2 mg) for type 2 diabetes; Wegovy (2.4 mg) for chronic weight management. Mounjaro (≤15 mg) is tirzepatide for type 2 diabetes and Zepbound is tirzepatide for weight management. The active compound is the same in each pair; dose, labeling, and FDA indication differ.' },
      { q: 'What does GIP add to GLP-1 agonism?', a: 'GIP provides a complementary insulinotropic signal through pancreatic GIPR and potentially an adipose-tissue signal through peripheral GIPR. In tirzepatide, co-activation of both receptor types is hypothesized to produce synergistic satiety and metabolic effects exceeding GLP-1 agonism alone — supported by the magnitude of weight loss in trials.' },
      { q: 'How does retatrutide compare to both?', a: 'Retatrutide adds glucagon receptor activity to the GIP and GLP-1 targets of tirzepatide. It remains investigational. Its placebo-controlled studies cannot establish superiority over either drug.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Semaglutide', alternateName: 'Ozempic' },
      { name: 'Tirzepatide', alternateName: 'Mounjaro' },
    ],
  },
  {
    slug: 'cjc-1295-vs-ipamorelin',
    aSlug: 'cjc-1295-no-dac',
    bSlug: 'ipamorelin',
    aName: 'CJC-1295',
    bName: 'Ipamorelin',
    aPill: 'GHRH analog · GHRHR',
    bPill: 'GHRP · GHS-R1a',
    metaTitle:
      'CJC-1295 vs Ipamorelin — Mechanism & Synergy',
    metaDescription:
      'Research comparison of CJC-1295 (no DAC / with DAC) and ipamorelin — receptor differences (GHRHR vs GHS-R1a), why they are studied together, pulsatile vs sustained release, and compound profiles.',
    keywords: [
      'CJC-1295 vs ipamorelin',
      'CJC-1295 ipamorelin combination',
      'CJC-1295 no DAC vs with DAC',
      'GHRH vs GHRP',
      'growth hormone peptide comparison',
    ],
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'different receptors, synergistic outcome',
    intro: [
      'CJC-1295 and ipamorelin are not alternatives — they act on different receptor systems. Understanding why they are studied together requires understanding what each does alone.',
    ],
    atAGlance: [
      { dim: 'Receptor', a: 'GHRH receptor (GHRHR)', b: 'Ghrelin receptor (GHS-R1a)' },
      { dim: 'Pathway', a: 'cAMP / PKA cascade in somatotrophs', b: 'IP₃ / Ca²⁺ cascade in somatotrophs' },
      { dim: 'Natural ligand', a: 'GHRH (hypothalamic pulse)', b: 'Ghrelin (gut-derived, pulsatile)' },
      { dim: 'Chain length', a: '30 AA (no DAC) / 30 AA + DAC', b: '5 AA (pentapeptide)' },
      { dim: 'Half-life', a: '~30 min (no DAC) / ~6–8 days (DAC)', b: '~2 h' },
      { dim: 'GH release pattern', a: 'Pulsatile (no DAC) / Sustained (DAC)', b: 'Pulsatile' },
      { dim: 'Cortisol / ACTH effect', a: 'Minimal', b: 'Minimal (key selectivity feature)' },
      { dim: 'Prolactin effect', a: 'Minimal', b: 'Minimal' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
      { dim: 'WADA status', a: 'Prohibited (S2)', b: 'Prohibited (S2)' },
    ],
    proseSections: [
      {
        title: 'Why they are studied together',
        paragraphs: [
          'Pituitary somatotrophs — the cells that synthesize and secrete GH — carry receptor sites for both GHRH and ghrelin. CJC-1295 occupies the GHRH receptor (a cAMP/PKA signal) while ipamorelin occupies the ghrelin receptor (an IP₃/Ca²⁺ signal). When both arrive at the same somatotroph simultaneously, the two intracellular cascades amplify each other, producing a combined GH pulse substantially larger than additive.',
          'That synergy is the primary rationale for studying the pair as a combination rather than individually — each contributes a distinct, convergent signal.',
        ],
      },
      {
        title: 'DAC vs no-DAC, and ipamorelin’s selectivity',
        paragraphs: [
          'The DAC (Drug Affinity Complex) addition extends CJC-1295’s half-life from ~30 minutes to ~6–8 days by allowing covalent binding to serum albumin. No-DAC produces brief, pulsatile GH pulses compatible with natural rhythm; DAC produces sustained GH/IGF-1 elevation but blunts pulsatility.',
          'Ipamorelin’s distinguishing feature among GHRPs is selectivity: earlier GHRPs (GHRP-6, hexarelin) release GH alongside ACTH, cortisol, and prolactin, whereas ipamorelin activates GHS-R1a with high selectivity — the main reason it is the most widely used GHRP in combination research.',
        ],
      },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'These are complements, not competitors: different receptors converging on the same somatotroph, studied together for a synergistic GH pulse. Both have receptor-binding and GH-release characterization plus some human PK/PD data (stronger for CJC-1295); endpoints like body composition rest on thinner, smaller-trial evidence. Neither is FDA-approved, and both are WADA-prohibited (S2).',
      ],
    },
    faqs: [
      { q: 'What is the main difference between CJC-1295 and ipamorelin?', a: 'They act on entirely different receptors. CJC-1295 (a GHRH analog) binds the GHRH receptor via a cAMP/PKA cascade. Ipamorelin (a GHRP) binds the ghrelin receptor (GHS-R1a) via an IP₃/Ca²⁺ cascade. Because the two pathways converge downstream on the same pituitary somatotroph, combining them produces synergistically larger GH pulses than either alone.' },
      { q: 'Why are CJC-1295 and ipamorelin often studied together?', a: 'When a GHRH-receptor signal (CJC-1295) and a ghrelin-receptor signal (ipamorelin) arrive at the same pituitary somatotroph simultaneously, the two intracellular cascades amplify each other. The combined GH pulse is substantially larger than additive. This synergy is the primary rationale for studying them as a combination.' },
      { q: 'What is the difference between CJC-1295 with DAC and without DAC?', a: 'The DAC addition extends half-life from ~30 minutes (no DAC) to ~6–8 days (DAC) via covalent binding to serum albumin. No-DAC produces brief, pulsatile GH pulses compatible with natural GH rhythm; DAC produces sustained GH and IGF-1 elevation but blunts pulsatility. The choice depends on whether pulsatile or sustained exposure is the endpoint of interest.' },
      { q: 'What makes ipamorelin selective compared to other GHRPs?', a: 'Earlier GHRPs (GHRP-6, hexarelin) release GH alongside ACTH, cortisol, and prolactin. Ipamorelin activates GHS-R1a with high selectivity, releasing GH without meaningfully raising the others — the primary reason it is the most widely used GHRP in combination research.' },
      { q: 'Are CJC-1295 and ipamorelin FDA-approved?', a: 'No. Neither compound is FDA-approved. Both are prohibited by the World Anti-Doping Agency under category S2 (Peptide Hormones). The only currently approved GH-axis peptide in this catalog is tesamorelin (Egrifta), for a specific HIV-related indication.' },
      { q: 'What is the evidence base for CJC-1295 and ipamorelin?', a: 'Both have pharmacological characterization data (receptor binding, GH release curves) and some human PK/PD data — peer-reviewed human PK exists for CJC-1295. Evidence for specific endpoints like body composition is thinner, mostly from small trials or case series. Neither has completed Phase 3 trials.' },
    ],
    relatedAreas: ['growth-hormone-axis', 'longevity-aging'],
    about: [{ name: 'CJC-1295' }, { name: 'Ipamorelin' }],
  },
  {
    slug: 'bpc-157-vs-tb-500',
    aSlug: 'bpc-157',
    bSlug: 'tb-500',
    aName: 'BPC-157',
    bName: 'TB-500',
    aPill: 'Pentadecapeptide · tissue repair',
    bPill: 'Thymosin β4 fragment · cell study',
    metaTitle:
      'BPC-157 vs TB-500 — Repair Pathways',
    metaDescription:
      'Research comparison of BPC-157 and TB-500 — distinct repair mechanisms (angiogenesis/cytoprotection vs actin regulation and cell migration), origins, evidence base, and why they are often studied together.',
    keywords: [
      'BPC-157 vs TB-500',
      'BPC-157 TB-500 stack',
      'BPC-157 mechanism',
      'TB-500 thymosin beta-4',
      'peptide repair comparison',
    ],
    breadcrumb: { label: 'Healing & Repair', href: '/catalog/category/healing-repair' },
    headline: 'tendon injury in rats and gap closure in cells',
    intro: [
      'The featured BPC-157 paper examined injured tendons in rats. The TB-500 paper tested whether cells closed a gap in culture. The distinction between TB-500 and its breakdown products matters when interpreting that experiment.',
    ],
    atAGlance: [
      { dim: 'Origin', a: 'Stable fragment of body-protection compound (gastric)', b: 'Synthetic fragment of thymosin β4' },
      { dim: 'Chain length', a: '15 residues', b: '7 residues (Ac-LKKTETQ)' },
      { dim: 'Featured model', a: 'Achilles tendon injury in rats', b: 'Cultured fibroblasts' },
      { dim: 'Measured outcomes', a: 'Tendon strength and limb function', b: 'Gap closure in a cell layer' },
      { dim: 'Study material', a: 'BPC-157', b: 'TB-500 and its breakdown products' },
      { dim: 'Evidence base', a: 'Mostly animal studies and small uncontrolled human reports', b: 'Preclinical studies of the fragment and its metabolites' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
      { dim: 'WADA status', a: 'Prohibited (S0)', b: 'Prohibited (S2)' },
    ],
    columnSections: [
      {
        title: 'What researchers studied',
        columns: [
          {
            heading: 'BPC-157 — angiogenesis & cytoprotection',
            accent: 'a',
            points: [
              'Reported upregulation of VEGFR2, promoting new-vessel formation',
              'Modulation of the nitric-oxide system and several growth-factor pathways',
              'Cytoprotective effects studied prominently in GI-tract models',
              'Preclinical focus on tendon, ligament, and gut-lining repair',
            ],
          },
          {
            heading: 'TB-500 — fragment and breakdown products',
            accent: 'b',
            points: tb500Findings,
          },
        ],
      },
    ],
    proseSections: [
      {
        title: 'What the two studies measured',
        paragraphs: [
          'The BPC-157 researchers measured tendon strength and limb function after an Achilles tendon injury in rats (PMID 14554208). The experiment cannot establish whether people recover faster.',
          'In a fibroblast assay, TB-500 itself did not significantly improve gap closure compared with the control. Only its breakdown product Ac-LKKTE did (PMID 38382158). Results for full-length thymosin β4 cannot establish the effects of this fragment.',
        ],
      },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'Neither paper tested the two compounds together. The results cannot establish a combined effect or show that either compound improves healing in people. This comparison is for research and education only.',
      ],
    },
    faqs: [
      { q: 'What is the difference between BPC-157 and TB-500?', a: 'BPC-157 is a 15-residue peptide studied in animal models of tissue injury. TB-500 is an acetylated fragment of thymosin β4. In the featured cell study only its breakdown product Ac-LKKTE significantly improved gap closure.' },
      { q: 'Are BPC-157 and TB-500 used together?', a: 'Neither featured study tested the combination. Their findings cannot establish a benefit from combining the compounds. This page is a research reference, not a protocol.' },
      { q: 'Is BPC-157 or TB-500 FDA-approved?', a: 'Neither is FDA-approved for any indication. Both are research compounds and prohibited in sport by the World Anti-Doping Agency.' },
      { q: 'Is TB-500 the same as thymosin β4?', a: 'No. The TB-500 study tested the acetylated seven-residue fragment Ac-LKKTETQ. Full-length thymosin β4 has 43 residues. Studies of one cannot establish the effects of the other.' },
    ],
    relatedAreas: ['wound-healing'],
    about: [{ name: 'BPC-157' }, { name: 'TB-500', alternateName: 'Thymosin beta-4 fragment' }],
  },
  {
    slug: 'retatrutide-vs-tirzepatide',
    aSlug: 'retatrutide',
    bSlug: 'tirzepatide',
    aName: 'Retatrutide',
    bName: 'Tirzepatide',
    aPill: 'Triple agonist · investigational',
    bPill: 'Dual agonist · FDA approved',
    metaTitle:
      'Retatrutide vs Tirzepatide — Triple vs Dual',
    metaDescription:
      'Research comparison of retatrutide (GIP/GLP-1/glucagon triple agonist) and tirzepatide (GIP/GLP-1 dual agonist) — what the glucagon arm adds, trial weight-loss data, and approval status.',
    keywords: [
      'retatrutide vs tirzepatide',
      'triple agonist vs dual agonist',
      'retatrutide weight loss',
      'LY3437943 vs tirzepatide',
      'glucagon GLP-1 GIP',
    ],
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'triple vs dual incretin agonism',
    intro: [
      'Both are Eli Lilly incretin agonists, but retatrutide adds a third receptor — glucagon — to tirzepatide’s GIP/GLP-1 dual mechanism. Tirzepatide is FDA-approved; retatrutide is investigational. This page covers what the added glucagon agonism does and what the trials show.',
    ],
    atAGlance: [
      { dim: 'Receptor targets', a: 'GIP-R + GLP-1R + glucagon-R', b: 'GIP-R + GLP-1R' },
      { dim: 'Agonism class', a: 'Triple agonist', b: 'Dual agonist ("twincretin")' },
      { dim: 'Developer', a: 'Eli Lilly (LY3437943)', b: 'Eli Lilly' },
      { dim: 'Approval status', a: 'Investigational (Phase 3 — TRIUMPH program)', b: 'FDA approved (Mounjaro 2022 · Zepbound 2023)' },
      { dim: 'Mean weight change in separate trials', a: weightSummary('retatrutide'), b: weightSummary('tirzepatide') },
      { dim: 'Glucagon arm', a: 'Adds energy expenditure + hepatic lipolysis', b: 'None' },
      { dim: 'Maturity of evidence', a: 'Phase 3 results reported in TRIUMPH-4', b: 'Multiple completed Phase 3 trials' },
    ],
    columnSections: [
      {
        title: 'What the third receptor adds',
        columns: [
          {
            heading: 'Shared GIP + GLP-1 (both)',
            accent: 'neutral',
            points: [
              'GLP-1: glucose-dependent insulin, glucagon suppression, satiety',
              'GIP: complementary insulinotropic + adipose signaling',
              'Together drive the appetite and glycemic effects of the dual class',
            ],
          },
          {
            heading: 'Glucagon agonism (retatrutide only)',
            accent: 'a',
            points: [
              'Increases energy expenditure beyond appetite suppression alone',
              'Promotes hepatic lipolysis — studied for liver-fat reduction',
              'Researchers are studying how glucagon signaling affects energy expenditure',
              'Requires careful glycemic balancing against GLP-1/GIP insulinotropic effects',
            ],
          },
        ],
      },
    ],
    trials: [
      retatrutidePhase2,
      weightTrial('tirzepatide', 'Tirzepatide'),
      weightTrial('retatrutide', 'Retatrutide'),
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'TRIUMPH-4 compared retatrutide with placebo in adults with painful knee osteoarthritis. Its results cannot establish superiority over tirzepatide in SURMOUNT-1. Tirzepatide has FDA-approved indications. Retatrutide remains investigational. Trial averages cannot predict an individual response.',
      ],
    },
    faqs: [
      { q: 'What is the difference between retatrutide and tirzepatide?', a: 'Tirzepatide activates the GIP and GLP-1 receptors. Retatrutide also activates the glucagon receptor. Separate placebo-controlled trials cannot isolate the contribution of that third receptor to weight change.' },
      { q: 'Is retatrutide more effective than tirzepatide for weight loss?', a: 'TRIUMPH-4 and SURMOUNT-1 each compared one drug with placebo. TRIUMPH-4 enrolled adults with painful knee osteoarthritis and followed them for 68 weeks. SURMOUNT-1 followed a different population for 72 weeks. These trials cannot establish which drug causes more weight loss.' },
      { q: 'Is retatrutide FDA-approved?', a: 'No. Retatrutide (LY3437943) is investigational and in Phase 3 trials (the TRIUMPH program). Tirzepatide is FDA-approved as Mounjaro (type 2 diabetes, 2022) and Zepbound (chronic weight management, 2023).' },
      { q: 'What does glucagon-receptor agonism add?', a: 'Beyond the appetite suppression and glycemic control of GLP-1/GIP, glucagon-receptor agonism is studied for increased energy expenditure and hepatic lipolysis (liver-fat reduction). The trade-off is that glucagon can raise glucose, so a triple agonist must balance it against the insulinotropic GLP-1/GIP signals.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Retatrutide', alternateName: 'LY3437943' },
      { name: 'Tirzepatide', alternateName: 'Mounjaro' },
    ],
  },
  {
    slug: 'cjc-1295-vs-sermorelin',
    aSlug: 'cjc-1295-with-dac',
    bSlug: 'sermorelin',
    aName: 'CJC-1295',
    bName: 'Sermorelin',
    aPill: 'GHRH analog · extended half-life',
    bPill: 'GHRH(1-29) · short-acting',
    metaTitle:
      'CJC-1295 vs Sermorelin — GHRH Half-Life',
    metaDescription:
      'Both are GHRH analogs that prompt natural GH release. Sermorelin is the short-acting GHRH(1-29) fragment; CJC-1295 with DAC binds albumin for a multi-day half-life. A cited research comparison.',
    keywords: [
      'CJC-1295 vs sermorelin',
      'GHRH analog comparison',
      'sermorelin half-life',
      'CJC-1295 DAC',
      'growth hormone peptide comparison',
    ],
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'same GHRH backbone, different duration',
    intro: [
      'CJC-1295 and sermorelin are built on the same GHRH(1-29) sequence and act on the same receptor — the difference is how long each one lasts, and what that does to the GH pulse.',
    ],
    atAGlance: [
      { dim: 'Class', a: 'Modified GHRH(1-29) analog', b: 'Native GHRH(1-29) fragment' },
      { dim: 'Receptor', a: 'GHRH receptor (GHRHR)', b: 'GHRH receptor (GHRHR)' },
      { dim: 'Half-life', a: '~30 min (no DAC) / ~6–8 days (DAC)', b: '~minutes' },
      { dim: 'GH release pattern', a: 'Pulsatile (no DAC) / sustained (DAC)', b: 'Discrete physiologic pulse' },
      { dim: 'Pulsatility preserved', a: 'Yes (no DAC) / blunted (DAC)', b: 'Yes' },
      { dim: 'Key modification', a: 'DPP-4-resistant substitutions ± albumin-binding DAC', b: 'None (unmodified fragment)' },
      { dim: 'Pituitary feedback', a: 'Preserved', b: 'Preserved (somatostatin feedback intact)' },
      { dim: 'FDA approval', a: 'None (research compound)', b: 'Approved 1990 (Geref), since discontinued' },
      { dim: 'Commonly paired with', a: 'A GHRP (e.g. ipamorelin)', b: 'A GHRP' },
    ],
    proseSections: [
      {
        title: 'Why duration is the whole story',
        paragraphs: [
          'Sermorelin is the first 29 amino acids of GHRH — the shortest fragment that keeps full GH-releasing activity. It binds GHRHR on pituitary somatotrophs, activating the cAMP cascade to release the body’s own GH in a short, discrete pulse. That brevity is a feature: it preserves the natural somatostatin feedback loop and circadian rhythm of GH secretion.',
          'CJC-1295 starts from that same backbone but adds DPP-4-resistant substitutions and, in the DAC form, a Drug Affinity Complex that binds serum albumin — extending the half-life to roughly 6–8 days (Teichman et al., 2006). The trade-off is physiologic: sustained GHRHR exposure raises baseline GH and IGF-1 but blunts the pulsatility that sermorelin keeps intact.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These are the same molecule family at two ends of a duration spectrum. Sermorelin offers the most physiologic, pulse-preserving profile and has an actual (if discontinued) approval history; CJC-1295 with DAC offers sustained elevation at the cost of natural pulsatility. Both are studied alongside a GHRP, where GHRH and ghrelin-receptor signals converge for a larger combined pulse. Neither is a current FDA-approved therapy for the uses discussed here.',
      ],
    },
    faqs: [
      { q: 'What is the difference between CJC-1295 and sermorelin?', a: 'Both are GHRH analogs that stimulate the pituitary to release growth hormone. Sermorelin is the native GHRH(1-29) fragment with a half-life of minutes, producing a short pulse. CJC-1295 is a stabilized version of the same backbone; with a DAC it binds albumin and lasts roughly 6–8 days.' },
      { q: 'Which is more physiologic?', a: 'Sermorelin. Its short half-life produces a discrete GH pulse that preserves the natural somatostatin feedback loop. CJC-1295 with DAC raises baseline GH and IGF-1 but blunts that pulsatility.' },
      { q: 'Is either FDA-approved?', a: 'Sermorelin was approved in 1990 (Geref) for GH-deficiency evaluation and pediatric use but was later discontinued commercially. CJC-1295 is a research compound and is not FDA-approved. This page is a research and educational reference.' },
      { q: 'Why are they paired with a GHRP?', a: 'GHRH analogs (like these) and GHRPs act on different receptors on the same pituitary cells. Combining them is studied for synergistic GH release that exceeds either alone.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'CJC-1295' },
      { name: 'Sermorelin', alternateName: 'GRF 1-29' },
    ],
  },
  {
    slug: 'ipamorelin-vs-hexarelin',
    aSlug: 'ipamorelin',
    bSlug: 'hexarelin',
    aName: 'Ipamorelin',
    bName: 'Hexarelin',
    aPill: 'GHRP · selective',
    bPill: 'GHRP · potent',
    metaTitle:
      'Ipamorelin vs Hexarelin — Selectivity',
    metaDescription:
      'Both are GHRPs acting on the ghrelin receptor. Ipamorelin releases GH cleanly without raising cortisol or prolactin; hexarelin is more potent but less selective. A cited research comparison.',
    keywords: [
      'ipamorelin vs hexarelin',
      'GHRP comparison',
      'selective growth hormone secretagogue',
      'hexarelin cortisol prolactin',
      'ghrelin receptor peptide',
    ],
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'selectivity versus potency',
    intro: [
      'Ipamorelin and hexarelin are both GHRPs that act on the ghrelin receptor (GHS-R1a) — but they sit at opposite ends of a selectivity-versus-potency trade-off.',
    ],
    atAGlance: [
      { dim: 'Class', a: 'Pentapeptide GHRP', b: 'Hexapeptide GHRP (GHRP-6 analog)' },
      { dim: 'Receptor', a: 'GHS-R1a (ghrelin receptor)', b: 'GHS-R1a + CD36' },
      { dim: 'GH potency', a: 'Moderate, selective', b: 'High — strongest of common GHRPs' },
      { dim: 'Cortisol / ACTH', a: 'Minimal (selective)', b: 'Can elevate' },
      { dim: 'Prolactin', a: 'Minimal', b: 'Can elevate' },
      { dim: 'Receptor desensitization', a: 'Lower', b: 'Greater' },
      { dim: 'Notable extra activity', a: '—', b: 'CD36-mediated cardioprotection (preclinical)' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
      { dim: 'Characterizing study', a: 'Raun et al., 1998', b: 'GHRP-6 analog literature' },
    ],
    proseSections: [
      {
        title: 'The trade-off in one line',
        paragraphs: [
          'Ipamorelin was characterized as the first GHRP to release GH without meaningfully raising ACTH, cortisol, or prolactin (Raun et al., 1998, Eur J Endocrinol) — a “clean” selective profile that also shows less receptor desensitization over repeated exposure. That selectivity is its defining research feature.',
          'Hexarelin releases more GH per dose than GHRP-2, GHRP-6, or ipamorelin, making it the more potent secretagogue — but it recruits cortisol and prolactin and desensitizes the receptor faster. It also carries a distinct research thread: CD36-mediated cardioprotective effects independent of GH release.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'If the research question prioritizes a clean, sustainable GH signal, ipamorelin’s selectivity is the draw. If it prioritizes raw GH output (or the separate CD36 / cardiac line of inquiry), hexarelin is the more potent but less selective tool. Both act on the same receptor, both are commonly studied with a GHRH analog, and neither is FDA-approved.',
      ],
    },
    faqs: [
      { q: 'What is the difference between ipamorelin and hexarelin?', a: 'Both are GHRPs acting on the ghrelin receptor (GHS-R1a). Ipamorelin is selective, releasing GH without meaningfully raising cortisol or prolactin. Hexarelin is more potent but also elevates cortisol and prolactin and desensitizes the receptor faster.' },
      { q: 'Why is ipamorelin called “selective”?', a: 'In its characterizing study (Raun et al., 1998), ipamorelin released GH without the ACTH and cortisol increases seen with earlier GHRPs, earning it the description “the first selective growth hormone secretagogue.”' },
      { q: 'What is hexarelin’s CD36 connection?', a: 'Beyond GH release, hexarelin binds the CD36 receptor, through which preclinical studies report cardioprotective effects independent of growth hormone.' },
      { q: 'Are either FDA-approved?', a: 'No. Both are research compounds and are not FDA-approved; both are also prohibited in sport. This page is a research and educational reference.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'Ipamorelin' },
      { name: 'Hexarelin' },
    ],
  },
  {
    slug: 'semax-vs-selank',
    aSlug: 'semax',
    bSlug: 'selank',
    aName: 'Semax',
    bName: 'Selank',
    aPill: 'ACTH(4-10) analog · nootropic',
    bPill: 'Tuftsin analog · anxiolytic',
    metaTitle: 'Semax vs Selank — Focus vs Calm',
    metaDescription:
      'Semax (an ACTH(4-10) analog) is studied for cognition and BDNF; Selank (a tuftsin analog) for anxiety via GABA / serotonin. A cited research comparison of the two Russian neuropeptides.',
    keywords: [
      'semax vs selank',
      'nootropic peptide comparison',
      'semax BDNF',
      'selank anxiety',
      'russian neuropeptides',
    ],
    breadcrumb: { label: 'Cognitive Peptides', href: '/cognitive-peptides' },
    headline: 'sharpen versus soothe',
    intro: [
      'Semax and Selank are often lumped together as Russian “nootropic” peptides, but they target different problems — cognition and focus versus anxiety and stress.',
    ],
    atAGlance: [
      { dim: 'Derived from', a: 'ACTH(4-10)', b: 'Tuftsin' },
      { dim: 'Primary research focus', a: 'Cognition, focus, neuroprotection', b: 'Anxiety, stress resilience' },
      { dim: 'Key mechanism', a: 'BDNF / trkB upregulation; dopaminergic & serotonergic tone', b: 'GABAergic & serotonergic modulation; enkephalinase inhibition' },
      { dim: 'HPA (stress) axis', a: 'Not activated', b: 'Not activated' },
      { dim: 'Sedation / dependence', a: 'No', b: 'No (unlike benzodiazepines)' },
      { dim: 'Common form', a: 'Intranasal (research)', b: 'Intranasal (research)' },
      { dim: 'Russian clinical status', a: 'Approved (stroke, cognition, optic nerve)', b: 'Approved (anxiety)' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
    ],
    proseSections: [
      {
        title: 'Two peptides, two jobs',
        paragraphs: [
          'Semax, an ACTH(4-10) analog, is studied for upregulating BDNF and trkB in the hippocampus and basal forebrain (Dolotov et al., 2006) and for enhancing dopaminergic and serotonergic signaling — without activating the stress axis. That profile underlies its association with attention, memory, and neuroprotection; it is approved in Russia for stroke, cognitive impairment, and optic-nerve disease.',
          'Selank, derived from the immunopeptide tuftsin, is studied for anxiolytic effects via GABAergic and serotonergic modulation, with clinical reports of benzodiazepine-comparable anxiety relief but without sedation or dependence. The simplest model: Semax sharpens, Selank soothes — which is why the two are frequently studied as a complementary pair.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These are complements, not substitutes: Semax for cognition / neuroprotection, Selank for anxiety / calm. Both avoid the HPA-axis activation and dependence concerns of older agents in their respective spaces. The important caveat for both is evidence quality — most controlled data are Russian-language, and independent Western replication is limited. Neither is FDA-approved.',
      ],
    },
    faqs: [
      { q: 'What is the difference between Semax and Selank?', a: 'Semax is an ACTH(4-10) analog studied for cognition, focus and neuroprotection via BDNF upregulation. Selank is a tuftsin analog studied for anxiety via GABAergic and serotonergic modulation. A simple model: Semax to sharpen, Selank to soothe.' },
      { q: 'Can they be used together?', a: 'In the research literature they are often studied as a complementary pair — Semax for cognitive / neuroprotective endpoints and Selank for anxiety — because their mechanisms and targets differ.' },
      { q: 'Do they cause sedation or dependence?', a: 'Research interest in both centers on effects without the sedation, tolerance, or withdrawal associated with classic agents (e.g. benzodiazepines for Selank), and neither activates the HPA stress axis.' },
      { q: 'Are they FDA-approved?', a: 'No. Both are approved and used in Russia but are research compounds elsewhere and not FDA-approved. Western peer-reviewed replication is limited. This page is a research and educational reference.' },
    ],
    relatedAreas: ['cognition-neuroprotection', 'anxiety-mood'],
    about: [
      { name: 'Semax' },
      { name: 'Selank' },
    ],
  },
  {
    slug: 'pt-141-vs-kisspeptin',
    aSlug: 'pt-141',
    bSlug: 'kisspeptin-10',
    aName: 'PT-141',
    bName: 'Kisspeptin',
    aPill: 'Melanocortin agonist · MC3R/MC4R',
    bPill: 'KISS1R / GPR54 · GnRH axis',
    metaTitle:
      'PT-141 vs Kisspeptin — Arousal vs GnRH Axis',
    metaDescription:
      'PT-141 (bremelanotide) acts on brain melanocortin receptors for acute arousal; kisspeptin drives the upstream GnRH hormone axis. A cited research comparison of two approaches to sexual function.',
    keywords: [
      'PT-141 vs kisspeptin',
      'bremelanotide vs kisspeptin',
      'melanocortin vs GnRH',
      'sexual function peptide comparison',
      'kisspeptin GnRH',
    ],
    breadcrumb: { label: 'Sexual & Reproductive', href: '/research-areas/sexual-reproductive' },
    headline: 'central arousal versus the hormone axis',
    intro: [
      'PT-141 and kisspeptin are both studied for sexual function, but through entirely different systems — central melanocortin arousal versus the upstream reproductive-hormone axis.',
    ],
    atAGlance: [
      { dim: 'Structure', a: 'Cyclic heptapeptide (α-MSH analog)', b: 'Hypothalamic neuropeptide' },
      { dim: 'Receptor', a: 'Melanocortin MC3R / MC4R (CNS)', b: 'KISS1R / GPR54 (GnRH neurons)' },
      { dim: 'Pathway', a: 'Central arousal, hormone-independent', b: 'GnRH → LH / FSH → sex steroids' },
      { dim: 'Research framing', a: 'Acute central desire', b: 'Hormonal-axis regulation' },
      { dim: 'Onset', a: 'Acute', b: 'Physiologic (axis-driven)' },
      { dim: 'FDA status', a: 'Approved (Vyleesi, HSDD in premenopausal women)', b: 'Investigational' },
      { dim: 'Characterizing work', a: 'Molinoff / Diamond et al., 2003', b: 'KISS1R / GnRH endocrinology' },
    ],
    proseSections: [
      {
        title: 'Two levels of the same system',
        paragraphs: [
          'PT-141 (bremelanotide) is a cyclic α-MSH analog that acts in the brain on melanocortin MC3R / MC4R receptors to generate sexual arousal independent of the reproductive hormone axis — an acute, central, on-demand mechanism (Molinoff / Diamond et al., 2003). It is FDA-approved (Vyleesi) for hypoactive sexual desire disorder in premenopausal women.',
          'Kisspeptin works one level upstream: it signals through KISS1R / GPR54 on GnRH neurons, increasing GnRH pulsatility and downstream LH, FSH, and sex-steroid production — and, via limbic KISS1R expression, contributes directly to sexual motivation. So PT-141 addresses acute central arousal, while kisspeptin addresses the hormonal regulation of the reproductive axis.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These answer different research questions. PT-141 is the tool for acute central arousal and is the only one of the two with an FDA approval; kisspeptin is the tool for probing or restoring the GnRH hormone axis and remains investigational. They are not interchangeable, and in principle act on complementary parts of the same overall system.',
      ],
    },
    faqs: [
      { q: 'What is the difference between PT-141 and kisspeptin?', a: 'PT-141 (bremelanotide) is a melanocortin MC3R/MC4R agonist that produces acute central sexual arousal independent of reproductive hormones. Kisspeptin acts on KISS1R/GPR54 on GnRH neurons to drive the reproductive hormone axis (GnRH, LH, FSH, sex steroids). Different systems, different research uses.' },
      { q: 'Is PT-141 FDA-approved?', a: 'Yes — bremelanotide (PT-141) is FDA-approved as Vyleesi for hypoactive sexual desire disorder in premenopausal women. Kisspeptin remains investigational.' },
      { q: 'How does kisspeptin affect sexual function?', a: 'Kisspeptin stimulates GnRH pulsatility and downstream LH / FSH and sex-steroid secretion, and KISS1R is also expressed in limbic brain regions, which is studied as a direct route to sexual motivation.' },
      { q: 'Is this medical advice?', a: 'No — this page is a research and educational reference, not medical advice or a dosing protocol.' },
    ],
    relatedAreas: ['sexual-reproductive'],
    about: [
      { name: 'PT-141', alternateName: 'Bremelanotide' },
      { name: 'Kisspeptin-10' },
    ],
  },
  {
    slug: 'melanotan-2-vs-melanotan-1',
    aSlug: 'melanotan-2',
    bSlug: 'melanotan-1',
    aName: 'Melanotan II',
    bName: 'Melanotan I (Afamelanotide)',
    aPill: 'Non-selective MC1–5R agonist',
    bPill: 'MC1R-selective · FDA-approved',
    metaTitle:
      'Melanotan I vs II — MC1R Selectivity',
    metaDescription:
      'Afamelanotide (Melanotan I) is MC1R-selective and FDA-approved; Melanotan II is non-selective and activates MC4R, driving side effects. A cited melanocortin research comparison.',
    keywords: [
      'melanotan 1 vs melanotan 2',
      'afamelanotide vs melanotan II',
      'MC1R selectivity',
      'melanocortin receptor comparison',
      'melanotan side effects',
    ],
    breadcrumb: { label: 'Melanocortin Peptides', href: '/melanocortin' },
    headline: 'selectivity is the whole difference',
    intro: [
      'Both are α-MSH analogs studied for pigmentation, but they differ in receptor selectivity — and that difference explains Melanotan II’s notorious side-effect profile.',
    ],
    atAGlance: [
      { dim: 'Structure', a: '7-aa cyclic truncated analog', b: '13-aa linear α-MSH analog' },
      { dim: 'Receptor profile', a: 'Non-selective: MC1R / MC3R / MC4R / MC5R', b: 'MC1R-selective (~1000× lower MC3R/MC4R)' },
      { dim: 'Primary effect', a: 'Pigmentation + MC4R central effects', b: 'Pigmentation via MC1R' },
      { dim: 'Notable side effects', a: 'Nausea, flushing, spontaneous erections (MC4R)', b: 'Fewer off-target effects' },
      { dim: 'FDA status', a: 'Not approved', b: 'Approved (Scenesse) for EPP photoprotection' },
      { dim: 'Characterizing work', a: 'Dorr et al., 1996 (Phase I)', b: 'Afamelanotide / Scenesse program' },
    ],
    proseSections: [
      {
        title: 'Why selectivity drives safety',
        paragraphs: [
          'Both peptides activate Gs-coupled melanocortin receptors, raising cAMP to drive melanin production. Afamelanotide (Melanotan I) is a 13-amino-acid analog highly selective for MC1R — roughly 1000-fold lower affinity for MC3R / MC4R — so its action stays largely confined to pigmentation. It is FDA-approved as Scenesse for photoprotection in erythropoietic protoporphyria.',
          'Melanotan II is a truncated 7-amino-acid cyclic analog with much less selectivity, also hitting MC4R centrally. In a 1996 Phase I study (Dorr et al.) it produced tanning alongside dose-dependent nausea, flushing, and spontaneous erections — effects consistent with MC4R activation. Those off-target effects are why MT-II never reached approval: they can’t be cleanly separated from the tan.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'The two are a textbook case of selectivity determining safety. Afamelanotide’s MC1R selectivity gives it a clean enough profile to be an approved drug; Melanotan II’s non-selectivity drives both its broader effects and its side effects, and it remains unapproved. This page is a research and educational reference, not a usage recommendation.',
      ],
    },
    faqs: [
      { q: 'What is the difference between Melanotan I and Melanotan II?', a: 'Melanotan I (afamelanotide) is a 13-amino-acid analog highly selective for the MC1R receptor and is FDA-approved as Scenesse. Melanotan II is a truncated cyclic analog that activates MC1R, MC3R, MC4R and MC5R non-selectively; its MC4R activity drives side effects, and it is not approved.' },
      { q: 'Why does Melanotan II cause more side effects?', a: 'Because it is non-selective and activates MC4R in the brain, producing nausea, flushing and spontaneous erections (documented in Dorr et al., 1996) that cannot be cleanly separated from its pigmentation effect.' },
      { q: 'Is either FDA-approved?', a: 'Afamelanotide (Melanotan I) is FDA-approved as Scenesse for photoprotection in erythropoietic protoporphyria. Melanotan II is not FDA-approved. This page is a research and educational reference.' },
      { q: 'Do both cause tanning?', a: 'Both stimulate melanin production through MC1R. Melanotan I does so selectively; Melanotan II does so along with broader, non-selective melanocortin effects.' },
    ],
    relatedAreas: ['skin-hair'],
    about: [
      { name: 'Melanotan II', alternateName: 'MT-II' },
      { name: 'Afamelanotide', alternateName: 'Melanotan I' },
    ],
  },
  {
    slug: 'ghk-cu-vs-ahk-cu',
    aSlug: 'ghk-cu',
    bSlug: 'ahk-cu',
    aName: 'GHK-Cu',
    bName: 'AHK-Cu',
    aPill: 'Copper tripeptide · skin',
    bPill: 'Copper tripeptide · hair',
    metaTitle:
      'GHK-Cu vs AHK-Cu — Skin vs Hair Copper',
    metaDescription:
      'GHK-Cu and AHK-Cu share copper-binding chemistry but target different tissue — skin remodeling vs the hair follicle. How they compare, and where the non-copper peptide Matrixyl fits. Cited.',
    keywords: [
      'GHK-Cu vs AHK-Cu',
      'copper peptide comparison',
      'GHK-Cu vs Matrixyl',
      'copper peptide hair',
      'copper peptide skin',
    ],
    breadcrumb: { label: 'Cosmetic Peptides', href: '/catalog/category/cosmetic' },
    headline: 'same copper chemistry, different target tissue',
    intro: [
      '"Copper peptide" gets used as one term, but GHK-Cu and AHK-Cu are distinct molecules with different target tissue — and Matrixyl, often grouped with them, is not a copper peptide at all.',
    ],
    atAGlance: [
      { dim: 'Structure', a: 'Cu-bound tripeptide (Gly-His-Lys)', b: 'Cu-bound tripeptide (Ala-His-Lys)' },
      { dim: 'Copper-based?', a: 'Yes', b: 'Yes' },
      { dim: 'Primary research focus', a: 'Skin repair, collagen, antioxidant', b: 'Hair follicle / hair growth' },
      { dim: 'Key mechanism', a: 'Copper delivery + ECM remodeling-gene modulation', b: 'Copper delivery + VEGF / anti-apoptotic signaling in DPCs' },
      { dim: 'Reference compound for', a: 'Facial-skin remodeling', b: 'Follicular biology' },
      { dim: 'Evidence stage', a: 'Extensive dermatologic literature', b: 'Preclinical (cell / ex-vivo follicle)' },
      { dim: 'Status', a: 'Cosmetic ingredient (Copper Tripeptide-1)', b: 'Cosmetic / research compound' },
    ],
    proseSections: [
      {
        title: 'Skin, hair — and the non-copper outlier',
        paragraphs: [
          'GHK-Cu (glycyl-histidyl-lysine + copper) is the most-studied copper peptide, carrying copper into tissue and modulating a broad set of remodeling and antioxidant genes that support collagen, elastin, and wound repair. AHK-Cu (alanyl-histidyl-lysine + copper) shares the same histidine–lysine copper-binding motif but is oriented toward the hair follicle: it is studied for dermal-papilla-cell proliferation, anti-apoptotic signaling, and VEGF-driven angiogenesis (Pyo & Yoo et al., 2007).',
          'The common third name, Matrixyl (palmitoyl pentapeptide-4), is not a copper peptide at all. It is a "matrikine" whose KTTKS core mimics a procollagen-I fragment, signaling fibroblasts to make collagen — backed by a 12-week split-face RCT (Robinson et al., 2005). So the real choice isn’t "which copper peptide" but skin remodeling (GHK-Cu) vs hair (AHK-Cu) vs signaling-only anti-wrinkle (Matrixyl).',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'GHK-Cu is the reference for facial-skin remodeling; AHK-Cu applies the same copper chemistry to the hair follicle; Matrixyl is a separate, copper-free matrikine for collagen signaling. All three are cosmetic / research compounds, not approved drugs. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between GHK-Cu and AHK-Cu?', a: 'Both are copper-bound tripeptides sharing a histidine–lysine copper-binding motif. GHK-Cu (glycyl-histidyl-lysine) is the most-studied for facial-skin remodeling, collagen, and wound repair. AHK-Cu (alanyl-histidyl-lysine) is oriented toward the hair follicle and follicular angiogenesis.' },
      { q: 'Is Matrixyl a copper peptide?', a: 'No. Matrixyl (palmitoyl pentapeptide-4) contains no copper. It is a matrikine that signals fibroblasts to produce collagen by mimicking a collagen-breakdown fragment, where GHK-Cu and AHK-Cu deliver copper.' },
      { q: 'Which copper peptide is better for hair?', a: 'AHK-Cu is the one studied specifically for the hair follicle — dermal-papilla-cell proliferation and VEGF-driven angiogenesis — while GHK-Cu is the reference for facial skin. Both remain preclinical / cosmetic, not approved drugs.' },
      { q: 'Are these FDA-approved?', a: 'No. GHK-Cu, AHK-Cu, and Matrixyl are cosmetic / research compounds, not approved drugs. This page is a research and educational reference.' },
    ],
    relatedAreas: ['skin-hair'],
    about: [
      { name: 'GHK-Cu', alternateName: 'Copper Tripeptide-1' },
      { name: 'AHK-Cu' },
    ],
  },
  {
    slug: 'igf-1-lr3-vs-mgf',
    aSlug: 'igf-1-lr3',
    bSlug: 'mgf',
    aName: 'IGF-1 LR3',
    bName: 'MGF',
    aPill: 'Long-acting IGF-1 analog · systemic',
    bPill: 'IGF-1 splice variant · local',
    metaTitle:
      'IGF-1 LR3 vs MGF — Hypertrophy Pathways',
    metaDescription:
      'IGF-1 LR3 is a long-acting systemic IGF-1 analog studied for hypertrophy; MGF is a local IGF-1 splice variant studied for satellite-cell activation. A cited research comparison.',
    keywords: [
      'IGF-1 LR3 vs MGF',
      'mechano growth factor comparison',
      'IGF-1 splice variant',
      'satellite cell activation',
      'muscle peptide comparison',
    ],
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'systemic hypertrophy versus local repair',
    intro: [
      'Both come from the IGF-1 gene, but one is a long-acting systemic growth factor and the other a short-lived local repair signal — and they do different jobs in muscle.',
    ],
    atAGlance: [
      { dim: 'Origin', a: 'Modified long-acting IGF-1 analog', b: 'Splice variant of IGF-1 (IGF-1Ec)' },
      { dim: 'Action radius', a: 'Systemic', b: 'Local (site of mechanical stress)' },
      { dim: 'Duration', a: 'Prolonged (hours–days)', b: 'Transient (rapid, post-damage)' },
      { dim: 'Primary effect', a: 'Hypertrophy — protein synthesis in existing fibers', b: 'Satellite-cell proliferation (new myonuclei)' },
      { dim: 'Key modification', a: 'Arg-3 substitution + N-terminal extension (↓ IGFBP binding)', b: 'Exon-5 insert → distinct C-terminal E-peptide' },
      { dim: 'Potency note', a: '~2–3× native IGF-1', b: 'Pulse signal, not sustained' },
      { dim: 'Status', a: 'Research / cell-culture; WADA-banned', b: 'Research; WADA-banned' },
    ],
    proseSections: [
      {
        title: 'Initiate versus sustain',
        paragraphs: [
          'MGF is the splice variant the body upregulates immediately after mechanical overload or muscle damage; its role is to activate satellite cells, expanding the pool of cells that can fuse and donate nuclei (McKoy, Ashley, Yang et al., 1999; Goldspink group, UCL). IGF-1 LR3 is engineered for a long half-life — an arginine-3 substitution and N-terminal extension reduce IGF-binding-protein binding — and acts systemically to sustain protein synthesis over hours to days.',
          'The sequence in the literature is therefore: MGF initiates the repair phase, IGF-1 LR3 sustains it. A nuance worth stating is that running both simultaneously may be counterproductive, since IGF-1 can drive premature differentiation before MGF has expanded the satellite-cell pool.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These are complementary, not interchangeable: MGF is the local, transient initiator of repair; IGF-1 LR3 is the systemic, long-acting driver of hypertrophy. Both are research compounds (IGF-1 LR3 is also a cell-culture standard), neither is FDA-approved, and both are prohibited in sport. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between IGF-1 LR3 and MGF?', a: 'IGF-1 LR3 is a modified, long-acting, systemic IGF-1 analog studied for hypertrophy via sustained protein synthesis. MGF (mechano growth factor) is a local IGF-1 splice variant upregulated after muscle damage that activates satellite cells. MGF initiates repair; IGF-1 LR3 sustains it.' },
      { q: 'Should IGF-1 LR3 and MGF be used together?', a: 'In the research literature they are typically sequenced rather than combined simultaneously, because IGF-1 may promote premature differentiation before MGF has expanded the satellite-cell pool.' },
      { q: 'Why is IGF-1 LR3 longer-acting?', a: 'An arginine-3 substitution and a 13-residue N-terminal extension reduce its binding to IGF-binding proteins, leaving more peptide free and active and extending its half-life versus native IGF-1.' },
      { q: 'Are they FDA-approved?', a: 'No. Both are research compounds — IGF-1 LR3 is also widely used in cell culture — and neither is FDA-approved; both are prohibited in sport. This page is a research and educational reference.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'IGF-1 LR3', alternateName: 'Long R3 IGF-1' },
      { name: 'MGF', alternateName: 'Mechano Growth Factor' },
    ],
  },
  {
    slug: 'epitalon-vs-mots-c',
    aSlug: 'epitalon',
    bSlug: 'mots-c',
    aName: 'Epitalon',
    bName: 'MOTS-c',
    aPill: 'Synthetic tetrapeptide · telomeres',
    bPill: 'Mitochondrial peptide · metabolism',
    metaTitle:
      'Epitalon vs MOTS-c — Telomere vs Mito',
    metaDescription:
      'Two longevity peptides, two mechanisms: Epitalon is studied for telomerase upregulation, MOTS-c for mitochondrial and metabolic regulation. A cited research comparison.',
    keywords: [
      'Epitalon vs MOTS-c',
      'longevity peptide comparison',
      'telomerase peptide',
      'mitochondrial peptide',
      'anti-aging peptide',
    ],
    breadcrumb: { label: 'Longevity Peptides', href: '/longevity-peptides' },
    headline: 'telomere maintenance versus mitochondrial metabolism',
    intro: [
      'The featured Epitalon paper measured telomeres in cultured cells. The MOTS-c paper measured insulin sensitivity in mice. Neither study measured how long people lived.',
    ],
    atAGlance: [
      { dim: 'Structure', a: 'Synthetic tetrapeptide (AEDG)', b: 'Mitochondrial peptide (16 residues)' },
      { dim: 'Featured model', a: 'Normal cells and breast cancer cell lines', b: 'Aging and diet models in mice' },
      { dim: 'Measured outcomes', a: 'Telomere length and maintenance pathways', b: 'Insulin sensitivity and diet-induced obesity' },
      { dim: 'Evidence stage', a: 'Preclinical (cell culture, rodent); no large human trials', b: 'Preclinical (largely rodent / cell)' },
      { dim: 'Status', a: 'Research compound', b: 'Research compound' },
    ],
    proseSections: [
      {
        title: 'What these studies tell us about aging',
        paragraphs: [
          'An early fibroblast study reported telomerase activity and longer telomeres (PMID 12937682). A later study linked lengthening to different pathways in normal cells and breast cancer cell lines (PMID 40908429). The journal replaced Figures 1–3 in a correction (PMID 41240216).',
          'The MOTS-c researchers studied insulin sensitivity in mice as they aged and in mice fed a high-fat diet (PMID 25738459). Preventing insulin resistance in those models cannot establish whether the peptide treats metabolic disease in people.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'A change in telomere length or insulin sensitivity cannot establish a human lifespan benefit. Both compounds remain investigational and neither is FDA-approved. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between Epitalon and MOTS-c?', a: 'Epitalon is a synthetic tetrapeptide studied in telomere research. MOTS-c is a mitochondrial peptide studied in metabolic research.' },
      { q: 'How strong is the evidence for each?', a: 'The featured studies used cultured cells for Epitalon and mice for MOTS-c. Neither study can tell us whether the compound extends human lifespan.' },
      { q: 'Can they be studied together?', a: 'Neither featured paper evaluated the combination. Their results cannot establish a combined effect. Research use only.' },
      { q: 'Are they FDA-approved?', a: 'No. Both are research compounds and not FDA-approved. This page is a research and educational reference, not medical advice.' },
    ],
    relatedAreas: ['longevity-aging', 'mitochondrial'],
    about: [
      { name: 'Epitalon' },
      { name: 'MOTS-c' },
    ],
  },
  {
    slug: 'semaglutide-vs-liraglutide',
    aSlug: 'semaglutide',
    bSlug: 'liraglutide',
    aName: 'Semaglutide',
    bName: 'Liraglutide',
    aPill: 'GLP-1R · once-weekly · FDA approved',
    bPill: 'GLP-1R · once-daily · FDA approved',
    metaTitle:
      'Semaglutide vs Liraglutide — Weekly vs Daily',
    metaDescription:
      'Research comparison of semaglutide (Ozempic/Wegovy) and liraglutide (Victoza/Saxenda) — the same acylated GLP-1 template at once-weekly vs once-daily dosing, head-to-head STEP 8 and SUSTAIN 10 data, and why the successor outperforms.',
    keywords: [
      'semaglutide vs liraglutide',
      'ozempic vs victoza',
      'wegovy vs saxenda',
      'STEP 8 trial',
      'SUSTAIN 10',
      'GLP-1 weekly vs daily',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'the same GLP-1 template, weekly versus daily',
    intro: [
      'Liraglutide proved the acylated GLP-1 idea; semaglutide is the successor that stretched it from once-daily to once-weekly and larger average weight loss. They share a mechanism and a maker — the differences are in engineering, dosing, and how they perform head-to-head.',
    ],
    atAGlance: [
      { dim: 'Generic name', a: 'Semaglutide', b: 'Liraglutide' },
      { dim: 'Brand names', a: 'Ozempic · Wegovy · Rybelsus', b: 'Victoza · Saxenda' },
      { dim: 'Developer', a: 'Novo Nordisk', b: 'Novo Nordisk' },
      { dim: 'Receptor target', a: 'GLP-1R (mono-agonist)', b: 'GLP-1R (mono-agonist)' },
      { dim: 'Dosing', a: 'Once weekly (injectable) · daily oral (Rybelsus)', b: 'Once daily (injectable)' },
      { dim: 'Half-life', a: '~168 h', b: '~13 h' },
      { dim: 'Acylation', a: 'C18 fatty-diacid + Aib8, Arg34', b: 'C16 palmitic acid + Arg34, via γGlu spacer' },
      { dim: 'Backbone', a: 'GLP-1 analog, 31 residues', b: 'GLP-1(7-37) analog' },
      { dim: 'Approved: T2D', a: 'Yes (Ozempic 2017; oral Rybelsus 2019)', b: 'Yes (Victoza 2010)' },
      { dim: 'Approved: obesity', a: 'Yes (Wegovy 2021, 2.4 mg)', b: 'Yes (Saxenda 2014, 3.0 mg)' },
      { dim: 'CV outcome trial', a: 'SUSTAIN-6 · SELECT (MACE reduction)', b: 'LEADER (MACE reduction)' },
      massRow('semaglutide', 'liraglutide'),
    ],
    proseSections: [
      {
        title: 'One template, taken further',
        paragraphs: [
          'Both drugs solve the same problem — native GLP-1 lasts only minutes — the same way: a fatty-acid chain that binds reversibly to albumin, plus substitutions that resist the DPP-4 enzyme. Liraglutide (2010) was the proof of concept, carrying a C16 palmitic-acid chain on a glutamate spacer that stretched GLP-1’s half-life to about 13 hours — enough for once-daily injection.',
          'Semaglutide is that same strategy pushed harder: a longer C18 fatty-diacid, an Aib substitution at position 8 to further blunt DPP-4, and a linker tuned for tighter albumin binding. The result is a ~1-week half-life — once-weekly dosing — and, at obesity doses, meaningfully larger weight loss. Semaglutide also reaches where liraglutide cannot: an oral tablet (Rybelsus), something a daily-injection molecule never offered.',
        ],
      },
    ],
    trials: [
      { name: 'STEP 8', arm: 'Sema 2.4 mg vs Lira 3.0 mg', n: '338', duration: '68 wk', endpoint: 'Mean body-weight change (obesity, no diabetes)', result: '−15.8% (sema) vs −6.4% (lira)', note: 'Rubino et al., JAMA 2022 — direct head-to-head; semaglutide superior' },
      { name: 'SUSTAIN 10', arm: 'Sema 1.0 mg vs Lira 1.2 mg', n: '577', duration: '30 wk', endpoint: 'HbA1c & weight (type 2 diabetes)', result: 'HbA1c −1.7 vs −1.0% · weight −5.8 vs −1.9 kg', note: 'Open-label; semaglutide superior on both' },
      { name: 'LEADER', arm: 'Liraglutide', n: '9340', duration: '~3.8 yr', endpoint: 'MACE (CV outcome)', result: '13% MACE reduction vs placebo', note: 'Established liraglutide’s cardiovascular benefit in T2D' },
      { name: 'SELECT', arm: 'Semaglutide 2.4 mg', n: '17604', duration: '~5 yr', endpoint: 'MACE in obesity without diabetes', result: '20% MACE reduction vs placebo', note: 'Extended CV benefit to obesity without diabetes' },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'Where the two have been compared directly — STEP 8 in obesity and SUSTAIN 10 in type 2 diabetes — once-weekly semaglutide produced greater weight loss and larger HbA1c reductions than once-daily liraglutide. Both carry proven cardiovascular-outcome data (LEADER for liraglutide; SUSTAIN-6 and SELECT for semaglutide). Liraglutide remains a used medicine and the historical bridge to the weekly era; semaglutide is the more potent successor. These are population means from trials, not predictions for any individual.',
      ],
    },
    faqs: [
      { q: 'What is the main difference between semaglutide and liraglutide?', a: 'Both are acylated GLP-1 receptor agonists from Novo Nordisk that work by the same mechanism. Liraglutide is dosed once daily (half-life ~13 hours); semaglutide was engineered — a longer fatty-acid chain and an additional DPP-4-resistant substitution — for once-weekly dosing and, at obesity doses, larger average weight loss.' },
      { q: 'Which causes more weight loss?', a: 'In the head-to-head STEP 8 trial (68 weeks, obesity without diabetes), semaglutide 2.4 mg produced −15.8% mean body-weight change versus −6.4% for liraglutide 3.0 mg. Semaglutide was superior on the primary endpoint. Individual responses vary; these are population means.' },
      { q: 'What is the difference between Victoza/Saxenda and Ozempic/Wegovy?', a: 'Victoza (liraglutide) and Ozempic (semaglutide) are the diabetes doses; Saxenda (liraglutide 3.0 mg) and Wegovy (semaglutide 2.4 mg) are the higher obesity doses. Within each brand pair the compound is the same; dose and FDA indication differ.' },
      { q: 'Is one available as a pill?', a: 'Semaglutide is — as oral Rybelsus for type 2 diabetes. Liraglutide is injectable only. Both injectable forms are subcutaneous.' },
      { q: 'Are both FDA-approved?', a: 'Yes. Liraglutide: Victoza (T2D, 2010) and Saxenda (obesity, 2014). Semaglutide: Ozempic (T2D, 2017), Rybelsus (oral T2D, 2019), and Wegovy (obesity, 2021). This page is a research and educational reference, not medical advice.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Semaglutide', alternateName: 'Ozempic' },
      { name: 'Liraglutide', alternateName: 'Victoza' },
    ],
  },
  {
    slug: 'retatrutide-vs-semaglutide',
    aSlug: 'retatrutide',
    bSlug: 'semaglutide',
    aName: 'Retatrutide',
    bName: 'Semaglutide',
    aPill: 'Triple agonist · investigational',
    bPill: 'GLP-1R · FDA approved',
    metaTitle:
      'Retatrutide vs Semaglutide — Triple vs GLP-1',
    metaDescription:
      'Research comparison of retatrutide (GIP/GLP-1/glucagon triple agonist) and semaglutide (GLP-1 mono-agonist) — what two extra receptors add, the ~24% vs ~15% weight-loss figures, and why this is a cross-trial, not head-to-head, comparison.',
    keywords: [
      'retatrutide vs semaglutide',
      'triple agonist vs GLP-1',
      'retatrutide vs ozempic',
      'LY3437943 vs semaglutide',
      'retatrutide weight loss',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'three receptors versus one',
    intro: [
      'Semaglutide is the established GLP-1 mono-agonist; retatrutide is the investigational triple agonist that adds GIP and glucagon on top. It is the widest mechanistic gap in the incretin field — and, importantly, one that has not been tested head-to-head. This page separates what the trials show from what they don’t.',
    ],
    atAGlance: [
      { dim: 'Receptor targets', a: 'GIP-R + GLP-1R + glucagon-R', b: 'GLP-1R only' },
      { dim: 'Agonism class', a: 'Triple agonist', b: 'Mono-agonist' },
      { dim: 'Developer', a: 'Eli Lilly (LY3437943)', b: 'Novo Nordisk' },
      { dim: 'Approval status', a: 'Investigational (Phase 3 — TRIUMPH)', b: 'FDA approved (2017 T2D · 2021 obesity)' },
      { dim: 'Mean weight change in separate trials', a: weightSummary('retatrutide'), b: weightSummary('semaglutide') },
      { dim: 'Extra vs GLP-1', a: 'GIP (insulinotropic) + glucagon (energy expenditure, liver fat)', b: '—' },
      { dim: 'Dosing', a: 'Once weekly (trial)', b: 'Once weekly (or daily oral)' },
      { dim: 'Maturity of evidence', a: 'Phase 3 results reported in TRIUMPH-4', b: 'Multiple completed Phase 3 + CV outcomes' },
    ],
    columnSections: [
      {
        title: 'What the two extra receptors add',
        columns: [
          {
            heading: 'GLP-1 agonism (shared)',
            accent: 'neutral',
            points: [
              'Glucose-dependent insulin secretion and glucagon suppression',
              'Slowed gastric emptying and central appetite reduction',
              'The single mechanism behind semaglutide’s full effect',
            ],
          },
          {
            heading: 'GIP + glucagon (retatrutide only)',
            accent: 'a',
            points: [
              'GIP: a complementary insulinotropic and adipose signal',
              'Glucagon: raises energy expenditure beyond appetite suppression',
              'Glucagon: promotes hepatic lipolysis — studied for liver-fat reduction',
              'Researchers are studying how glucagon signaling affects energy expenditure',
            ],
          },
        ],
      },
    ],
    trials: [
      retatrutidePhase2,
      weightTrial('semaglutide', 'Semaglutide'),
      weightTrial('retatrutide', 'Retatrutide'),
    ],
    verdict: {
      title: 'What the evidence supports — and what it doesn’t',
      paragraphs: [
        'TRIUMPH-4 compared retatrutide with placebo in adults with painful knee osteoarthritis. Its results cannot establish superiority over semaglutide in STEP 1. Semaglutide has FDA-approved indications. Retatrutide remains investigational. Trial averages cannot predict an individual response.',
      ],
    },
    faqs: [
      { q: 'What is the difference between retatrutide and semaglutide?', a: 'Semaglutide activates only the GLP-1 receptor. Retatrutide activates three receptors — GIP, GLP-1, and glucagon. The added GIP and glucagon arms are associated with a complementary insulin signal, increased energy expenditure, and hepatic fat reduction, and are the proposed basis for retatrutide’s larger Phase 2 weight loss.' },
      { q: 'Is retatrutide better than semaglutide for weight loss?', a: 'TRIUMPH-4 and STEP 1 both measured weight change over 68 weeks. They enrolled different populations and compared each drug with placebo. The difference between trial averages cannot establish superiority.' },
      { q: 'Is retatrutide FDA-approved?', a: 'No. Retatrutide (LY3437943) is investigational and in Phase 3 (the TRIUMPH program). Semaglutide is FDA-approved as Ozempic, Rybelsus, and Wegovy.' },
      { q: 'What does the glucagon receptor add over GLP-1?', a: 'Beyond GLP-1’s appetite and glycemic effects, glucagon-receptor agonism is studied for increased energy expenditure and hepatic lipolysis (liver-fat reduction). The trade-off is that glucagon can raise glucose, so a triple agonist must balance it against the insulinotropic GLP-1/GIP signals.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Retatrutide', alternateName: 'LY3437943' },
      { name: 'Semaglutide', alternateName: 'Ozempic' },
    ],
  },
  {
    slug: 'enicepatide-vs-tirzepatide',
    aSlug: 'enicepatide',
    bSlug: 'tirzepatide',
    aName: 'Enicepatide',
    bName: 'Tirzepatide',
    aPill: 'GIP/GLP-1R · investigational',
    bPill: 'GIP/GLP-1R · FDA approved',
    metaTitle: 'Enicepatide vs Tirzepatide',
    metaDescription:
      'Enicepatide (CT-388) and tirzepatide: Phase 2 obesity and SURMOUNT-1 averages cannot be ranked. NCT07889648 is a type 2 diabetes HbA1c trial.',
    keywords: [
      'enicepatide vs tirzepatide',
      'CT-388 vs tirzepatide',
      'CT-388 vs Mounjaro',
      'enicepatide vs Zepbound',
      'NCT07889648',
    ],
    updated: '2027-01-02',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'close structural relatives, no head-to-head result yet',
    intro: [
      'Enicepatide and tirzepatide are both once-weekly dual GIP and GLP-1 agonists. Residues 2–38 of enicepatide match residues 3–39 of tirzepatide. The N-terminus differs, and the receptor balance inverts. No head-to-head trial has reported.',
    ],
    atAGlance: [
      { dim: 'Generic name', a: 'Enicepatide (CT-388)', b: 'Tirzepatide' },
      { dim: 'Developer', a: 'Roche (Carmot)', b: 'Eli Lilly' },
      { dim: 'Receptor targets', a: 'GLP-1R + GIP-R, GLP-1R favored', b: 'GIP-R + GLP-1R, GIPR favored' },
      { dim: 'Chain length', a: '38 amino acids', b: '39 amino acids' },
      massRow('enicepatide', 'tirzepatide'),
      { dim: 'Approval status', a: 'Investigational (Phase 3)', b: 'FDA approved (Mounjaro 2022 · Zepbound 2023)' },
      { dim: 'Mean weight change in separate trials', a: enicepatideWeight, b: weightBothWays('tirzepatide') },
      { dim: 'PubChem record', a: 'CID pending · SID 518139746', b: 'Compound record on file' },
    ],
    proseSections: [
      {
        title: 'Same scaffold, opposite receptor balance',
        paragraphs: [
          'Enicepatide is about 28 times more potent at GLP-1R than at GIPR in cell assays (cAMP EC50 0.087 and 2.47 nM). Tirzepatide favors GIPR. Cell-assay potency is not a clinical ranking.',
          'Roche has registered ENI-SPIRE-2 (NCT07889648), a Phase 3 type 2 diabetes trial against tirzepatide. Its primary outcome is HbA1c at week 72, with weight as a secondary measure. The Phase 2 obesity poster and SURMOUNT-1 averages cannot be ranked, and that diabetes study will not settle the ranking.',
        ],
      },
    ],
    trials: [
      {
        name: 'CT388-103',
        arm: 'Enicepatide 24 mg',
        n: '467',
        duration: '48 wk',
        endpoint: 'Mean body-weight change (efficacy estimand)',
        result: '−22.7% vs −0.2% (placebo)',
        note: 'ADA 2026 congress poster 2813-LB, with no journal publication as of 2027-01-02. The treatment-regimen difference versus placebo was 18.3 points (95% CI 14.9 to 21.6). Weight was still falling at week 48.',
        estimatesHref: '/catalog/enicepatide#estimands',
      },
      weightTrial('tirzepatide', 'Tirzepatide'),
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'The Phase 2 obesity poster and SURMOUNT-1 measured weight change in different populations, over different periods, and against placebo. Those averages cannot be ranked. NCT07889648 is a registered type 2 diabetes comparison with tirzepatide; it does not settle obesity ranking. Tirzepatide is FDA-approved. Enicepatide is investigational.',
      ],
    },
    faqs: [
      { q: 'What is the difference between enicepatide and tirzepatide?', a: 'Both activate GIP and GLP-1 receptors. Residues 2–38 of enicepatide match residues 3–39 of tirzepatide, including the C20 fatty diacid. Enicepatide has 38 residues and favors GLP-1R in cell assays. Tirzepatide has 39 residues and favors GIPR. Tirzepatide is FDA-approved. Enicepatide is not.' },
      { q: 'Which produces more weight loss?', a: 'No head-to-head obesity trial has reported. The Phase 2 poster reported −22.7% with enicepatide 24 mg at 48 weeks under the efficacy estimand. On the same kind of estimate, SURMOUNT-1 reported −22.5% with tirzepatide 15 mg at 72 weeks. Counting people who stopped, enicepatide was 18.3 points ahead of placebo, and tirzepatide averaged −20.9% against −3.1%. Those figures come from separate trials and cannot be ranked. NCT07889648 compares the two drugs in type 2 diabetes, with HbA1c as the primary outcome.' },
      { q: 'Is enicepatide approved?', a: 'No. Enicepatide is investigational and in Phase 3. Tirzepatide is FDA-approved as Mounjaro and Zepbound.' },
      { q: 'Why does enicepatide have no PubChem CID?', a: 'PubChem holds an FDA-deposited substance record (SID 518139746) and no compound record. The Chemistry verified badge stays withheld until a CID exists. The formula comes from the WHO INN lists.' },
    ],
    sources: [
      { label: 'ADA 2026 poster 2813-LB', url: 'https://doi.org/10.2337/db26-2813-lb' },
      { label: 'Mol Metab 2026 · PMID 41319798', url: 'https://pubmed.ncbi.nlm.nih.gov/41319798/' },
      { label: 'WHO Recommended INN List 95', url: 'https://cdn.who.int/media/docs/default-source/international-nonproprietary-names-(inn)/rl95.pdf#page=57' },
      { label: 'NCT07889648 · ENI-SPIRE-2, type 2 diabetes', url: 'https://clinicaltrials.gov/study/NCT07889648' },
      { label: 'PubChem SID 518139746', url: 'https://pubchem.ncbi.nlm.nih.gov/substance/518139746' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Enicepatide', alternateName: 'CT-388' },
      { name: 'Tirzepatide', alternateName: 'Mounjaro' },
    ],
  },
  {
    slug: 'enicepatide-vs-semaglutide',
    aSlug: 'enicepatide',
    bSlug: 'semaglutide',
    aName: 'Enicepatide',
    bName: 'Semaglutide',
    aPill: 'GIP/GLP-1R · investigational',
    bPill: 'GLP-1R · FDA approved',
    metaTitle: 'Enicepatide vs Semaglutide',
    metaDescription:
      'Enicepatide (CT-388) and semaglutide: Phase 2 poster and STEP 1 averages cannot be ranked. NCT07988188 is a type 2 diabetes HbA1c trial.',
    keywords: [
      'enicepatide vs semaglutide',
      'CT-388 vs semaglutide',
      'CT-388 vs Wegovy',
      'enicepatide vs Ozempic',
      'NCT07988188',
    ],
    updated: '2027-01-02',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'an investigational dual agonist versus an approved GLP-1',
    intro: [
      'Semaglutide is an approved once-weekly GLP-1 receptor agonist. Enicepatide is an investigational dual GIP and GLP-1 agonist in Phase 3. No head-to-head trial has reported.',
    ],
    atAGlance: [
      { dim: 'Generic name', a: 'Enicepatide (CT-388)', b: 'Semaglutide' },
      { dim: 'Developer', a: 'Roche (Carmot)', b: 'Novo Nordisk' },
      { dim: 'Receptor targets', a: 'GLP-1R + GIP-R', b: 'GLP-1R only' },
      { dim: 'Chain length', a: '38 amino acids', b: '31 amino acids' },
      massRow('enicepatide', 'semaglutide'),
      { dim: 'Approval status', a: 'Investigational (Phase 3)', b: 'FDA approved (Ozempic 2017 · Wegovy 2021)' },
      { dim: 'Mean weight change in separate trials', a: enicepatideWeight, b: weightBothWays('semaglutide') },
      { dim: 'PubChem record', a: 'CID pending · SID 518139746', b: 'Compound record on file' },
    ],
    proseSections: [
      {
        title: 'What a direct trial would have to settle',
        paragraphs: [
          'Enicepatide adds GIP-receptor activity to GLP-1 agonism. Semaglutide acts at GLP-1R only. That mechanistic difference does not establish a clinical ranking.',
          'Roche has registered ENI-SPIRE-3 (NCT07988188), a Phase 3 type 2 diabetes trial against semaglutide. Its primary outcome is HbA1c at week 52, with weight as a secondary measure. The Phase 2 poster and STEP 1 averages cannot be ranked, and that diabetes study will not settle the ranking.',
        ],
      },
    ],
    trials: [
      {
        name: 'CT388-103',
        arm: 'Enicepatide 24 mg',
        n: '467',
        duration: '48 wk',
        endpoint: 'Mean body-weight change (efficacy estimand)',
        result: '−22.7% vs −0.2% (placebo)',
        note: 'ADA 2026 congress poster 2813-LB, with no journal publication as of 2027-01-02. The treatment-regimen difference versus placebo was 18.3 points (95% CI 14.9 to 21.6). Weight was still falling at week 48.',
        estimatesHref: '/catalog/enicepatide#estimands',
      },
      weightTrial('semaglutide', 'Semaglutide'),
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'CT388-103 and STEP 1 compared each compound with placebo in different programs. Their averages cannot establish superiority. NCT07988188 is a registered type 2 diabetes comparison with semaglutide; it does not settle obesity ranking. Semaglutide is FDA-approved. Enicepatide is investigational.',
      ],
    },
    faqs: [
      { q: 'What is the difference between enicepatide and semaglutide?', a: 'Semaglutide activates only the GLP-1 receptor. Enicepatide activates GLP-1 and GIP receptors and was designed to favor cAMP signaling over β-arrestin-2. Semaglutide is FDA-approved. Enicepatide is investigational.' },
      { q: 'Which produces more weight loss?', a: 'No head-to-head obesity trial has reported. The Phase 2 poster reported −22.7% with enicepatide 24 mg at 48 weeks under the efficacy estimand. On the same kind of estimate, STEP 1 reported −16.9% with semaglutide 2.4 mg at 68 weeks. Counting people who stopped, enicepatide was 18.3 points ahead of placebo, and semaglutide averaged −14.9% against −2.4%. Those figures come from separate trials and cannot be ranked. NCT07988188 compares the two drugs in type 2 diabetes, with HbA1c as the primary outcome.' },
      { q: 'Is enicepatide approved?', a: 'No. Enicepatide is investigational and in Phase 3. Semaglutide is FDA-approved as Ozempic, Wegovy, and Rybelsus.' },
      { q: 'Why does enicepatide have no PubChem CID?', a: 'PubChem holds an FDA-deposited substance record (SID 518139746) and no compound record. The Chemistry verified badge stays withheld until a CID exists.' },
    ],
    sources: [
      { label: 'ADA 2026 poster 2813-LB', url: 'https://doi.org/10.2337/db26-2813-lb' },
      { label: 'Mol Metab 2026 · PMID 41319798', url: 'https://pubmed.ncbi.nlm.nih.gov/41319798/' },
      { label: 'WHO Recommended INN List 95', url: 'https://cdn.who.int/media/docs/default-source/international-nonproprietary-names-(inn)/rl95.pdf#page=57' },
      { label: 'NCT07988188 · ENI-SPIRE-3, type 2 diabetes', url: 'https://clinicaltrials.gov/study/NCT07988188' },
      { label: 'PubChem SID 518139746', url: 'https://pubchem.ncbi.nlm.nih.gov/substance/518139746' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Enicepatide', alternateName: 'CT-388' },
      { name: 'Semaglutide', alternateName: 'Wegovy' },
    ],
  },
  {
    slug: 'mk-677-vs-ipamorelin',
    aSlug: 'mk-677',
    bSlug: 'ipamorelin',
    aName: 'MK-677',
    bName: 'Ipamorelin',
    aPill: 'Oral ghrelin mimetic · non-peptide',
    bPill: 'Selective GHRP · pentapeptide',
    metaTitle:
      'MK-677 vs Ipamorelin — Oral vs Injectable',
    metaDescription:
      'Research comparison of MK-677 (ibutamoren) and ipamorelin — the same ghrelin receptor, two very different tools: an oral non-peptide with ~24-hour action vs a selective injectable pentapeptide that acts in short pulses. Cited.',
    keywords: [
      'MK-677 vs ipamorelin',
      'ibutamoren vs ipamorelin',
      'oral GH secretagogue',
      'ghrelin receptor agonist comparison',
      'sustained vs pulsatile GH',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'same receptor, oral-sustained versus injectable-pulsatile',
    intro: [
      'MK-677 and ipamorelin both raise growth hormone through the same ghrelin receptor — but one is an oral small molecule that works for about a day, and the other is a selective injectable peptide that acts in short pulses. The receptor is shared; almost everything about how they behave is not.',
    ],
    atAGlance: [
      { dim: 'Chemical class', a: 'Non-peptide small molecule (spiroindoline)', b: 'Pentapeptide (GHRP)' },
      { dim: 'Receptor', a: 'GHS-R1a (ghrelin receptor)', b: 'GHS-R1a (ghrelin receptor)' },
      { dim: 'Route', a: 'Oral', b: 'Injectable (subcutaneous)' },
      { dim: 'Duration of action', a: '~24 h per dose (sustained)', b: '~2 h (short, pulsatile)' },
      { dim: 'GH release pattern', a: 'Sustained GH / IGF-1 elevation', b: 'Discrete, physiologic pulse' },
      { dim: 'Selectivity', a: 'Ghrelin-receptor agonist; can raise appetite, cortisol, glucose', b: 'Highly selective — minimal cortisol / prolactin' },
      { dim: 'Appetite effect', a: 'Increased (ghrelin mimetic)', b: 'Minimal' },
      { dim: 'Origin', a: 'Merck (MK-0677), 1990s', b: 'Characterized by Raun et al., 1998' },
      massRow('mk-677', 'ipamorelin'),
      { dim: 'FDA approval', a: 'None (reached late-stage trials)', b: 'None' },
      { dim: 'WADA status', a: 'Prohibited (S2)', b: 'Prohibited (S2)' },
    ],
    proseSections: [
      {
        title: 'The oral-versus-pulse trade-off',
        paragraphs: [
          'The defining fact about MK-677 (ibutamoren) is that it is not a peptide. It is a spiroindoline small molecule Merck designed in the 1990s to do orally what the injectable GHRP peptides do — activate the ghrelin receptor to release growth hormone. A single oral dose raises GH and IGF-1 for roughly 24 hours, which is the practical appeal and, simultaneously, the physiologic caveat: sustained ghrelin-receptor tone raises baseline IGF-1 and blunts the natural pulsatility of the GH axis, and — because it mimics ghrelin — it tends to increase appetite and can nudge cortisol, blood glucose, and water retention.',
          'Ipamorelin is the opposite design. It is a selective pentapeptide that produces a short, discrete GH pulse and, unlike earlier GHRPs, releases GH with minimal effect on ACTH, cortisol, or prolactin (Raun et al., 1998). It has to be injected and it acts briefly — but that brevity preserves the pulsatile pattern the body uses, and its clean receptor profile is studied as more sustainable over repeated exposure. So the choice is a genuine trade-off: oral convenience and all-day elevation versus injectable, selective, pulse-preserving release.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These are not interchangeable. MK-677 is the tool when oral dosing and sustained GH/IGF-1 elevation are the point — accepting increased appetite and a blunted pulse; ipamorelin is the tool when selectivity and a physiologic, pulsatile signal matter — accepting the need to inject. One is a non-peptide catalogued alongside the peptides for its shared mechanism; the other is the reference selective GHRP. Neither is FDA-approved, and both are prohibited in sport.',
      ],
    },
    faqs: [
      { q: 'What is the difference between MK-677 and ipamorelin?', a: 'Both activate the same ghrelin receptor (GHS-R1a) to release growth hormone, but MK-677 (ibutamoren) is an oral non-peptide small molecule that elevates GH and IGF-1 for about 24 hours, while ipamorelin is a selective injectable pentapeptide that produces a short GH pulse with minimal cortisol or prolactin.' },
      { q: 'Is MK-677 a peptide?', a: 'No. MK-677 is a small molecule (a spiroindoline), not a peptide. It is grouped with the GH peptides because it shares their ghrelin-receptor mechanism and is used the same way — but chemically it belongs to a different class.' },
      { q: 'Which is more physiologic?', a: 'Ipamorelin. Its short half-life produces a discrete pulse that preserves the natural GH rhythm, whereas MK-677’s all-day elevation raises baseline IGF-1 and blunts pulsatility. MK-677 also raises appetite because it mimics ghrelin.' },
      { q: 'Are either FDA-approved?', a: 'No. MK-677 reached late-stage clinical trials (for example in older adults and hip-fracture recovery) without approval; ipamorelin is a research compound. Both are prohibited in sport. This page is a research and educational reference.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'MK-677', alternateName: 'Ibutamoren' },
      { name: 'Ipamorelin' },
    ],
  },
  {
    slug: 'tesamorelin-vs-cjc-1295',
    aSlug: 'tesamorelin',
    bSlug: 'cjc-1295-with-dac',
    aName: 'Tesamorelin',
    bName: 'CJC-1295',
    aPill: 'GHRH(1-44) · FDA approved',
    bPill: 'GHRH(1-29) analog · research',
    metaTitle:
      'Tesamorelin vs CJC-1295 — GHRH Analogs',
    metaDescription:
      'Research comparison of tesamorelin (Egrifta, the only FDA-approved GHRH analog) and CJC-1295 — full-length GHRH(1-44) with Phase 3 visceral-fat data vs a modified GHRH(1-29) research compound, with or without DAC. Cited.',
    keywords: [
      'tesamorelin vs CJC-1295',
      'GHRH analog comparison',
      'tesamorelin Egrifta',
      'CJC-1295 DAC',
      'visceral fat peptide',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'the approved GHRH analog versus the research one',
    intro: [
      'Tesamorelin and CJC-1295 are both GHRH-receptor agonists that prompt the pituitary to release the body’s own growth hormone. One is an FDA-approved drug with a specific indication and Phase 3 evidence; the other is a research compound built on a shorter GHRH fragment. That difference — approved-and-characterized versus research-grade — is the real story.',
    ],
    atAGlance: [
      { dim: 'Class', a: 'Stabilized GHRH(1-44) analog', b: 'Modified GHRH(1-29) analog (Mod GRF 1-29)' },
      { dim: 'Receptor', a: 'GHRH receptor (GHRHR)', b: 'GHRH receptor (GHRHR)' },
      { dim: 'Key modification', a: 'N-terminal trans-3-hexenoic acid on full-length GHRH(1-44)', b: 'Four DPP-4-resistant substitutions ± albumin-binding DAC' },
      { dim: 'Duration / dosing', a: 'Short-acting — dosed daily (SC)', b: 'No DAC: ~30 min pulse · with DAC: ~6–8 days' },
      { dim: 'GH release pattern', a: 'Prompts endogenous, feedback-preserving GH', b: 'Pulsatile (no DAC) / sustained, blunted pulse (DAC)' },
      { dim: 'Approval status', a: 'FDA approved (Egrifta, 2010)', b: 'None — research compound' },
      { dim: 'Approved indication', a: 'Excess visceral fat in HIV-associated lipodystrophy', b: '—' },
      { dim: 'Evidence base', a: 'Completed Phase 3 trials', b: 'Human PK plus preclinical / anecdotal' },
      { dim: 'Molecular weight', a: catalogMass('tesamorelin'), b: catalogMass('cjc-1295-with-dac') + ' (with DAC)' },
      { dim: 'Commonly paired with', a: 'Studied as monotherapy (approved)', b: 'A GHRP (e.g. ipamorelin)' },
    ],
    proseSections: [
      {
        title: 'Full-length and approved vs truncated and research',
        paragraphs: [
          'Tesamorelin is a stabilized analog of the full 44-residue GHRH sequence, capped at the N-terminus with a trans-3-hexenoic acid group that protects it from rapid breakdown. It is short-acting and dosed daily — but it is the only GHRH analog to carry an FDA approval, granted in 2010 (Egrifta) to reduce excess visceral abdominal fat in people with HIV-associated lipodystrophy, backed by completed Phase 3 trials. Because it stimulates the pituitary to release endogenous GH, it preserves more of the body’s natural feedback than exogenous GH would.',
          'CJC-1295 starts from a shorter piece — the first 29 residues of GHRH — with four substitutions that resist DPP-4. On its own (no DAC) it produces a brief, ~30-minute pulse; with the Drug Affinity Complex, it binds albumin and stretches to a 6–8-day half-life, trading pulsatility for sustained elevation. It is a research compound: its human evidence is largely pharmacokinetic, and it is typically studied alongside a GHRP rather than as a standalone therapy. So beyond the shared receptor, the two diverge on the thing that matters most for a reference — the depth and grade of the evidence behind them.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'Both raise endogenous GH through the GHRH receptor, but they sit on opposite sides of the evidence line. Tesamorelin is an approved drug with a defined indication, a known structure, and Phase 3 data — the reference point for what a characterized GHRH analog looks like. CJC-1295 is a research compound on a truncated backbone whose main appeal is the multi-day duration the DAC provides; its evidence is thinner and it is not approved. For research framing, tesamorelin is the benchmark and CJC-1295 the experimental tool.',
      ],
    },
    faqs: [
      { q: 'What is the difference between tesamorelin and CJC-1295?', a: 'Both are GHRH-receptor agonists that stimulate the pituitary to release growth hormone. Tesamorelin is a stabilized full-length GHRH(1-44) analog and the only FDA-approved GHRH analog (Egrifta, for HIV-associated visceral fat). CJC-1295 is a modified GHRH(1-29) research compound that, with a Drug Affinity Complex (DAC), can last 6–8 days.' },
      { q: 'Is tesamorelin FDA-approved?', a: 'Yes — as Egrifta (2010), to reduce excess visceral abdominal fat in people with HIV-associated lipodystrophy. CJC-1295 is not FDA-approved for any use.' },
      { q: 'Which lasts longer?', a: 'CJC-1295 with DAC lasts far longer (6–8 days) than tesamorelin, which is short-acting and dosed daily. Longer duration is not automatically better: sustained GHRH exposure blunts the natural pulsatility of the GH axis, whereas tesamorelin’s daily dosing better preserves it.' },
      { q: 'Why is CJC-1295 paired with a GHRP?', a: 'GHRH analogs and GHRPs (like ipamorelin) act on different receptors on the same pituitary cells; combining them is studied for synergistic GH release. Tesamorelin, as an approved drug, is used as monotherapy in its indication. This page is a research and educational reference.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'Tesamorelin', alternateName: 'Egrifta' },
      { name: 'CJC-1295' },
    ],
  },
  {
    slug: 'pt-141-vs-melanotan-2',
    aSlug: 'pt-141',
    bSlug: 'melanotan-2',
    aName: 'PT-141',
    bName: 'Melanotan II',
    aPill: 'MC4R-preferential · FDA approved',
    bPill: 'Non-selective MC1–5R · unapproved',
    metaTitle:
      'PT-141 vs Melanotan II — Libido vs Tanning',
    metaDescription:
      'Research comparison of PT-141 (bremelanotide) and Melanotan II — how the FDA-approved MC4R agonist for desire was literally derived from the non-selective tanning peptide, and what a single C-terminal change did to selectivity. Cited.',
    keywords: [
      'PT-141 vs melanotan 2',
      'bremelanotide vs melanotan II',
      'melanocortin agonist comparison',
      'PT-141 metabolite melanotan',
      'MC4R vs MC1R',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Melanocortin Peptides', href: '/melanocortin' },
    headline: 'the same core peptide, one refined toward desire',
    intro: [
      'PT-141 and Melanotan II are not rivals so much as parent and offspring: bremelanotide (PT-141) is the active metabolite of Melanotan II, and the story of how one became the other is a lesson in what receptor selectivity buys you. One is FDA-approved for sexual desire; the other is an unapproved, non-selective tanning peptide.',
    ],
    atAGlance: [
      { dim: 'Structure', a: 'Cyclic heptapeptide, C-terminal free acid (-OH)', b: 'Cyclic heptapeptide, C-terminal amide (-NH2)' },
      { dim: 'Relationship', a: 'Active metabolite of Melanotan II', b: 'The parent compound' },
      { dim: 'Receptor profile', a: 'MC4R-preferential', b: 'Non-selective: MC1R / MC3R / MC4R / MC5R' },
      { dim: 'Primary effect', a: 'Central sexual arousal (MC4R)', b: 'Pigmentation (MC1R) + MC4R central effects' },
      { dim: 'Tanning activity', a: 'Not the target (refined away from MC1R)', b: 'Yes — its best-known use' },
      { dim: 'FDA status', a: 'Approved (Vyleesi, 2019, HSDD in premenopausal women)', b: 'Not approved' },
      { dim: 'Known side effects', a: 'Nausea, flushing, transient BP rise', b: 'Nausea, flushing, spontaneous erections, mole/freckle darkening' },
      { dim: 'Origin', a: 'Palatin Technologies (Molinoff / Diamond et al., 2003)', b: 'University of Arizona' },
    ],
    proseSections: [
      {
        title: 'How a tanning peptide became a desire drug',
        paragraphs: [
          'Melanotan II was developed at the University of Arizona as a non-selective α-MSH analog — it activates all four melanocortin receptors from MC1R to MC5R. Through MC1R it drives pigmentation, which is what it became known for; but through MC4R it also acts on central sexual-response circuits, and in early human studies that MC4R activity showed up as spontaneous erections alongside nausea and flushing. Those “side effects” were the clue: the arousal signal could be separated from the tan.',
          'PT-141 (bremelanotide) is what that separation looks like chemically. It is the active metabolite of Melanotan II, differing by a single change at the C-terminus — an amide (-NH2) replaced by a free acid (-OH) — which shifts the molecule’s preference toward MC4R and away from the MC1R-driven pigmentation. Refined that way and developed for central arousal, it became FDA-approved (Vyleesi, 2019) for hypoactive sexual desire disorder in premenopausal women. Melanotan II, non-selective and carrying the pigmentation and off-target effects that selectivity removes, never gained approval.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'This is a textbook case of selectivity turning a research peptide into an approved drug. Melanotan II is the non-selective parent — pigmentation plus MC4R effects plus the off-target profile that comes with hitting every melanocortin receptor. PT-141 is the MC4R-preferential metabolite, refined toward sexual desire and cleaned up enough to reach approval for a specific indication. They share a core structure, but only one is a characterized, approved medicine; the other remains an unapproved, gray-market compound. This page is a research and educational reference, not a usage recommendation.',
      ],
    },
    faqs: [
      { q: 'What is the difference between PT-141 and Melanotan II?', a: 'Melanotan II is a non-selective melanocortin agonist (MC1R–MC5R) best known for pigmentation, and it is not approved. PT-141 (bremelanotide) is its active metabolite, refined toward the MC4R receptor and central sexual arousal, and it is FDA-approved as Vyleesi for hypoactive sexual desire disorder in premenopausal women.' },
      { q: 'Is PT-141 really derived from Melanotan II?', a: 'Yes. Bremelanotide (PT-141) is the active metabolite of Melanotan II, differing by a single C-terminal change — an amide replaced by a free acid — which shifts its receptor preference toward MC4R and away from the MC1R pigmentation activity. Its development followed the observation that Melanotan II produced arousal effects via MC4R.' },
      { q: 'Does PT-141 cause tanning?', a: 'Tanning is not its purpose. PT-141 is refined toward MC4R and away from the MC1R activity that drives pigmentation, so it is studied and approved for sexual desire rather than as a tanning agent. Melanotan II is the non-selective one that produces the tan.' },
      { q: 'Is either FDA-approved?', a: 'PT-141 (bremelanotide) is FDA-approved as Vyleesi (2019). Melanotan II is not approved. This page is a research and educational reference, not medical advice or a usage recommendation.' },
    ],
    relatedAreas: ['sexual-reproductive', 'skin-hair'],
    about: [
      { name: 'PT-141', alternateName: 'Bremelanotide' },
      { name: 'Melanotan II', alternateName: 'MT-II' },
    ],
  },
  {
    slug: 'bpc-157-vs-ghk-cu',
    aSlug: 'bpc-157',
    bSlug: 'ghk-cu',
    aName: 'BPC-157',
    bName: 'GHK-Cu',
    aPill: 'Pentadecapeptide · tissue injury models',
    bPill: 'Copper tripeptide · skin & ECM',
    metaTitle:
      'BPC-157 vs GHK-Cu — Repair vs Remodeling',
    metaDescription:
      'Research comparison of BPC-157 and GHK-Cu — two of the most-searched “repair” peptides that work through different mechanisms (angiogenesis/NO vs copper delivery and ECM remodeling) on different tissue. Cited, research-grade.',
    keywords: [
      'BPC-157 vs GHK-Cu',
      'copper peptide vs BPC-157',
      'repair peptide comparison',
      'GHK-Cu skin',
      'BPC-157 tissue repair',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Healing & Repair', href: '/catalog/category/healing-repair' },
    headline: 'tendon injury models and skin research',
    intro: [
      'What counts as evidence of repair? The featured BPC-157 study measured tendon strength and limb function in rats. The GHK-Cu study measured a collagen signal in cells and isolated skin. Neither measured recovery in people.',
    ],
    atAGlance: [
      { dim: 'Structure', a: '15-aa pentadecapeptide (gastric-derived)', b: 'Copper-bound tripeptide (Gly-His-Lys)' },
      { dim: 'Primary mechanism', a: 'VEGFR2–Akt–eNOS angiogenesis + nitric-oxide signaling', b: 'Copper delivery + ECM-remodeling gene modulation' },
      { dim: 'Target tissue', a: 'Tendon, ligament, muscle, GI tract (systemic)', b: 'Skin, extracellular matrix, hair follicle' },
      { dim: 'Typical route (research)', a: 'Injected / oral (systemic)', b: 'Topical / local (also injectable)' },
      { dim: 'Best-studied for', a: 'Musculoskeletal and gut repair', b: 'Collagen / elastin synthesis, wound healing, skin aging' },
      { dim: 'Evidence base', a: 'Mostly animal studies and small uncontrolled human reports', b: 'Cell and skin models, plus human studies of topical formulations' },
      { dim: 'Status', a: 'Research compound — not FDA-approved', b: 'Cosmetic ingredient (Copper Tripeptide-1) / research' },
      massRow('bpc-157', 'ghk-cu'),
    ],
    columnSections: [
      {
        title: 'Proposed mechanisms in experimental models',
        columns: [
          {
            heading: 'BPC-157 — perfusion-led',
            accent: 'a',
            points: [
              'Attributed to VEGFR2–Akt–eNOS activation → nitric-oxide-dependent angiogenesis',
              'Studied for new-vessel formation in poorly vascularized tissue like tendon',
              'Cytoprotective effects prominent in gastrointestinal models',
              'Small human reports lack control groups, so they cannot establish benefit',
            ],
          },
          {
            heading: 'GHK-Cu — matrix-led',
            accent: 'b',
            points: [
              'Carries copper(II), a cofactor for matrix-remodeling and antioxidant enzymes',
              'Modulates collagen, elastin, glycosaminoglycan and decorin synthesis',
              'Studied for wound healing, skin aging, and hair-follicle biology',
              'Predominantly topical / local — the reference “copper peptide”',
            ],
          },
        ],
      },
    ],
    proseSections: [
      {
        title: 'Different molecules, different evidence',
        paragraphs: [
          'In a rat model of Achilles tendon injury, researchers reported stronger tendons and better limb function with BPC-157 than in controls. The small human reports described in the monograph lack a control group. They cannot separate a treatment effect from recovery over time.',
          'The GHK-Cu researchers tested combinations with hyaluronic acid in cultured fibroblasts and isolated skin. A larger collagen IV signal in those samples cannot tell us how skin looks or heals in people, or how much of the effect came from GHK-Cu alone.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'Tendon strength in rats and collagen IV in skin samples answer different research questions. These studies cannot establish a benefit in people or rank the two compounds. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between BPC-157 and GHK-Cu?', a: 'BPC-157 is a 15-amino-acid peptide studied in models of tissue injury. GHK-Cu is a copper-bound tripeptide studied in skin and extracellular matrix research.' },
      { q: 'Are BPC-157 and GHK-Cu used together?', a: 'Because they act on different tissue by different mechanisms, they are sometimes discussed together in “recovery” contexts, but there is no controlled human data on the combination. This page is a research reference, not a protocol.' },
      { q: 'Which has stronger evidence?', a: 'The evidence depends on the outcome. Small uncontrolled reports of BPC-157 in people cannot establish a treatment effect. Studies of topical GHK-Cu formulations cannot answer whether either peptide improves tendon healing.' },
      { q: 'Is either FDA-approved?', a: 'No. BPC-157 is a research compound and is not FDA-approved for any use. GHK-Cu is used as a cosmetic ingredient (Copper Tripeptide-1), not an approved drug. This page is a research and educational reference.' },
    ],
    relatedAreas: ['wound-healing', 'skin-hair'],
    about: [
      { name: 'BPC-157', alternateName: 'Body Protective Compound 157' },
      { name: 'GHK-Cu', alternateName: 'Copper Tripeptide-1' },
    ],
  },
  {
    slug: 'cagrisema-vs-semaglutide',
    aSlug: 'cagrisema',
    bSlug: 'semaglutide',
    aName: 'CagriSema',
    bName: 'Semaglutide',
    aPill: 'Amylin + GLP-1 · FDA approved',
    bPill: 'GLP-1R · FDA approved',
    metaTitle:
      'CagriSema (Glemway) vs Semaglutide',
    metaDescription:
      'Glemway adds cagrilintide to the semaglutide in Wegovy. Compare weight loss in the same trials, blood sugar, side effects and FDA-approved uses, with sources.',
    keywords: [
      'cagrisema vs semaglutide',
      'glemway vs wegovy',
      'glemway vs semaglutide',
      'cagrilintide and semaglutide',
      'REDEFINE 1 results',
    ],
    updated: '2027-01-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'Glemway and Wegovy, compared in the same trials',
    intro: [
      'CagriSema, sold as Glemway, is semaglutide with a second peptide added: cagrilintide, an amylin analog. Semaglutide alone is sold as Wegovy for weight management. Because three phase 3 trials tested them side by side, this is a direct comparison, not one pieced together from separate studies.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'Semaglutide and cagrilintide in one weekly injection', b: 'Semaglutide alone' },
      { dim: 'Acts on', a: 'GLP-1, amylin and calcitonin receptors', b: 'GLP-1 receptor' },
      { dim: 'US brand', a: 'Glemway', b: 'Wegovy (weight) · Ozempic, Rybelsus (type 2 diabetes)' },
      { dim: 'First US approval for weight', a: 'December 17, 2026', b: '2021' },
      { dim: 'Approved for weight in', a: 'Adults', b: 'Adults and children aged 12 or older (injection)' },
      { dim: 'Approved to lower heart risk', a: 'No, effect not established', b: 'Yes, in adults with heart disease and obesity or overweight' },
      { dim: 'Forms', a: 'Weekly injection', b: 'Weekly injection or daily tablet' },
      { dim: 'Mean weight change in REDEFINE 1 at 68 weeks', a: '−20.4%', b: '−14.9%' },
      { dim: 'Lost 20% or more in REDEFINE 1', a: '53.5%', b: '26.6%' },
      { dim: 'Nausea in REDEFINE 1', a: '55%', b: '44%' },
    ],
    proseSections: [
      {
        title: 'What cagrilintide adds',
        paragraphs: [
          'Semaglutide copies GLP-1, a gut hormone that reduces appetite. Cagrilintide copies amylin, a pancreatic hormone that also reduces appetite but through different receptors. Glemway combines them in equal amounts, up to 2.4 mg of each.',
          'In REDEFINE 1, people taking both lost 5.5 percentage points more body weight on average than people taking semaglutide 2.4 mg alone. They also lost 9.1 points more than people taking cagrilintide alone.',
        ],
      },
      {
        title: 'Side effects in the same trial',
        paragraphs: [
          'Stomach and bowel effects were common with both. In REDEFINE 1, nausea affected 55% of people on Glemway and 44% on semaglutide. Vomiting was 26% and 23%. Diarrhea was about the same, at 25% and 26%.',
          'Fatigue (29% and 19%) and injection site reactions (12% and 3%) were also more common with Glemway. Both labels carry a boxed warning about thyroid C-cell tumors seen in rodents.',
        ],
      },
      {
        title: 'What these trials do not show',
        paragraphs: [
          'The Glemway label says its effect on heart attack, stroke and cardiovascular death has not been established. That benefit has been shown for semaglutide alone.',
          'These trials used semaglutide at doses up to 2.4 mg. Semaglutide is also approved at 7.2 mg (Wegovy HD), which none of them tested against Glemway.',
        ],
      },
    ],
    trials: [
      redefine1,
      { name: 'REDEFINE 5', arm: 'CagriSema vs semaglutide (Japan and Taiwan)', n: '331', duration: '68 wk', endpoint: 'Mean body-weight change, assuming continued treatment', result: '−18.4% vs −11.9% (semaglutide)', note: 'About a quarter of participants had type 2 diabetes.', pmid: '42009015' },
      { name: 'REIMAGINE 2', arm: 'CagriSema vs semaglutide (type 2 diabetes)', n: '2713', duration: '68 wk', endpoint: 'Mean HbA1c change at 2.4 mg, efficacy estimand', result: '−1.91 vs −1.75 percentage points (semaglutide)', note: 'A statistically significant but small difference of 0.16 points. Glemway is not approved to treat diabetes.', pmid: '42251859' },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'Adding cagrilintide to semaglutide 2.4 mg produced more weight loss in two direct phase 3 trials, with somewhat more nausea and fatigue in the larger one. The extra effect on blood sugar was small. Semaglutide alone has more approved uses, including lowering the risk of heart attack and stroke in adults with heart disease and obesity or overweight.',
      ],
    },
    faqs: [
      { q: 'Is Glemway the same as Wegovy?', a: 'No. Wegovy contains semaglutide. Glemway contains semaglutide and a second peptide, cagrilintide. Novo Nordisk makes both, and the Glemway label advises against using it with any other GLP-1 drug, including other semaglutide products.' },
      { q: 'Does CagriSema cause more weight loss than semaglutide?', a: 'In direct trials, yes. In REDEFINE 1, mean loss was 20.4% with CagriSema and 14.9% with semaglutide 2.4 mg after 68 weeks. In REDEFINE 5, it was 18.4% and 11.9%. These are averages, not predictions for one person.' },
      { q: 'Does CagriSema lower blood sugar more than semaglutide?', a: 'Slightly. In REIMAGINE 2, HbA1c fell by 1.91 percentage points with CagriSema and 1.75 with semaglutide 2.4 mg in adults with type 2 diabetes. Glemway is approved for weight management, not for diabetes.' },
      { q: 'Does Glemway have more side effects than semaglutide?', a: 'Some were more common. In REDEFINE 1, nausea affected 55% on Glemway and 44% on semaglutide, and fatigue 29% and 19%. Diarrhea was about equal, and indigestion and belching were less common with Glemway.' },
      { q: 'Is Glemway available in the US?', a: 'The FDA approved it on December 17, 2026, and Novo Nordisk said it expected US availability in early January 2027. This page is a research and educational reference, not medical advice.' },
    ],
    sources: [
      { label: 'Glemway prescribing information (DailyMed)', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=74b84f50-f8c6-43f9-97a0-5e3f83b4990e' },
      { label: 'Wegovy prescribing information (DailyMed)', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ee06186f-2aa3-4990-a760-757579d8f77b' },
      { label: 'Novo Nordisk approval announcement, December 2026', url: 'https://www.novonordisk.com/content/nncorp/global/en/news-and-media/news-and-ir-materials/news-details.html?id=922643' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'CagriSema', alternateName: 'Glemway' },
      { name: 'Semaglutide', alternateName: 'Wegovy' },
    ],
  },
  {
    slug: 'cagrilintide-vs-pramlintide',
    aSlug: 'cagrilintide',
    bSlug: 'pramlintide',
    aName: 'Cagrilintide',
    bName: 'Pramlintide',
    aPill: 'Long-acting amylin analog',
    bPill: 'Short-acting amylin analog',
    metaTitle:
      'Cagrilintide vs Pramlintide (Symlin)',
    metaDescription:
      'Both copy the hormone amylin. Pramlintide lasts under an hour and was approved for diabetes; cagrilintide lasts about a week and was developed for weight loss.',
    keywords: [
      'cagrilintide vs pramlintide',
      'pramlintide vs cagrilintide',
      'long-acting amylin analog',
      'symlin vs cagrilintide',
      'amylin analogs compared',
    ],
    updated: '2027-01-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'two amylin analogs, one weekly and one at mealtimes',
    intro: [
      'Cagrilintide and pramlintide both copy amylin, a hormone the pancreas releases with insulin. Neither is a GLP-1. They differ mainly in how long they last, and that shaped what each one is used for. No trial has compared them directly in people.',
    ],
    atAGlance: [
      { dim: 'Half-life', a: 'About 1 week', b: 'About 50 minutes' },
      { dim: 'How often in studies and labeling', a: 'Once a week', b: 'Before major meals' },
      { dim: 'Developed for', a: 'Weight management', b: 'Diabetes, alongside mealtime insulin' },
      { dim: 'Change from human amylin', a: 'Modified sequence plus a fatty-acid chain', b: 'Three amino acids swapped for proline' },
      { dim: 'Receptors', a: 'Amylin and calcitonin receptors', b: 'Mainly amylin receptors' },
      { dim: 'FDA status', a: 'Approved only with semaglutide, as Glemway (December 2026)', b: 'Approved in 2005 as Symlin; now listed as discontinued' },
      { dim: 'Mean weight loss beyond placebo', a: '8.5 percentage points at 68 weeks (REDEFINE 1)', b: '3.7% at 16 weeks (phase 2, completers)' },
      { dim: 'Main safety concern on the label', a: 'No label for cagrilintide alone', b: 'Boxed warning: severe low blood sugar when used with insulin' },
      massRow('cagrilintide', 'pramlintide'),
    ],
    proseSections: [
      {
        title: 'Why one lasts a week',
        paragraphs: [
          'Human amylin clumps into fibrils, so neither drug is a plain copy. Pramlintide replaces three amino acids with proline, which makes it far less likely to clump. It still clears quickly, with a half-life of 48 to 55 minutes on its label, so it is injected before meals.',
          'Cagrilintide also has a fatty-acid chain that binds albumin, a protein in the blood. More than 99% of it travels bound this way, which slows its removal and gives it a half-life of about a week.',
        ],
      },
      {
        title: 'Different receptor profiles',
        paragraphs: [
          'Amylin receptors are built from the calcitonin receptor plus a helper protein. Laboratory work describes pramlintide as selective for amylin receptors, while cagrilintide also activates the calcitonin receptor on its own (PMID 33727283). Whether that difference matters in people has not been tested directly.',
        ],
      },
      {
        title: 'Different uses',
        paragraphs: [
          'Pramlintide was approved for people with type 1 or type 2 diabetes who use mealtime insulin and still miss their glucose targets. Taken with insulin, it raises the risk of severe low blood sugar. The FDA now lists its products as discontinued, with a marketing end date of January 31, 2027.',
          'Cagrilintide was developed for obesity. The FDA has approved it only as half of Glemway, combined with semaglutide.',
        ],
      },
    ],
    trials: [
      { name: 'REDEFINE 1, cagrilintide arm', arm: 'Cagrilintide 2.4 mg weekly', n: '302 (cagrilintide)', duration: '68 wk', endpoint: 'Mean body-weight change (FDA label, intention-to-treat)', result: '−11.3% vs −2.8% (placebo)', note: 'Adults with obesity or overweight and no diabetes.', pmid: '40544433' },
      { name: 'Cagrilintide phase 2', arm: 'Five weekly doses', n: '706', duration: '26 wk', endpoint: 'Mean body-weight change, assuming continued treatment', result: '−6.0% to −10.8% vs −3.0% (placebo)', pmid: '34798060' },
      { name: 'Pramlintide in obesity, 2007', arm: 'Before meals, three times a day', n: '204', duration: '16 wk', endpoint: 'Placebo-corrected body-weight change in completers', result: '−3.7%', note: 'Doses were higher than in earlier diabetes studies. Pramlintide was never approved for weight loss.', pmid: '17504894' },
      { name: 'Pramlintide in obesity, 2008', arm: 'Six regimens plus lifestyle program', n: '411', duration: '4 months, then an 8-month extension', endpoint: 'Placebo-corrected body-weight change at 12 months in two regimens', result: '−5.6% and −6.8%', note: 'Only 146 people could be evaluated at 12 months.', pmid: '18753666' },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'Pramlintide showed that copying amylin can reduce appetite and weight, but it had to be injected several times a day. Cagrilintide keeps the idea and lasts about a week. Weight loss looks larger in the cagrilintide studies, but they differed in length, population and analysis, so the numbers cannot be ranked against each other.',
      ],
    },
    faqs: [
      { q: 'What is the difference between cagrilintide and pramlintide?', a: 'Mostly how long they last. Pramlintide clears in hours and is injected before meals. Cagrilintide has a fatty-acid chain that keeps it in the blood for about a week, so it is injected weekly. Pramlintide was approved for diabetes, and cagrilintide was developed for weight management.' },
      { q: 'Is cagrilintide or pramlintide a GLP-1?', a: 'Neither is. Both are amylin analogs. Cagrilintide is often discussed with GLP-1 drugs because Glemway combines it with semaglutide, which is one.' },
      { q: 'Is pramlintide still available?', a: 'It is being withdrawn in the US. Drugs@FDA lists Symlin as discontinued, and the FDA product directory gives January 31, 2027 as the marketing end date for SymlinPen.' },
      { q: 'Can cagrilintide replace pramlintide for diabetes?', a: 'It is not approved for that. Cagrilintide is approved only with semaglutide, as Glemway, for weight management. No trial has tested it as a substitute for pramlintide. Anyone affected by the withdrawal should ask their diabetes team.' },
      { q: 'Which causes more weight loss?', a: 'No trial has compared them. Against placebo, cagrilintide showed about 8.5 percentage points more loss at 68 weeks, and pramlintide about 3.7% at 16 weeks. The studies were too different to rank. This page is a research and educational reference.' },
    ],
    sources: [
      { label: 'Glemway prescribing information (DailyMed)', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=74b84f50-f8c6-43f9-97a0-5e3f83b4990e' },
      { label: 'SymlinPen prescribing information (DailyMed)', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4aea30ff-eb0d-45c1-b114-3127966328ff' },
      { label: 'Symlin approval history, NDA 021332 (Drugs@FDA)', url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=021332' },
      { label: 'SymlinPen marketing end date, products 0310-6615 and 0310-6627 (FDA NDC Directory)', url: 'https://dps.fda.gov/ndc' },
      { label: 'Development of cagrilintide, J Med Chem 2021 (PMID 34288673)', url: 'https://pubmed.ncbi.nlm.nih.gov/34288673/' },
      { label: 'Cagrilintide receptor pharmacology, 2021 (PMID 33727283)', url: 'https://pubmed.ncbi.nlm.nih.gov/33727283/' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Cagrilintide' },
      { name: 'Pramlintide', alternateName: 'Symlin' },
    ],
  },
  {
    slug: 'cagrisema-vs-tirzepatide',
    aSlug: 'cagrisema',
    bSlug: 'tirzepatide',
    aName: 'CagriSema',
    bName: 'Tirzepatide',
    aPill: 'Amylin + GLP-1 · FDA approved',
    bPill: 'GIP/GLP-1R · FDA approved',
    metaTitle:
      'CagriSema vs Tirzepatide — Combo vs Single',
    metaDescription:
      'Research comparison of CagriSema (cagrilintide + semaglutide) and tirzepatide (Zepbound) — two ways to exceed semaglutide: co-formulating two peptides vs one dual-receptor molecule. REDEFINE 1 vs SURMOUNT-1 data, cross-trial. Cited.',
    keywords: [
      'cagrisema vs tirzepatide',
      'cagrisema vs zepbound',
      'REDEFINE 1 results',
      'amylin GLP-1 vs GIP GLP-1',
      'next-gen obesity drugs',
    ],
    updated: '2027-01-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'two peptides combined versus one dual-receptor molecule',
    intro: [
      'CagriSema and tirzepatide are two different answers to the same question — how to beat semaglutide on weight. Tirzepatide engineers a second receptor (GIP) into one molecule; CagriSema instead co-formulates two peptides (amylin plus semaglutide). Both are FDA-approved for weight management: tirzepatide as Zepbound in 2023 and CagriSema as Glemway in December 2026.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'Fixed combination of two peptides', b: 'One synthetic dual-agonist molecule' },
      { dim: 'Mechanism', a: 'Amylin (cagrilintide) + GLP-1 (semaglutide)', b: 'GIP + GLP-1 co-agonism' },
      { dim: 'Developer', a: 'Novo Nordisk', b: 'Eli Lilly' },
      { dim: 'Dosing', a: 'Once weekly (injectable)', b: 'Once weekly (injectable)' },
      { dim: 'Mean weight change in separate trials', a: '−20.4% (REDEFINE 1 · 68 weeks)', b: weightSummary('tirzepatide') },
      { dim: 'Approval status', a: 'FDA approved (Glemway, December 2026)', b: 'FDA approved (Mounjaro 2022 · Zepbound 2023)' },
      { dim: 'Molecular identity', a: 'No single formula — a co-formulation', b: '39-aa peptide, ' + catalogMass('tirzepatide') },
      { dim: 'Maturity of evidence', a: 'Phase 3 program reporting', b: 'Multiple completed Phase 3 + CV/OSA data' },
    ],
    proseSections: [
      {
        title: 'Combine two, or engineer one',
        paragraphs: [
          'Tirzepatide activates both GIP and GLP-1 receptors in one molecule. CagriSema combines two peptides, the amylin analog cagrilintide and the GLP-1 receptor agonist semaglutide.',
          'REDEFINE 1 compared CagriSema with its individual components and placebo over 68 weeks. SURMOUNT-1 compared tirzepatide with placebo over 72 weeks. The treatment-policy and treatment-regimen estimates include participants who stopped treatment.',
        ],
      },
    ],
    trials: [
      redefine1,
      weightTrial('tirzepatide', 'Tirzepatide'),
      { name: 'REDEFINE 2', arm: 'CagriSema (type 2 diabetes)', n: '1206', duration: '68 wk', endpoint: 'Mean body-weight change', result: '−13.7% vs −3.4% (placebo)', note: 'Diabetes population — smaller loss, as expected for the class' },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'REDEFINE 1 found greater mean weight loss with CagriSema than with either component alone. It did not include a tirzepatide arm, so its average cannot be ranked against SURMOUNT-1. The open-label REDEFINE 4 trial compared the two directly, and CagriSema did not show non-inferiority to tirzepatide.',
      ],
    },
    faqs: [
      { q: 'What is the difference between CagriSema and tirzepatide?', a: 'Tirzepatide is one synthetic molecule that activates two receptors (GIP and GLP-1). CagriSema is a fixed combination of two separate peptides — cagrilintide (an amylin analog) and semaglutide (a GLP-1 agonist). Both aim to exceed semaglutide’s weight loss, by different means: engineering one multi-receptor molecule versus combining two.' },
      { q: 'Which produces more weight loss?', a: 'REDEFINE 1 followed participants for 68 weeks and SURMOUNT-1 for 72 weeks. Neither compared the two drugs. REDEFINE 4 did: over 84 weeks in 809 adults, weight fell by 23.0% with CagriSema and 25.5% with tirzepatide, and CagriSema did not show non-inferiority.' },
      { q: 'Is CagriSema FDA-approved?', a: 'Yes. The FDA approved it as Glemway on December 17, 2026 for weight management. Tirzepatide is FDA-approved as Mounjaro (type 2 diabetes) and Zepbound (weight management).' },
      { q: 'Why did CagriSema “disappoint” if it beat semaglutide?', a: 'It clearly beat semaglutide and cagrilintide alone, confirming the combination works. The disappointment was relative to expectations — the market had anticipated ~25% weight loss, and ~20.4% fell short of that bar while still being a strong absolute result. This page is a research and educational reference.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'CagriSema', alternateName: 'Cagrilintide/semaglutide' },
      { name: 'Tirzepatide', alternateName: 'Zepbound' },
    ],
  },
  {
    slug: 'cagrisema-vs-retatrutide',
    aSlug: 'cagrisema',
    bSlug: 'retatrutide',
    aName: 'CagriSema',
    bName: 'Retatrutide',
    aPill: 'Amylin + GLP-1 · FDA approved',
    bPill: 'Triple agonist · investigational',
    metaTitle:
      'CagriSema vs Retatrutide — Combo vs Triple',
    metaDescription:
      'Research comparison of CagriSema (cagrilintide + semaglutide) and retatrutide (GIP/GLP-1/glucagon triple agonist) — two next-generation obesity drugs built on opposite strategies. ~20% vs ~24%, cross-trial. Cited.',
    keywords: [
      'cagrisema vs retatrutide',
      'retatrutide vs cagrisema',
      'next generation obesity drugs',
      'amylin combination vs triple agonist',
      'novo vs lilly obesity',
    ],
    updated: '2027-01-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'the combination versus the triple agonist',
    intro: [
      'CagriSema combines two peptides that target amylin and GLP-1 receptors. Retatrutide is a single peptide that activates GIP, GLP-1 and glucagon receptors. The studies below measured weight change over different periods.',
    ],
    atAGlance: [
      { dim: 'Strategy', a: 'Combine two peptides', b: 'One molecule, three receptors' },
      { dim: 'Mechanism', a: 'Amylin (cagrilintide) + GLP-1 (semaglutide)', b: 'GIP + GLP-1 + glucagon' },
      { dim: 'Developer', a: 'Novo Nordisk', b: 'Eli Lilly (LY3437943)' },
      { dim: 'Mean weight change in separate trials', a: '−20.4% (REDEFINE 1 · 68 weeks)', b: '−24.2% (Phase 2 · 12 mg · 48 weeks)' },
      { dim: 'Extra vs GLP-1', a: 'Amylin — a separate satiety pathway', b: 'GIP (insulinotropic) + glucagon (energy expenditure, liver fat)' },
      { dim: 'Approval status', a: 'FDA approved (Glemway, December 2026)', b: 'Investigational (Phase 3 TRIUMPH)' },
      { dim: 'Molecular identity', a: 'No single formula — a co-formulation', b: 'Single peptide, ' + catalogMass('retatrutide') },
      { dim: 'Maturity of evidence', a: 'Phase 3 reporting', b: 'Phase 3 results reported in TRIUMPH-4' },
    ],
    columnSections: [
      {
        title: 'Two ways to add to GLP-1',
        columns: [
          {
            heading: 'CagriSema — add amylin (combination)',
            accent: 'a',
            points: [
              'Keeps semaglutide’s GLP-1 mechanism intact',
              'Adds cagrilintide, a long-acting amylin analog, as a second satiety signal',
              'Two molecules, each with its own certificate of analysis',
              'REDEFINE 1: ~20.4% over 68 weeks',
            ],
          },
          {
            heading: 'Retatrutide — add GIP + glucagon (triple)',
            accent: 'b',
            points: [
              'GIP: complementary insulinotropic and adipose signaling',
              'Glucagon: raises energy expenditure and mobilizes liver fat',
              'One engineered peptide activating all three receptors',
              'The phase 2 obesity study measured weight change at 24 and 48 weeks',
            ],
          },
        ],
      },
    ],
    trials: [
      redefine1,
      retatrutidePhase2,
      { name: 'Phase 3 programs', arm: 'REDEFINE (Novo) · TRIUMPH (Lilly)', duration: 'Ongoing', endpoint: 'Confirmatory efficacy/safety', result: 'CagriSema FDA-approved in December 2026; retatrutide not approved', note: 'Head-to-head trials between them have not been run' },
    ],
    verdict: {
      title: 'What the evidence supports — and what it doesn’t',
      paragraphs: [
        'REDEFINE 1 compared CagriSema with its components and placebo. The phase 2 retatrutide study compared several doses with placebo. Neither study tested the two against each other.',
      ],
    },
    faqs: [
      { q: 'What is the difference between CagriSema and retatrutide?', a: 'CagriSema is a combination of two peptides — cagrilintide (amylin) and semaglutide (GLP-1). Retatrutide is a single molecule that activates three receptors — GIP, GLP-1, and glucagon. CagriSema adds a separate satiety pathway (amylin); retatrutide adds insulinotropic (GIP) and energy-expenditure/liver-fat (glucagon) mechanisms.' },
      { q: 'Which causes more weight loss?', a: 'REDEFINE 1 measured mean weight change at 68 weeks. The phase 2 retatrutide results shown here are from 48 weeks. Comparing those figures cannot establish which compound produces greater weight loss.' },
      { q: 'Are either approved?', a: 'CagriSema is. The FDA approved it as Glemway on December 17, 2026. Retatrutide is still investigational, in Eli Lilly’s Phase 3 TRIUMPH program.' },
      { q: 'What does the glucagon arm give retatrutide that CagriSema lacks?', a: 'Glucagon-receptor agonism is studied for increased energy expenditure and hepatic (liver) fat reduction — effects that neither GLP-1 nor amylin provide directly. CagriSema’s advantage is being buildable from two already well-characterized peptides. This page is a research and educational reference.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'CagriSema', alternateName: 'Cagrilintide/semaglutide' },
      { name: 'Retatrutide', alternateName: 'LY3437943' },
    ],
  },
  {
    slug: 'survodutide-vs-retatrutide',
    aSlug: 'survodutide',
    bSlug: 'retatrutide',
    aName: 'Survodutide',
    bName: 'Retatrutide',
    aPill: 'Glucagon/GLP-1 · investigational',
    bPill: 'GIP/GLP-1/glucagon · investigational',
    metaTitle:
      'Survodutide vs Retatrutide — Dual vs Triple',
    metaDescription:
      'Research comparison of survodutide (glucagon/GLP-1 dual, MASH Breakthrough) and retatrutide (GIP/GLP-1/glucagon triple) — both lean on the glucagon arm for energy expenditure and liver fat. What adding GIP changes, and the NEJM MASH data. Cited.',
    keywords: [
      'survodutide vs retatrutide',
      'glucagon GLP-1 dual vs triple agonist',
      'survodutide MASH',
      'BI 456906 vs LY3437943',
      'glucagon agonist obesity liver',
    ],
    updated: '2026-11-12',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'the glucagon dual versus the triple agonist',
    intro: [
      'Survodutide and retatrutide both activate glucagon and GLP-1 receptors. Retatrutide also activates the GIP receptor. The trials below measured different outcomes, including liver histology and body weight.',
    ],
    atAGlance: [
      { dim: 'Receptor targets', a: 'Glucagon-R + GLP-1R', b: 'GIP-R + GLP-1R + glucagon-R' },
      { dim: 'Agonism class', a: 'Dual agonist (glucagon/GLP-1)', b: 'Triple agonist' },
      { dim: 'Developer', a: 'Boehringer Ingelheim / Zealand (BI 456906)', b: 'Eli Lilly (LY3437943)' },
      { dim: 'Distinctive program', a: 'MASH — FDA Breakthrough Therapy', b: 'Obesity and knee osteoarthritis in TRIUMPH-4' },
      { dim: 'Weight study', a: 'SYNCHRONIZE-1 · 76 weeks', b: 'Phase 2 · 48 weeks' },
      { dim: 'Shared glucagon rationale', a: 'Energy expenditure + hepatic-fat mobilization', b: 'Energy expenditure + hepatic-fat mobilization' },
      { dim: 'Extra receptor', a: '— (no GIP)', b: 'GIP — complementary insulinotropic/adipose signal' },
      { dim: 'Approval status', a: 'Investigational (Phase 3 SYNCHRONIZE)', b: 'Investigational (Phase 3 TRIUMPH)' },
      massRow('survodutide', 'retatrutide'),
    ],
    proseSections: [
      {
        title: 'What the third receptor adds',
        paragraphs: [
          'Both molecules recruit glucagon for the same reasons: on top of GLP-1’s appetite and glycemic effects, glucagon-receptor activation is studied for raising energy expenditure and mobilizing fat from the liver. That shared logic is why survodutide’s standout data is in the liver — in a Phase 2 MASH trial (NEJM 2024), 62% of patients on the 4.8 mg dose achieved MASH improvement without worsening fibrosis versus 14% on placebo, with fibrosis improvement up to ~52% — earning it FDA Breakthrough Therapy designation for MASH.',
          'The retatrutide phase 2 obesity trial measured weight change. The survodutide MASH trial assessed liver tissue. Neither study can isolate the effect of adding GIP receptor activity.',
        ],
      },
    ],
    trials: [
      { name: 'Survodutide MASH Phase 2', arm: 'Survodutide 4.8 mg', n: '293', duration: '48 wk', endpoint: 'MASH improvement, no worsening fibrosis', result: '62% vs 14% (placebo)', note: 'NEJM 2024; fibrosis improvement up to ~52% vs ~26%' },
      retatrutidePhase2,
      { name: 'SYNCHRONIZE-1', arm: 'Survodutide (up to 6 mg)', duration: '76 wk', endpoint: 'Mean body-weight change (obesity, no diabetes)', result: 'Up to −16.6% vs −3.2% (placebo)', note: 'Phase 3, efficacy estimand; reported 2026. Neither drug is FDA-approved and no head-to-head between them has been run' },
    ],
    verdict: {
      title: 'What the evidence supports',
      paragraphs: [
        'Changes in liver histology and body weight answer different questions. The separate obesity trials also differ in duration and participants. Their group averages cannot rank these compounds or predict individual outcomes.',
      ],
    },
    faqs: [
      { q: 'What is the difference between survodutide and retatrutide?', a: 'Survodutide is a glucagon/GLP-1 dual agonist; retatrutide adds a third receptor, GIP, making it a GIP/GLP-1/glucagon triple agonist. Both use the glucagon arm for energy expenditure and liver-fat reduction. Survodutide’s strongest data is in MASH (fatty liver disease); retatrutide’s is the largest weight loss reported for the class.' },
      { q: 'Which is better for fatty liver (MASH)?', a: 'Survodutide has the more advanced dedicated liver program — in a Phase 2 MASH trial (NEJM 2024) 62% on the 4.8 mg dose achieved MASH improvement without worsening fibrosis versus 14% on placebo, and it holds FDA Breakthrough Therapy designation for MASH. Retatrutide is also studied for hepatic fat but is framed primarily around weight.' },
      { q: 'Which causes more weight loss?', a: 'SYNCHRONIZE-1 and the phase 2 retatrutide study measured weight change in separate populations over different periods. Neither trial directly compared these two compounds.' },
      { q: 'Are either FDA-approved?', a: 'No. Both are investigational — survodutide (Boehringer Ingelheim / Zealand) in the SYNCHRONIZE program and retatrutide (Eli Lilly) in TRIUMPH. Neither is FDA-approved. This page is a research and educational reference.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Survodutide', alternateName: 'BI 456906' },
      { name: 'Retatrutide', alternateName: 'LY3437943' },
    ],
  },
  {
    slug: 'mazdutide-vs-tirzepatide',
    aSlug: 'mazdutide',
    bSlug: 'tirzepatide',
    aName: 'Mazdutide',
    bName: 'Tirzepatide',
    aPill: 'Glucagon/GLP-1 · approved in China',
    bPill: 'GIP/GLP-1R · FDA approved',
    metaTitle:
      'Mazdutide vs Tirzepatide — Glucagon vs GIP',
    metaDescription:
      'Research comparison of mazdutide (glucagon/GLP-1 dual, approved in China) and tirzepatide (GIP/GLP-1 dual, FDA-approved) — same “dual agonist” class, different second receptor, different geography of approval. GLORY-1 vs SURMOUNT-1. Cited.',
    keywords: [
      'mazdutide vs tirzepatide',
      'glucagon GLP-1 vs GIP GLP-1',
      'mazdutide GLORY-1',
      'IBI362 vs tirzepatide',
      'dual agonist comparison',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'two dual agonists, two different second receptors',
    intro: [
      'Mazdutide and tirzepatide are both “dual agonists,” but they pair GLP-1 with a different second receptor — mazdutide with glucagon, tirzepatide with GIP. That single choice changes what each does, and their approval geographies differ too: tirzepatide is FDA-approved, while mazdutide reached the market first in China.',
    ],
    atAGlance: [
      { dim: 'Receptor targets', a: 'Glucagon-R + GLP-1R', b: 'GIP-R + GLP-1R' },
      { dim: 'Second receptor', a: 'Glucagon — energy expenditure, liver fat', b: 'GIP — insulinotropic, adipose signaling' },
      { dim: 'Molecular basis', a: 'Oxyntomodulin-based (natural dual hormone)', b: 'Chimeric GIP/GLP-1, de novo design' },
      { dim: 'Developer', a: 'Eli Lilly / Innovent (IBI362)', b: 'Eli Lilly' },
      { dim: 'Approval status', a: 'Approved in China (NMPA, 2025); not FDA-approved', b: 'FDA approved (Mounjaro 2022 · Zepbound 2023)' },
      { dim: 'Mean weight change in separate trials', a: '−14.8% (GLORY-1 · 6 mg · 48 weeks)', b: weightSummary('tirzepatide') },
      { dim: 'Pivotal trial', a: 'GLORY-1 (Chinese adults)', b: 'SURMOUNT-1' },
      massRow('mazdutide', 'tirzepatide'),
    ],
    proseSections: [
      {
        title: 'Glucagon or GIP — the partner matters',
        paragraphs: [
          'Tirzepatide pairs GLP-1 receptor activity with GIP receptor activity. Mazdutide is an oxyntomodulin analog that activates the GLP-1 and glucagon receptors. Researchers are studying how glucagon signaling affects energy expenditure and liver fat.',
          'The other real difference is where they are approved. Tirzepatide is FDA-approved in the United States. Mazdutide was approved first by China’s NMPA in 2025 — the first glucagon/GLP-1 dual agonist to reach any market — on the strength of the Phase 3 GLORY-1 trial, where the 6 mg dose produced ~14.8% mean weight loss over 48 weeks in Chinese adults (higher doses reached about 20%). It is not FDA-approved, and a head-to-head Phase 3 against semaglutide (GLORY-3) is underway, but none exists against tirzepatide.',
        ],
      },
    ],
    trials: [
      { name: 'GLORY-1', arm: 'Mazdutide 6 mg (and 4 mg)', n: '610', duration: '48 wk', endpoint: 'Mean body-weight change (Chinese adults)', result: '−14.8% (6 mg) · −12.0% (4 mg) vs −0.5% (placebo)', note: 'Basis for China NMPA approval; ~20% reported at 9 mg' },
      weightTrial('tirzepatide', 'Tirzepatide'),
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'GLORY-1 and SURMOUNT-1 followed different populations for different lengths of time. These studies cannot isolate the effect of choosing one receptor combination over the other. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between mazdutide and tirzepatide?', a: 'Both are dual agonists that keep GLP-1 and add a second receptor — but mazdutide adds glucagon (for energy expenditure and liver-fat effects) while tirzepatide adds GIP (an insulinotropic and adipose signal). Mazdutide is built on the natural hormone oxyntomodulin; tirzepatide is a de-novo chimeric peptide.' },
      { q: 'Is mazdutide FDA-approved?', a: 'No. Mazdutide was approved by China’s NMPA in 2025 — first for weight management, then type 2 diabetes — making it the first glucagon/GLP-1 dual agonist approved anywhere. It is not FDA-approved; outside China it remains investigational. Tirzepatide is FDA-approved (Mounjaro, Zepbound).' },
      { q: 'Which produces more weight loss?', a: 'GLORY-1 followed participants for 48 weeks and SURMOUNT-1 for 72 weeks. The studies enrolled different populations and did not compare mazdutide directly with tirzepatide.' },
      { q: 'Why choose glucagon over GIP as the second receptor?', a: 'It is a design trade-off, not a settled answer. Glucagon agonism adds energy expenditure and liver-fat mobilization; GIP adds an insulinotropic and adipose signal. The two Phase 3 programs — and eventual head-to-head trials — are what will clarify which pairing wins for which endpoint. This page is a research and educational reference.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Mazdutide', alternateName: 'IBI362' },
      { name: 'Tirzepatide', alternateName: 'Zepbound' },
    ],
  },
  {
    slug: 'ghrp-2-vs-ghrp-6',
    aSlug: 'ghrp-2',
    bSlug: 'ghrp-6',
    aName: 'GHRP-2',
    bName: 'GHRP-6',
    aPill: 'GHRP · potent · Japan-approved dx',
    bPill: 'GHRP · the original · appetite',
    metaTitle:
      'GHRP-2 vs GHRP-6 — Potency vs Appetite',
    metaDescription:
      'Research comparison of GHRP-2 (pralmorelin) and GHRP-6 — both hexapeptide ghrelin-receptor GH secretagogues, but GHRP-2 is the more potent, less-hunger successor while GHRP-6 is the original that led to the discovery of ghrelin. Cited.',
    keywords: [
      'GHRP-2 vs GHRP-6',
      'GHRP comparison',
      'pralmorelin',
      'GHRP-6 appetite',
      'growth hormone releasing peptide',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'the potent successor versus the original',
    intro: [
      'GHRP-2 and GHRP-6 are the two classic “numbered” growth-hormone-releasing peptides — both hexapeptides on the same ghrelin receptor, one generation apart. GHRP-6 came first and made history; GHRP-2 was tuned from it for more growth hormone and less hunger. Choosing between them is really choosing what you want the ghrelin arm to do.',
    ],
    atAGlance: [
      { dim: 'Generation', a: 'Second-generation (refined from GHRP-6)', b: 'First-generation (the original GHRP)' },
      { dim: 'Receptor', a: 'GHS-R1a (ghrelin receptor)', b: 'GHS-R1a (ghrelin receptor)' },
      { dim: 'GH potency', a: 'Higher — more GH per dose', b: 'Lower than GHRP-2' },
      { dim: 'Appetite stimulation', a: 'Modest', b: 'Strong — its hallmark effect' },
      { dim: 'Cortisol / prolactin', a: 'Can rise at higher doses (less selective than ipamorelin)', b: 'Can rise (least selective of the family)' },
      { dim: 'Regulatory status', a: 'Approved in Japan as a GH-deficiency diagnostic (pralmorelin)', b: 'None — research compound' },
      { dim: 'Historical role', a: 'Refined successor', b: 'The probe that led to cloning GHS-R1a (1996) and discovering ghrelin (1999)' },
      { dim: 'Chain', a: '6 aa (hexapeptide)', b: '6 aa (hexapeptide)' },
      massRow('ghrp-2', 'ghrp-6'),
      { dim: 'FDA approval', a: 'None (US)', b: 'None' },
    ],
    proseSections: [
      {
        title: 'Same receptor, one generation apart',
        paragraphs: [
          'GHRP-6 is where this entire class begins. Developed out of Cyril Bowers’ work on enkephalin-derived peptides, it was among the first compounds shown to release growth hormone through a receptor separate from GHRH — an orphan receptor whose natural ligand was unknown. GHRP-6 became the pharmacological probe used to find it: the hunt led to cloning the GH-secretagogue receptor (GHS-R1a) in 1996 and, in 1999, to identifying its endogenous ligand, the hunger hormone ghrelin. That lineage is why GHRP-6’s signature effect is appetite — it is, in effect, a synthetic mimic of a hormone discovered only afterward, and it provokes the sharpest hunger of the family.',
          'GHRP-2 (pralmorelin) is the engineered successor. It keeps the same ghrelin-receptor mechanism but was tuned for more growth hormone per dose and markedly less of GHRP-6’s hunger — and it went further than almost any GHRP toward legitimacy, earning approval in Japan as a single-injection diagnostic for pituitary GH reserve. Both remain less selective than ipamorelin, and at higher doses each can nudge cortisol and prolactin. So the practical split is clear: GHRP-2 for a stronger, cleaner GH signal; GHRP-6 when the ghrelin-like appetite effect is itself the point (or the object of study).',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'GHRP-2 is the more useful GH secretagogue of the two — more potent, much less hunger, and the only one with a regulatory approval anywhere (Japan, as a diagnostic). GHRP-6 is historically the more important molecule, the probe that opened up the ghrelin system, and it remains the reference when the appetite effect matters. Neither is FDA-approved, both are less selective than ipamorelin, and both are commonly studied alongside a GHRH analog for complementary, pulse-preserving release. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between GHRP-2 and GHRP-6?', a: 'Both are hexapeptide GHRPs that release growth hormone via the ghrelin receptor. GHRP-2 (pralmorelin) is the more potent, more refined successor — more GH per dose and much less appetite stimulation — and is an approved diagnostic in Japan. GHRP-6 is the original, less potent, and causes the strongest hunger of the family.' },
      { q: 'Which causes more hunger?', a: 'GHRP-6, by a wide margin. Its strong, ghrelin-like appetite stimulation is its hallmark effect; GHRP-2 was specifically tuned to release GH with much less of that hunger.' },
      { q: 'Why is GHRP-6 historically important?', a: 'GHRP-6 was the pharmacological probe used to identify the GH-secretagogue receptor (GHS-R1a, cloned 1996) and its natural ligand, ghrelin (1999) — a discovery that reframed GHRP-6 as a synthetic mimic of a hormone found only afterward.' },
      { q: 'Are either FDA-approved?', a: 'No. GHRP-2 is approved in Japan as a diagnostic (pralmorelin) but not by the FDA; GHRP-6 is a research compound. This page is a research and educational reference.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'GHRP-2', alternateName: 'Pralmorelin' },
      { name: 'GHRP-6' },
    ],
  },
  {
    slug: 'dihexa-vs-semax',
    aSlug: 'dihexa',
    bSlug: 'semax',
    aName: 'Dihexa',
    bName: 'Semax',
    aPill: 'Angiotensin IV–derived · HGF/c-Met',
    bPill: 'ACTH(4-10) analog · BDNF',
    metaTitle:
      'Dihexa vs Semax — Synaptogenesis',
    metaDescription:
      'Research comparison of dihexa and Semax — two very different nootropic peptides: dihexa is a potent angiotensin-IV–derived synaptogenic compound (HGF/c-Met) with little human data, while Semax is an ACTH(4-10) analog with decades of Russian clinical use. Cited.',
    keywords: [
      'dihexa vs semax',
      'nootropic peptide comparison',
      'dihexa synaptogenesis',
      'semax BDNF',
      'cognitive peptide',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Cognitive Peptides', href: '/cognitive-peptides' },
    headline: 'raw synaptogenic potency versus a proven neuropeptide',
    intro: [
      'Dihexa and Semax are both studied for cognition, but they sit at opposite ends of the risk/evidence spectrum. Dihexa is an engineered compound with an extraordinary potency claim and almost no human data; Semax is a neuropeptide with decades of clinical use behind it, in one country. The contrast is as much about evidence as mechanism.',
    ],
    atAGlance: [
      { dim: 'Origin', a: 'Engineered from angiotensin IV (WSU, Harding lab)', b: 'ACTH(4-10) analog (Russia)' },
      { dim: 'Mechanism', a: 'Potentiates HGF signaling at c-Met → synaptogenesis', b: 'Induces BDNF / NGF; melanocortin signaling, no HPA activation' },
      { dim: 'Signature claim', a: 'Synaptogenesis orders of magnitude beyond BDNF (preclinical)', b: 'Neurotrophic induction + monoaminergic tone' },
      { dim: 'Typical route (research)', a: 'Oral (designed for it)', b: 'Intranasal' },
      { dim: 'Clinical use', a: 'None — early-stage', b: 'Approved in Russia (stroke, cognition, optic-nerve disease)' },
      { dim: 'Evidence base', a: 'Preclinical only; human safety uncharacterized', b: 'Decades of Russian clinical use; limited Western replication' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
    ],
    proseSections: [
      {
        title: 'A potent unknown versus a used-but-under-replicated peptide',
        paragraphs: [
          'Dihexa came out of Joseph Harding’s group at Washington State University, engineered from angiotensin IV — a blood-pressure-hormone fragment that unexpectedly supported learning and memory — into a stabilized, orally active, brain-penetrant molecule. Its headline is potency: in the original preclinical assays it promoted new synapse formation at concentrations orders of magnitude below BDNF, working through the hepatocyte growth factor (HGF) / c-Met pathway rather than a classic neurotransmitter system. That is exactly what makes it interesting — and exactly why its safety is a genuine open question: a small molecule that powerfully drives cell-growth signaling has essentially no human characterization.',
          'Semax is the opposite profile. A heptapeptide analog of ACTH(4-10), it induces neurotrophic factors (BDNF, NGF, trkB) and modulates dopaminergic and serotonergic tone without activating the stress (HPA) axis, and it has been used clinically in Russia for stroke, cognitive impairment, and optic-nerve disease for decades. Its weakness is not safety experience but replication: most controlled data are Russian-language, with limited independent Western confirmation. So the choice is a real trade-off — Semax offers a longer human track record with a thinner Western evidence base; dihexa offers a striking mechanism and potency with almost no human data at all.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These are not interchangeable, and the honest differentiator is evidence, not just mechanism. Semax is a neuropeptide with a long (if geographically narrow) clinical history and a neurotrophic-induction mechanism; dihexa is an early-stage synaptogenic compound with a remarkable preclinical potency claim via HGF/c-Met and an essentially uncharacterized human safety profile. Neither is FDA-approved. For a research reference, Semax is the better-documented of the two, and dihexa the more experimental. This page is a research and educational reference, not medical advice.',
      ],
    },
    faqs: [
      { q: 'What is the difference between dihexa and Semax?', a: 'Dihexa is an engineered, orally active peptidomimetic derived from angiotensin IV that promotes synapse formation through the HGF / c-Met pathway, with very high preclinical potency but almost no human data. Semax is an ACTH(4-10) analog that induces neurotrophic factors (BDNF, NGF) and is used clinically in Russia for stroke and cognition. Different mechanisms, and very different amounts of human experience.' },
      { q: 'Which has more evidence in humans?', a: 'Semax — it has been used clinically in Russia for decades for stroke and cognitive disorders, though most controlled data are Russian-language with limited Western replication. Dihexa’s evidence is preclinical, and its human safety is essentially uncharacterized.' },
      { q: 'Is dihexa safe?', a: 'Its safety in humans is not established. Dihexa is an early-stage research compound that potently drives cell-growth (HGF / c-Met) signaling, and it has not been characterized in controlled human studies. Neither dihexa nor Semax is FDA-approved.' },
      { q: 'How do their mechanisms differ?', a: 'Dihexa is proposed to work by potentiating hepatocyte growth factor (HGF) signaling at the c-Met receptor to drive synaptogenesis. Semax induces neurotrophic factors (BDNF, NGF) and modulates monoaminergic tone without activating the stress axis. This page is a research and educational reference.' },
    ],
    relatedAreas: ['cognition-neuroprotection'],
    about: [
      { name: 'Dihexa', alternateName: 'PNB-0408' },
      { name: 'Semax' },
    ],
  },
  {
    slug: 'cerebrolysin-vs-semax',
    aSlug: 'cerebrolysin',
    bSlug: 'semax',
    aName: 'Cerebrolysin',
    bName: 'Semax',
    aPill: 'Porcine neurotrophic mixture · approved abroad',
    bPill: 'ACTH(4-10) peptide · Russia',
    metaTitle:
      'Cerebrolysin vs Semax — Neurotrophics',
    metaDescription:
      'Research comparison of Cerebrolysin and Semax — both neuroprotective and used clinically outside the US for stroke, but Cerebrolysin is an injectable porcine-brain peptide mixture that mimics neurotrophic factors, while Semax is a single intranasal ACTH(4-10) peptide that induces them. Cited.',
    keywords: [
      'cerebrolysin vs semax',
      'neuroprotective peptide comparison',
      'cerebrolysin stroke',
      'semax nootropic',
      'neurotrophic peptide',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Cognitive Peptides', href: '/cognitive-peptides' },
    headline: 'a neurotrophic mixture versus a single neuropeptide',
    intro: [
      'Cerebrolysin and Semax are both neuroprotective agents used clinically outside the United States — often for the same indication, stroke recovery — but they could hardly be more different as molecules. One is a defined mixture of many brain-derived fragments; the other is a single seven-residue peptide. And they approach neurotrophic support from opposite directions.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'Standardized porcine-brain peptide/amino-acid mixture', b: 'Single synthetic heptapeptide (ACTH(4-10) analog)' },
      { dim: 'Composition', a: '~15% low-MW peptides + ~85% free amino acids', b: 'One defined sequence (MEHFPGP)' },
      { dim: 'Neurotrophic approach', a: 'Mimics endogenous factors (BDNF, NGF, GDNF)', b: 'Induces the body to make BDNF / NGF' },
      { dim: 'Route', a: 'Injectable (IV / IM)', b: 'Intranasal' },
      { dim: 'Lead indications', a: 'Stroke, traumatic brain injury, dementia', b: 'Stroke, cognitive impairment, optic-nerve disease' },
      { dim: 'Regulatory status', a: 'Approved in ~44 countries (not FDA)', b: 'Approved in Russia (not FDA)' },
      { dim: 'Molecular identity', a: 'No single formula — a defined mixture', b: '7-aa peptide' },
      { dim: 'FDA approval', a: 'None (US)', b: 'None (US)' },
    ],
    proseSections: [
      {
        title: 'Supply the factors, or trigger them',
        paragraphs: [
          'Cerebrolysin is one of the few entries here that is not a single peptide at all but a defined biological mixture — low-molecular-weight neuropeptides (about 15%) and free amino acids (about 85%), produced by controlled enzymatic breakdown of purified pig-brain proteins and standardized by peptide-nitrogen content. Its small peptide fraction can cross the blood–brain barrier, where it is proposed to reproduce, in part, the actions of the brain’s own neurotrophic factors — BDNF, NGF, GDNF. It has one of the largest clinical literatures of any nootropic, is delivered by injection, and is approved in roughly 44 countries for stroke, traumatic brain injury, and dementia.',
          'Semax reaches a related goal from the other end. Rather than supplying neurotrophic-like material, this single ACTH(4-10) heptapeptide induces the body to raise its own BDNF and NGF, alongside monoaminergic effects, without activating the stress axis — and it is given intranasally. It is approved in Russia for stroke, cognitive impairment, and optic-nerve disease. So the mechanistic split is neat: Cerebrolysin is broad neurotrophic replacement in a syringe; Semax is targeted neurotrophic induction in a nasal spray. Both share the same caveat — used and approved abroad, but not FDA-approved, with Western controlled evidence that remains debated.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'Two neuroprotective agents that meet at the same indications by different routes and different chemistry. Cerebrolysin is an injectable, broad porcine-brain neurotrophic mixture with a large but debated clinical literature and approval in dozens of countries; Semax is a single intranasal neuropeptide that induces the body’s own neurotrophic factors, approved in Russia. Neither is FDA-approved, and for both the honest limitation is the strength and independence of the controlled evidence. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between Cerebrolysin and Semax?', a: 'Cerebrolysin is a standardized mixture of small peptides and amino acids made from porcine brain, given by injection, that mimics neurotrophic factors like BDNF and NGF. Semax is a single synthetic ACTH(4-10) peptide, given intranasally, that induces the body to produce those factors. One supplies neurotrophic-like material; the other triggers it.' },
      { q: 'Are they used for the same things?', a: 'They overlap — both are used abroad for stroke recovery and cognition. Cerebrolysin is also used for traumatic brain injury and dementia; Semax is also approved in Russia for optic-nerve disease. Neither is FDA-approved in the US.' },
      { q: 'Is Cerebrolysin a peptide?', a: 'Not a single one — it is a defined biological mixture (about 15% low-molecular-weight peptides and 85% free amino acids), so it has no single sequence or molecular formula. Semax, by contrast, is one seven-residue peptide.' },
      { q: 'Are either FDA-approved?', a: 'No. Cerebrolysin is approved in roughly 44 countries and Semax in Russia, but neither is FDA-approved in the United States. This page is a research and educational reference.' },
    ],
    relatedAreas: ['cognition-neuroprotection'],
    about: [
      { name: 'Cerebrolysin' },
      { name: 'Semax' },
    ],
  },
  {
    slug: 'survodutide-vs-mazdutide',
    aSlug: 'survodutide',
    bSlug: 'mazdutide',
    aName: 'Survodutide',
    bName: 'Mazdutide',
    aPill: 'Glucagon/GLP-1 · MASH · investigational',
    bPill: 'Glucagon/GLP-1 · approved in China',
    metaTitle:
      'Survodutide vs Mazdutide — Dual Agonists',
    metaDescription:
      'Research comparison of survodutide (BI 456906) and mazdutide (IBI362) — the two leading glucagon/GLP-1 dual agonists. Same receptor pair, different molecular origins (engineered vs oxyntomodulin-based) and different status (MASH Breakthrough vs China-approved). Cited.',
    keywords: [
      'survodutide vs mazdutide',
      'glucagon GLP-1 dual agonist comparison',
      'BI 456906 vs IBI362',
      'survodutide MASH',
      'mazdutide China approval',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GLP-1 Peptides', href: '/glp-1' },
    headline: 'two roads to the same dual mechanism',
    intro: [
      'Survodutide and mazdutide are the two most advanced glucagon/GLP-1 dual agonists — the same receptor pairing, reached from different molecular starting points and carried by different companies to different milestones. One leads with fatty-liver disease; the other became the first of its class to win an approval anywhere.',
    ],
    atAGlance: [
      { dim: 'Receptor targets', a: 'Glucagon-R + GLP-1R', b: 'Glucagon-R + GLP-1R' },
      { dim: 'Molecular basis', a: 'Engineered acylated peptide (de novo)', b: 'Oxyntomodulin-based (natural dual hormone)' },
      { dim: 'Developer', a: 'Boehringer Ingelheim / Zealand (BI 456906)', b: 'Eli Lilly / Innovent (IBI362)' },
      { dim: 'Distinctive milestone', a: 'FDA Breakthrough Therapy for MASH', b: 'First GCG/GLP-1 dual approved anywhere (China, 2025)' },
      { dim: 'Approval status', a: 'Investigational (Phase 3 SYNCHRONIZE)', b: 'Approved in China; investigational elsewhere' },
      { dim: 'Weight data', a: 'Double-digit mean (Phase 2/3)', b: '~14.8% (GLORY-1, 6 mg, 48 wk; ~20% at 9 mg)' },
      { dim: 'Lead emphasis', a: 'Liver (MASH) + obesity', b: 'Obesity + type 2 diabetes' },
      massRow('survodutide', 'mazdutide'),
      { dim: 'FDA approval', a: 'None', b: 'None (US)' },
    ],
    proseSections: [
      {
        title: 'Same receptors, different starting points',
        paragraphs: [
          'The two molecules aim at exactly the same target — pairing GLP-1’s appetite and glycemic effects with glucagon-driven energy expenditure and hepatic-fat mobilization — but they were built differently. Survodutide (BI 456906) is a de-novo engineered, acylated once-weekly peptide from Boehringer Ingelheim and Zealand Pharma. Mazdutide (IBI362) is built on oxyntomodulin, the natural gut hormone that already activates both the GLP-1 and glucagon receptors on its own, developed by Eli Lilly and licensed to Innovent for China.',
          'Where they diverge most is the path each has taken. Survodutide’s standout is the liver: it holds FDA Breakthrough Therapy designation for MASH, and in a Phase 2 MASH trial (NEJM 2024) 62% of patients on the 4.8 mg dose achieved MASH improvement without worsening fibrosis versus 14% on placebo. Mazdutide’s standout is regulatory: on the strength of the Phase 3 GLORY-1 trial (~14.8% mean weight loss at 6 mg over 48 weeks, and about 20% at 9 mg), China’s NMPA approved it in 2025 — making it the first glucagon/GLP-1 dual agonist approved anywhere. Neither is FDA-approved, and no head-to-head trial between them exists.',
        ],
      },
    ],
    trials: [
      { name: 'Survodutide MASH Phase 2', arm: 'Survodutide 4.8 mg', n: '293', duration: '48 wk', endpoint: 'MASH improvement, no worsening fibrosis', result: '62% vs 14% (placebo)', note: 'NEJM 2024; earned FDA Breakthrough Therapy designation' },
      { name: 'GLORY-1', arm: 'Mazdutide 6 mg', n: '610', duration: '48 wk', endpoint: 'Mean body-weight change (Chinese adults)', result: '−14.8% vs −0.5% (placebo)', note: 'Basis for China NMPA approval; ~20% reported at 9 mg' },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These are close siblings in the same drug class, distinguished by origin and trajectory rather than by mechanism. Survodutide is the engineered peptide with the strongest fatty-liver (MASH) evidence and Breakthrough designation; mazdutide is the oxyntomodulin-based one that reached the market first, in China, on its obesity data. Both pair glucagon with GLP-1, both are once-weekly, and there is no head-to-head trial — so the comparison is one of program focus and status, not a settled efficacy ranking. Neither is FDA-approved. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between survodutide and mazdutide?', a: 'Both are once-weekly glucagon/GLP-1 dual agonists that pair GLP-1’s appetite and glycemic effects with glucagon-driven energy expenditure and liver-fat reduction. Survodutide (Boehringer Ingelheim/Zealand) is a de-novo engineered peptide with a lead MASH program; mazdutide (Lilly/Innovent) is built on the natural hormone oxyntomodulin and is approved in China.' },
      { q: 'Is either approved?', a: 'Mazdutide is approved in China (NMPA, 2025) for weight management and type 2 diabetes — the first glucagon/GLP-1 dual approved anywhere. Survodutide is investigational (Phase 3). Neither is FDA-approved in the United States.' },
      { q: 'Which is better for fatty liver (MASH)?', a: 'Survodutide has the more advanced dedicated liver program — a Phase 2 MASH trial (NEJM 2024) showed 62% MASH improvement without worsening fibrosis at 4.8 mg versus 14% on placebo, earning FDA Breakthrough Therapy designation. Mazdutide’s lead data are in obesity and diabetes.' },
      { q: 'Have they been compared head-to-head?', a: 'No. There is no head-to-head trial between survodutide and mazdutide; their numbers come from separate studies in different populations, so they are not directly comparable. This page is a research and educational reference.' },
    ],
    relatedAreas: ['weight-loss'],
    about: [
      { name: 'Survodutide', alternateName: 'BI 456906' },
      { name: 'Mazdutide', alternateName: 'IBI362' },
    ],
  },
  {
    slug: 'ipamorelin-vs-ghrp-2',
    aSlug: 'ipamorelin',
    bSlug: 'ghrp-2',
    aName: 'Ipamorelin',
    bName: 'GHRP-2',
    aPill: 'Selective GHRP · clean',
    bPill: 'Potent GHRP · Japan-approved dx',
    metaTitle:
      'Ipamorelin vs GHRP-2 — Selectivity',
    metaDescription:
      'Research comparison of ipamorelin and GHRP-2 (pralmorelin) — both ghrelin-receptor GH secretagogues, but ipamorelin releases GH cleanly with minimal cortisol or prolactin, while GHRP-2 is more potent, mildly appetite-raising, and an approved diagnostic in Japan. Cited.',
    keywords: [
      'ipamorelin vs GHRP-2',
      'GHRP comparison',
      'selective growth hormone secretagogue',
      'pralmorelin',
      'ghrelin receptor peptide',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'a clean signal versus a stronger one',
    intro: [
      'Ipamorelin and GHRP-2 are both GHRPs on the same ghrelin receptor, and they are the two most common first choices in GH-secretagogue research. The split between them is the recurring GHRP trade-off in its mildest form: ipamorelin for a clean, selective pulse; GHRP-2 for more growth hormone per dose, at the cost of a little selectivity.',
    ],
    atAGlance: [
      { dim: 'Class', a: 'Pentapeptide GHRP', b: 'Hexapeptide GHRP (2nd-generation)' },
      { dim: 'Receptor', a: 'GHS-R1a (ghrelin receptor)', b: 'GHS-R1a (ghrelin receptor)' },
      { dim: 'GH potency', a: 'Moderate', b: 'Higher — more GH per dose' },
      { dim: 'Selectivity', a: 'High — minimal ACTH / cortisol / prolactin', b: 'Lower — can raise cortisol / prolactin at higher doses' },
      { dim: 'Appetite', a: 'Minimal', b: 'Mild (much less than GHRP-6)' },
      { dim: 'Regulatory status', a: 'None — research compound', b: 'Approved in Japan as a GH-deficiency diagnostic (pralmorelin)' },
      { dim: 'Characterizing work', a: 'Raun et al., 1998', b: 'Second-generation GHRP (from GHRP-6)' },
      massRow('ipamorelin', 'ghrp-2'),
      { dim: 'FDA approval', a: 'None', b: 'None (US)' },
    ],
    proseSections: [
      {
        title: 'Selectivity versus potency, in the mild middle',
        paragraphs: [
          'Ipamorelin’s whole identity is selectivity. It was characterized as the first GHRP to release growth hormone without meaningfully raising ACTH, cortisol, or prolactin (Raun et al., 1998) — a clean profile that also shows less receptor desensitization over repeated exposure. It is not the strongest secretagogue in the family; it is the tidiest, which is why it is the default when a pure GH signal is the goal.',
          'GHRP-2 (pralmorelin) trades a little of that cleanliness for output. As a second-generation GHRP tuned from GHRP-6, it releases more growth hormone per dose and provokes only mild appetite (far less than GHRP-6’s hallmark hunger), but at higher doses it can transiently raise cortisol and prolactin. It also carries something no other GHRP here has: an actual regulatory approval, used in Japan as a single-injection diagnostic of pituitary GH reserve. So against ipamorelin, GHRP-2 is the more potent, slightly less selective option with a real clinical pedigree — a gentler version of the same trade-off ipamorelin makes against the far more potent, far less selective hexarelin.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'If the research goal is a clean GH pulse with minimal off-target hormones, ipamorelin’s selectivity is the reason to pick it; if it is maximal GH release per dose, GHRP-2 is stronger and has the added distinction of an approved diagnostic use in Japan. Both act on the same receptor, both are commonly studied alongside a GHRH analog for complementary release, and neither is FDA-approved in the US. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between ipamorelin and GHRP-2?', a: 'Both are GHRPs that release growth hormone via the ghrelin receptor. Ipamorelin is prized for selectivity — it releases GH with minimal cortisol, prolactin, or appetite. GHRP-2 (pralmorelin) is more potent, raises appetite mildly, can nudge cortisol and prolactin at higher doses, and is an approved GH-deficiency diagnostic in Japan.' },
      { q: 'Which is “cleaner”?', a: 'Ipamorelin. It was characterized as the first GHRP to release GH without meaningfully raising ACTH, cortisol, or prolactin, and it shows less receptor desensitization. GHRP-2 is stronger but less selective.' },
      { q: 'Does GHRP-2 cause hunger like GHRP-6?', a: 'Much less. GHRP-2 was tuned from GHRP-6 for more GH and less appetite; it raises hunger only mildly, whereas GHRP-6’s sharp appetite spike is its hallmark. Ipamorelin’s effect on appetite is minimal.' },
      { q: 'Are either FDA-approved?', a: 'No. GHRP-2 is approved in Japan as a diagnostic (pralmorelin) but not by the FDA; ipamorelin is a research compound. This page is a research and educational reference.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'Ipamorelin' },
      { name: 'GHRP-2', alternateName: 'Pralmorelin' },
    ],
  },
  {
    slug: 'tesamorelin-vs-sermorelin',
    aSlug: 'tesamorelin',
    bSlug: 'sermorelin',
    aName: 'Tesamorelin',
    bName: 'Sermorelin',
    aPill: 'GHRH(1-44) · FDA approved',
    bPill: 'GHRH(1-29) · approved 1990, discontinued',
    metaTitle:
      'Tesamorelin vs Sermorelin — GHRH Analogs',
    metaDescription:
      'Research comparison of tesamorelin (Egrifta) and sermorelin (Geref) — the full-length GHRH(1-44) analog still on the market vs the GHRH(1-29) fragment approved in 1990 and later discontinued. Both prompt the body’s own GH. Cited.',
    keywords: [
      'tesamorelin vs sermorelin',
      'GHRH analog comparison',
      'sermorelin Geref',
      'tesamorelin Egrifta',
      'GHRH 1-44 vs 1-29',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'GH Peptides', href: '/gh-peptides' },
    headline: 'full-length and current versus the truncated original',
    intro: [
      'Tesamorelin and sermorelin are the two GHRH analogs that actually reached FDA approval — which already sets them apart from research GHRH compounds like CJC-1295. Both stimulate the pituitary to release the body’s own growth hormone. The differences are length, indication, and whether they are still on the market.',
    ],
    atAGlance: [
      { dim: 'Fragment', a: 'Full-length GHRH(1-44) analog', b: 'GHRH(1-29) — shortest fully active fragment' },
      { dim: 'Receptor', a: 'GHRH receptor (GHRHR)', b: 'GHRH receptor (GHRHR)' },
      { dim: 'Key modification', a: 'N-terminal trans-3-hexenoic acid (stabilized)', b: 'None — the unmodified fragment' },
      { dim: 'GH release', a: 'Endogenous, feedback-preserving', b: 'Endogenous, discrete physiologic pulse' },
      { dim: 'FDA approval', a: 'Approved 2010 (Egrifta) — current', b: 'Approved 1990 (Geref) — discontinued commercially' },
      { dim: 'Approved use', a: 'Excess visceral fat in HIV-associated lipodystrophy', b: 'GH-deficiency evaluation / pediatric GH deficiency (historical)' },
      { dim: 'Status today', a: 'Marketed drug', b: 'Referenced as a research compound' },
      massRow('tesamorelin', 'sermorelin'),
    ],
    proseSections: [
      {
        title: 'Same receptor, different fragment and fate',
        paragraphs: [
          'Sermorelin is the minimalist: the first 29 residues of GHRH, the shortest piece that keeps full GH-releasing activity. It binds the GHRH receptor and prompts a short, discrete pulse of the body’s own growth hormone, preserving the natural somatostatin feedback loop. It was FDA-approved in 1990 as Geref — used to evaluate pituitary GH reserve and treat pediatric GH deficiency — but was later discontinued commercially, so today it is referenced mainly as a research compound.',
          'Tesamorelin keeps the whole 44-residue GHRH sequence and stabilizes it with a trans-3-hexenoic acid group at the N-terminus, protecting it from rapid breakdown. That fuller, stabilized molecule is the only GHRH analog with a current FDA approval: Egrifta (2010), for reducing excess visceral abdominal fat in people with HIV-associated lipodystrophy, backed by completed Phase 3 trials. So the two bracket the GHRH-analog story — the original, truncated, now-discontinued fragment and the full-length, stabilized, still-marketed successor — with CJC-1295, the never-approved research modification of the same family, sitting between them in ambition but not in evidence.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'Both are GHRH-receptor agonists that raise endogenous GH while preserving feedback, and both cleared FDA approval — but only tesamorelin is still on the market, with a specific visceral-fat indication and Phase 3 evidence behind it. Sermorelin is the historical original, a short GHRH(1-29) fragment approved in 1990 and since discontinued, now a research reference. For a characterized GHRH analog in current use, tesamorelin is the benchmark; sermorelin is the lineage it grew out of. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between tesamorelin and sermorelin?', a: 'Both are GHRH-receptor agonists that stimulate the pituitary to release growth hormone. Sermorelin is the GHRH(1-29) fragment — the shortest fully active piece — approved in 1990 (Geref) and later discontinued. Tesamorelin is a stabilized full-length GHRH(1-44) analog, FDA-approved in 2010 (Egrifta) for HIV-associated visceral fat and still marketed.' },
      { q: 'Are both FDA-approved?', a: 'Both reached FDA approval, but only tesamorelin (Egrifta, 2010) is currently marketed. Sermorelin (Geref, 1990) was approved and later discontinued commercially. They are the two GHRH analogs to have been approved — unlike CJC-1295, which is a research compound.' },
      { q: 'Which is more physiologic?', a: 'Both raise the body’s own GH and preserve feedback rather than supplying GH directly. Sermorelin’s short half-life produces a discrete pulse; tesamorelin is also short-acting and dosed daily. Neither creates the sustained, pulsatility-blunting elevation of a long-acting DAC-modified analog.' },
      { q: 'What is each approved for?', a: 'Tesamorelin is approved to reduce excess visceral abdominal fat in HIV-associated lipodystrophy. Sermorelin was approved for GH-deficiency evaluation and pediatric GH deficiency before being discontinued. This page is a research and educational reference, not medical advice.' },
    ],
    relatedAreas: ['growth-hormone-axis'],
    about: [
      { name: 'Tesamorelin', alternateName: 'Egrifta' },
      { name: 'Sermorelin', alternateName: 'Geref' },
    ],
  },
  {
    slug: 'argireline-vs-matrixyl',
    aSlug: 'argireline',
    bSlug: 'matrixyl',
    aName: 'Argireline',
    bName: 'Matrixyl',
    aPill: 'SNAP-25 mimic · expression lines',
    bPill: 'Matrikine · collagen synthesis',
    metaTitle:
      'Argireline vs Matrixyl — Relax vs Build',
    metaDescription:
      'Research comparison of Argireline (acetyl hexapeptide-8) and Matrixyl (palmitoyl pentapeptide-4) — the two best-known cosmetic peptides, working on opposite problems: Argireline dampens muscle-contraction (expression lines), Matrixyl signals fibroblasts to make collagen. Cited.',
    keywords: [
      'argireline vs matrixyl',
      'cosmetic peptide comparison',
      'topical botox peptide',
      'matrixyl collagen',
      'anti-wrinkle peptide',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Cosmetic Peptides', href: '/catalog/category/cosmetic' },
    headline: 'relax the muscle versus build the collagen',
    intro: [
      'Argireline and Matrixyl are the two most recognizable peptides in skincare, and they are often grouped as interchangeable “anti-wrinkle” ingredients — but they address different causes of a wrinkle. Argireline works on the muscle side (dynamic expression lines); Matrixyl works on the structural side (collagen). Understanding which is which is the whole comparison.',
    ],
    atAGlance: [
      { dim: 'INCI / identity', a: 'Acetyl Hexapeptide-8 (Ac-EEMQRR-NH2)', b: 'Palmitoyl Pentapeptide-4 (Pal-KTTKS)' },
      { dim: 'Mechanism', a: 'Mimics SNAP-25; interferes with SNARE-driven muscle-contraction signaling', b: 'Matrikine — mimics a procollagen-I fragment to stimulate collagen synthesis' },
      { dim: 'Targets', a: 'Dynamic expression lines (muscle movement)', b: 'Structural aging (collagen loss)' },
      { dim: 'Analogy', a: '“Topical Botox”', b: '“Topical collagen signal”' },
      { dim: 'Evidence', a: 'Modest, surface-level; marketing outruns data', b: '12-week split-face RCT (Robinson et al., 2005)' },
      { dim: 'Contains copper?', a: 'No', b: 'No (contrast with GHK-Cu / AHK-Cu)' },
      { dim: 'Use', a: 'Topical cosmetic ingredient', b: 'Topical cosmetic ingredient' },
      massRow('argireline', 'matrixyl'),
    ],
    proseSections: [
      {
        title: 'Two different causes of a wrinkle',
        paragraphs: [
          'Argireline (acetyl hexapeptide-8) launched the “neurocosmetic” idea — borrowing the logic of botulinum toxin without the toxin. Its acetylated six-residue sequence mimics the N-terminus of SNAP-25, one of the SNARE proteins a nerve terminal uses to release the signal that tells a facial muscle to contract. By competing in that machinery, it is proposed to blunt the contraction, so repeated expressions crease the skin less. Applied topically, its measured effects are modest and surface-level next to injected Botox — the mechanism is genuine, but the marketing tends to outrun the evidence.',
          'Matrixyl (palmitoyl pentapeptide-4) works on the other cause of aging skin: lost structure. Its KTTKS core is a fragment the body cleaves from type-I procollagen during collagen assembly, and it functions as a “matrikine” — a feedback signal telling fibroblasts to keep making matrix. A palmitic-acid chain helps it penetrate the skin barrier. It is one of the better-evidenced cosmetic peptides, with a 12-week split-face randomized trial (Robinson et al., 2005) reporting improvements in wrinkle depth and roughness. So the two are complementary, not competing: Argireline aims to relax the muscle that folds the skin; Matrixyl aims to rebuild the collagen that fills it. Neither, notably, is a copper peptide like GHK-Cu.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These target different mechanisms of skin aging and are best understood as complementary. Argireline addresses dynamic expression lines by dampening the muscle-contraction signal (the “topical Botox” concept), with modest, surface-level effects. Matrixyl addresses structural aging by signaling fibroblasts to synthesize collagen, and it is among the better-evidenced cosmetic peptides. Both are topical cosmetic ingredients, not FDA-approved drugs, and both are copper-free — a contrast with GHK-Cu and AHK-Cu. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between Argireline and Matrixyl?', a: 'Argireline (acetyl hexapeptide-8) mimics SNAP-25 to reduce the muscle contractions behind expression lines — a “topical Botox” concept. Matrixyl (palmitoyl pentapeptide-4) is a matrikine that signals fibroblasts to make collagen. Argireline works on the muscle side of a wrinkle; Matrixyl works on the structural, collagen side.' },
      { q: 'Can they be used together?', a: 'Yes — because they act on different mechanisms (muscle-contraction signaling vs collagen synthesis), they are commonly combined in cosmetic formulations rather than treated as alternatives.' },
      { q: 'Which has better evidence?', a: 'Matrixyl has the stronger cosmetic-trial record, including a 12-week split-face randomized controlled trial (Robinson et al., 2005). Argireline’s mechanism is real but its topical effects are modest and less well substantiated than the marketing suggests.' },
      { q: 'Are they copper peptides?', a: 'No. Unlike GHK-Cu and AHK-Cu, neither Argireline nor Matrixyl contains copper — they work by signaling, not metal delivery. Both are cosmetic ingredients, not FDA-approved drugs. This page is a research and educational reference.' },
    ],
    relatedAreas: ['skin-hair'],
    about: [
      { name: 'Argireline', alternateName: 'Acetyl Hexapeptide-8' },
      { name: 'Matrixyl', alternateName: 'Palmitoyl Pentapeptide-4' },
    ],
  },
  {
    slug: 'nad-vs-5-amino-1mq',
    aSlug: 'nad-plus',
    bSlug: '5-amino-1mq',
    aName: 'NAD+',
    bName: '5-Amino-1MQ',
    aPill: 'Redox cofactor · direct supply',
    bPill: 'NNMT inhibitor · small molecule',
    metaTitle:
      'NAD+ vs 5-Amino-1MQ — Cofactor vs Inhibitor',
    metaDescription:
      'Research comparison of NAD+ and 5-Amino-1MQ — two longevity-metabolic small molecules (neither is a peptide). One supplies the NAD+ cofactor directly; the other inhibits NNMT, the enzyme that depletes NAD+ precursors and methyl donors. Cited.',
    keywords: [
      'NAD+ vs 5-amino-1MQ',
      'NNMT inhibitor',
      'NAD longevity',
      'NAD precursor vs NNMT',
      'metabolic aging compound',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Longevity Peptides', href: '/longevity-peptides' },
    headline: 'supply the cofactor versus stop the enzyme that wastes it',
    intro: [
      'NAD+ and 5-Amino-1MQ both show up under the longevity-and-metabolism banner, and neither is actually a peptide — both are small molecules catalogued here for their metabolic relevance. They approach the same theme, cellular NAD+, from opposite directions: one is the cofactor itself, the other blocks an enzyme that drains its precursors.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'A coenzyme (dinucleotide) — not a peptide', b: 'A small-molecule enzyme inhibitor — not a peptide' },
      { dim: 'Strategy', a: 'Supply the NAD+ cofactor directly', b: 'Inhibit NNMT to preserve NAD+ / methyl-donor pools' },
      { dim: 'Direct target', a: 'Serves as substrate/cofactor for sirtuins, PARPs, redox enzymes', b: 'Nicotinamide N-methyltransferase (NNMT)' },
      { dim: 'Research focus', a: 'Mitochondrial energy, sirtuin signaling, DNA repair, aging', b: 'Adipose-tissue metabolism, sarcopenia (muscle aging)' },
      { dim: 'Rationale', a: 'NAD+ declines with age — restore it', b: 'NNMT wastes nicotinamide and SAM — block it upstream' },
      { dim: 'Evidence stage', a: 'Research reagent / investigational therapeutic', b: 'Preclinical' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
    ],
    proseSections: [
      {
        title: 'Direct supply versus upstream preservation',
        paragraphs: [
          'NAD+ (nicotinamide adenine dinucleotide) is the workhorse cofactor at the center of the aging conversation. Every cell uses it to carry electrons through energy metabolism and to power two enzyme families that matter for longevity — sirtuins, which depend on it to regulate stress resistance and gene expression, and PARPs, which consume it during DNA repair. Cellular NAD+ falls with age, and the direct strategy is simply to restore it, either as NAD+ itself or through its precursors.',
          '5-Amino-1MQ comes at the same pool from upstream. It selectively inhibits nicotinamide N-methyltransferase (NNMT), an enzyme that methylates nicotinamide — using up both nicotinamide (a NAD+ salvage precursor) and SAM (the cell’s main methyl donor). By blocking NNMT, 5-Amino-1MQ is studied in preclinical work to preserve those NAD+ and methyl-donor pools, with the metabolic readouts appearing in adipose tissue and aging muscle. So the contrast is clean: NAD+ is direct replacement of the cofactor; 5-Amino-1MQ is an attempt to stop the leak that depletes it. Both are small molecules — not peptides — grouped in this catalog for their metabolic-longevity relevance, and neither is FDA-approved.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'Two approaches to the same target, cellular NAD+, at different points in the pathway. NAD+ supplies the cofactor directly and sits at the heart of mitochondrial, sirtuin, and DNA-repair biology; 5-Amino-1MQ works upstream, inhibiting the NNMT enzyme that consumes NAD+ precursors and methyl donors, with a preclinical focus on fat and muscle. Neither is a peptide, and neither is FDA-approved — NAD+ is used as a research reagent and studied therapeutically, while 5-Amino-1MQ remains preclinical. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between NAD+ and 5-Amino-1MQ?', a: 'NAD+ is the coenzyme itself, supplied directly to support energy metabolism, sirtuins, and DNA repair. 5-Amino-1MQ is a small-molecule inhibitor of the enzyme NNMT, studied to preserve NAD+ and methyl-donor (SAM) pools upstream rather than supplying NAD+ directly. Neither is a peptide.' },
      { q: 'How are they related?', a: 'Both center on cellular NAD+. NAD+ replaces the cofactor directly; 5-Amino-1MQ blocks NNMT, an enzyme that consumes nicotinamide (a NAD+ precursor) and SAM, so inhibiting it is studied as a way to preserve those pools.' },
      { q: 'Are these peptides?', a: 'No. NAD+ is a dinucleotide coenzyme and 5-Amino-1MQ is a small-molecule enzyme inhibitor. Both are catalogued alongside peptides for their metabolic and longevity relevance, but neither is a peptide.' },
      { q: 'Are they approved?', a: 'No. NAD+ is used as a research reagent and studied as an investigational therapeutic; 5-Amino-1MQ is a preclinical research compound. Neither is FDA-approved. This page is a research and educational reference.' },
    ],
    relatedAreas: ['longevity-aging'],
    about: [
      { name: 'NAD+', alternateName: 'Nicotinamide Adenine Dinucleotide' },
      { name: '5-Amino-1MQ' },
    ],
  },
  {
    slug: 'snap-8-vs-argireline',
    aSlug: 'snap-8',
    bSlug: 'argireline',
    aName: 'SNAP-8',
    bName: 'Argireline',
    aPill: 'SNAP-25 mimic · octapeptide',
    bPill: 'SNAP-25 mimic · hexapeptide',
    metaTitle:
      'SNAP-8 vs Argireline — Is Longer Stronger?',
    metaDescription:
      'Research comparison of SNAP-8 (acetyl octapeptide-3) and Argireline (acetyl hexapeptide-8) — the same “topical Botox” SNARE mechanism in an eight- vs six-residue peptide. SNAP-8 is marketed as more potent, but the comparative evidence is thin. Cited.',
    keywords: [
      'SNAP-8 vs argireline',
      'acetyl octapeptide-3 vs acetyl hexapeptide-8',
      'topical botox peptide comparison',
      'anti-wrinkle peptide',
      'neurocosmetic peptide',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Cosmetic Peptides', href: '/catalog/category/cosmetic' },
    headline: 'the same mechanism, two residues longer',
    intro: [
      'SNAP-8 and Argireline are the same idea at two lengths: both are acetylated peptides that mimic SNAP-25 to soften expression lines — the “topical Botox” concept — and SNAP-8 is simply the longer sibling, marketed as the more potent version. Whether those two extra residues actually deliver more is the whole question, and the honest answer is that the comparative evidence is thin.',
    ],
    atAGlance: [
      { dim: 'INCI', a: 'Acetyl Octapeptide-3', b: 'Acetyl Hexapeptide-8' },
      { dim: 'Length', a: '8 residues (Ac-EEMQRRAD-NH2)', b: '6 residues (Ac-EEMQRR-NH2)' },
      { dim: 'Mechanism', a: 'SNAP-25 mimic; SNARE-complex interference', b: 'SNAP-25 mimic; SNARE-complex interference' },
      { dim: 'Positioning', a: 'Marketed as the more potent successor', b: 'The original neurocosmetic' },
      { dim: 'Target', a: 'Dynamic expression lines', b: 'Dynamic expression lines' },
      { dim: 'Comparative evidence', a: 'Limited — potency edge not well substantiated', b: 'Modest, surface-level effects' },
      { dim: 'Use', a: 'Topical cosmetic ingredient', b: 'Topical cosmetic ingredient' },
      massRow('snap-8', 'argireline'),
    ],
    proseSections: [
      {
        title: 'Longer, but not clearly stronger',
        paragraphs: [
          'Argireline (acetyl hexapeptide-8) is the peptide that created the “neurocosmetic” category — a six-residue acetylated fragment that mimics the N-terminus of SNAP-25, one of the SNARE proteins a nerve terminal uses to release the signal that contracts a facial muscle. Interfering with that machinery is proposed to blunt the contraction, so expressions crease the skin less. Applied topically, its effects are real in mechanism but modest and surface-level.',
          'SNAP-8 (acetyl octapeptide-3) extends the identical sequence to eight residues, and its developers positioned that as improving the peptide’s ability to compete in the SNARE complex — hence the “more potent than Argireline” marketing. The mechanism is genuinely the same; what is missing is convincing head-to-head evidence that the longer chain meaningfully outperforms the shorter one on skin. So the two are best understood as siblings on the same shelf: SNAP-8 the longer, higher-priced, more-hyped version; Argireline the original, better-known one. Both are cosmetic ingredients, and both sit apart from Matrixyl (which builds collagen) and the copper peptides (which deliver copper).',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These are near-identical tools: the same SNAP-25 / SNARE mechanism aimed at the same dynamic expression lines, differing by two residues. SNAP-8 is marketed as the more potent successor, but the comparative evidence for a real advantage over Argireline is limited, and both produce only modest, surface-level effects next to injected botulinum toxin. Neither is an FDA-approved drug; both are topical cosmetic ingredients. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between SNAP-8 and Argireline?', a: 'They share the same mechanism — both are acetylated peptides that mimic SNAP-25 to reduce the muscle contractions behind expression lines. SNAP-8 (acetyl octapeptide-3) is the eight-residue version; Argireline (acetyl hexapeptide-8) is the six-residue original. SNAP-8 is marketed as more potent.' },
      { q: 'Is SNAP-8 actually more effective than Argireline?', a: 'It is positioned that way — the longer sequence is claimed to compete more effectively in the SNARE complex — but convincing head-to-head evidence is limited. Both produce modest, surface-level effects, and the potency edge is more a marketing claim than a well-substantiated one.' },
      { q: 'Are they like injected Botox?', a: 'They borrow the same SNAP-25 / SNARE logic, but they are applied topically and their effects are far milder than injected botulinum toxin. Both are cosmetic ingredients, not injectables.' },
      { q: 'Are they FDA-approved?', a: 'No. Both SNAP-8 and Argireline are cosmetic ingredients, not FDA-approved drugs. This page is a research and educational reference.' },
    ],
    relatedAreas: ['skin-hair'],
    about: [
      { name: 'SNAP-8', alternateName: 'Acetyl Octapeptide-3' },
      { name: 'Argireline', alternateName: 'Acetyl Hexapeptide-8' },
    ],
  },
  {
    slug: 'tb-500-vs-ghk-cu',
    aSlug: 'tb-500',
    bSlug: 'ghk-cu',
    aName: 'TB-500',
    bName: 'GHK-Cu',
    aPill: 'Thymosin β4 fragment · cell study',
    bPill: 'Copper tripeptide · ECM',
    metaTitle:
      'TB-500 vs GHK-Cu — Repair vs ECM Remodeling',
    metaDescription:
      'Research comparison of TB-500 (a thymosin β4 fragment) and GHK-Cu (a copper tripeptide) — two “repair” peptides with different mechanisms: actin-driven cell migration vs copper delivery and extracellular-matrix remodeling. Cited.',
    keywords: [
      'TB-500 vs GHK-Cu',
      'repair peptide comparison',
      'thymosin beta-4 vs copper peptide',
      'GHK-Cu skin',
      'TB-500 tissue repair',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Healing & Repair', href: '/catalog/category/healing-repair' },
    headline: 'gap closure and collagen IV in laboratory studies',
    intro: [
      'The TB-500 study measured how cells closed a gap in culture. The GHK-Cu study measured a collagen signal in cells and skin samples. Both studies require a close look at which substances the researchers tested.',
    ],
    atAGlance: [
      { dim: 'Structure', a: 'Acetylated thymosin β4 fragment (Ac-LKKTETQ)', b: 'Copper-bound tripeptide (Gly-His-Lys)' },
      { dim: 'Study material', a: 'TB-500 and its breakdown products', b: 'GHK-Cu with hyaluronic acid' },
      { dim: 'Featured model', a: 'Cultured fibroblasts', b: 'Cultured fibroblasts and isolated skin' },
      { dim: 'Measured outcome', a: 'Gap closure in a cell layer', b: 'Collagen IV signal' },
      { dim: 'Study limit', a: 'Cannot establish healing in patients', b: 'Cannot isolate the effect of GHK-Cu' },
      { dim: 'Status', a: 'Research compound — WADA-prohibited; not FDA-approved', b: 'Cosmetic ingredient (Copper Tripeptide-1) / research' },
      massRow('tb-500', 'ghk-cu'),
    ],
    columnSections: [
      {
        title: 'Which substance produced the finding?',
        columns: [
          {
            heading: 'TB-500 — fragment and breakdown products',
            accent: 'a',
            points: tb500Findings,
          },
          {
            heading: 'GHK-Cu — matrix remodeling',
            accent: 'b',
            points: [
              'GHK-Cu is a tripeptide bound to copper(II)',
              'The featured study tested GHK-Cu with hyaluronic acid',
              'Researchers measured collagen IV in cultured cells and isolated skin',
              'The experiment did not measure visible skin changes in people',
            ],
          },
        ],
      },
    ],
    proseSections: [
      {
        title: 'Different mechanisms, different evidence',
        paragraphs: [
          'The TB-500 study distinguished the acetylated fragment from the smaller molecules formed when it breaks down (PMID 38382158). TB-500 itself did not significantly improve gap closure compared with the control. Evidence about the full protein cannot resolve what the fragment does.',
          'The GHK-Cu researchers tested combinations with hyaluronic acid (PMID 37062921). A stronger collagen IV signal in the laboratory cannot establish the effect of GHK-Cu alone or predict how a wound heals in a person.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'These studies cannot rank the two compounds for wound healing. Neither is an FDA-approved drug. TB-500 is prohibited in sport, and GHK-Cu is used as a cosmetic ingredient. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between TB-500 and GHK-Cu?', a: 'TB-500 is an acetylated fragment of thymosin β4. GHK-Cu is a copper-bound tripeptide. Their featured studies measured different outcomes in different laboratory models.' },
      { q: 'Are they used together?', a: 'The featured studies did not test TB-500 together with GHK-Cu. They provide no evidence of a combined benefit. This page is a research reference, not a protocol.' },
      { q: 'Which has stronger evidence?', a: 'That depends on the question. The TB-500 paper distinguished a breakdown product from the original fragment. The GHK-Cu paper studied a combination with hyaluronic acid. Neither study measured patient recovery.' },
      { q: 'Is either FDA-approved?', a: 'No. TB-500 is a research compound and is prohibited in sport; GHK-Cu is used as a cosmetic ingredient (Copper Tripeptide-1), not an approved drug. This page is a research and educational reference.' },
    ],
    relatedAreas: ['wound-healing', 'skin-hair'],
    about: [
      { name: 'TB-500', alternateName: 'Thymosin beta-4 fragment' },
      { name: 'GHK-Cu', alternateName: 'Copper Tripeptide-1' },
    ],
  },
  {
    slug: 'hcg-vs-gonadorelin',
    aSlug: 'hcg',
    bSlug: 'gonadorelin',
    aName: 'HCG',
    bName: 'Gonadorelin',
    aPill: 'LH-mimic glycoprotein · FDA approved',
    bPill: 'GnRH decapeptide · upstream',
    metaTitle:
      'HCG vs Gonadorelin — LH-Mimic vs GnRH',
    metaDescription:
      'Research comparison of hCG and gonadorelin (GnRH) — two ways to drive the reproductive axis: hCG mimics luteinizing hormone directly at the gonad, while gonadorelin acts upstream on the pituitary. Where each sits on the HPG axis, and why delivery pattern matters. Cited.',
    keywords: [
      'hCG vs gonadorelin',
      'gonadorelin vs hCG TRT',
      'GnRH vs LH',
      'HPG axis peptide',
      'testicular function fertility',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Sexual & Reproductive', href: '/research-areas/sexual-reproductive' },
    headline: 'drive the gonad directly, or signal the pituitary',
    intro: [
      'hCG and gonadorelin both switch on the reproductive axis, but they plug in at different points. hCG mimics luteinizing hormone directly at the gonad; gonadorelin is GnRH, acting one level up on the pituitary to release the body’s own LH and FSH. That difference in where they act — downstream versus upstream — is the whole comparison, and it explains why they behave so differently.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'Heterodimeric glycoprotein (LH/CG-receptor agonist)', b: 'Native GnRH decapeptide' },
      { dim: 'Axis position', a: 'Downstream — acts at the gonad', b: 'Upstream — acts on the pituitary' },
      { dim: 'Direct action', a: 'Mimics the LH signal (Leydig-cell testosterone; ovulation)', b: 'Triggers pituitary LH + FSH release' },
      { dim: 'Requires a working pituitary?', a: 'No — bypasses it', b: 'Yes — it acts through it' },
      { dim: 'Delivery sensitivity', a: 'Long half-life (glycosylation) — steady LH-like signal', b: 'Pulsatile stimulates; continuous desensitizes and suppresses' },
      { dim: 'Half-life', a: 'Long (~day-scale)', b: 'Minutes (native peptide)' },
      { dim: 'FDA status', a: 'Approved (Ovidrel / Pregnyl / Novarel)', b: 'Historically approved (Lutrepulse, Factrel) — discontinued in US' },
      { dim: 'Molecular identity', a: 'Glycoprotein, ~36–40 kDa (no single formula)', b: 'Decapeptide, ' + catalogMass('gonadorelin') },
    ],
    proseSections: [
      {
        title: 'Downstream versus upstream on the HPG axis',
        paragraphs: [
          'hCG is a downstream tool. It is a glycoprotein that binds the same LH/CG receptor as luteinizing hormone, so it reproduces the LH signal directly at the gonad — triggering ovulation and luteal progesterone in women, and Leydig-cell testosterone in men. Crucially, it does this without needing the pituitary at all: it acts below it, and its glycosylation gives it a long half-life, so a single dose behaves like a sustained LH surge. It is FDA-approved (Ovidrel, Pregnyl, Novarel) and is used in assisted reproduction and male hypogonadism — including to keep the testes signaled during testosterone therapy.',
          'Gonadorelin works one level higher. It is synthetic GnRH, the hypothalamic decapeptide that tells the pituitary to release LH and FSH — so it depends on a functioning pituitary and drives the body’s own gonadotropins rather than replacing them. Its defining feature is rhythm: given in pulses it stimulates the axis, but given continuously it desensitizes the receptor and suppresses the very hormones it would otherwise release. That paradox, plus a half-life of minutes, is why delivery pattern matters so much, and why its historical approvals used a pulsatile pump (Lutrepulse). So the two are complementary levels of the same axis: gonadorelin asks the pituitary to make LH/FSH; hCG skips the pituitary and mimics LH at the gonad directly.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'The choice is really about where you want to act on the reproductive axis. hCG works downstream, mimicking LH at the gonad directly — a long-acting, FDA-approved signal that does not need the pituitary. Gonadorelin works upstream as GnRH, driving the pituitary to make its own LH and FSH, but only when delivered in pulses; continuous exposure shuts the axis down. hCG is the established, currently marketed option; gonadorelin’s US approvals were discontinued. Both are research-and-education topics here, not dosing guidance — the mechanisms differ enough that they are not simple substitutes. This page is a research and educational reference, not medical advice.',
      ],
    },
    faqs: [
      { q: 'What is the difference between hCG and gonadorelin?', a: 'hCG mimics luteinizing hormone (LH) directly at the gonad, stimulating testosterone (in men) or ovulation (in women) without needing the pituitary. Gonadorelin is GnRH — it acts upstream on the pituitary to release the body’s own LH and FSH, and it only works when given in pulses. hCG is downstream and long-acting; gonadorelin is upstream and rhythm-dependent.' },
      { q: 'Why does gonadorelin need pulsatile dosing?', a: 'The GnRH receptor responds to rhythm. Pulses stimulate LH and FSH; continuous exposure desensitizes the receptor and suppresses them. hCG has no such requirement — its long half-life and direct action at the gonad give a steady LH-like signal.' },
      { q: 'How do they relate on the reproductive axis?', a: 'They sit at different levels: kisspeptin triggers GnRH release, gonadorelin (GnRH) drives the pituitary to make LH and FSH, and hCG acts furthest down by mimicking LH directly at the gonad. Gonadorelin is upstream of hCG.' },
      { q: 'Is either FDA-approved?', a: 'hCG is FDA-approved (Ovidrel, Pregnyl, Novarel) for ovulation induction and other uses. Gonadorelin was historically approved in the US (Lutrepulse for infertility; Factrel as a diagnostic) but both were discontinued. This page is a research and educational reference, not medical advice.' },
    ],
    relatedAreas: ['sexual-reproductive'],
    about: [
      { name: 'HCG', alternateName: 'Human chorionic gonadotropin' },
      { name: 'Gonadorelin', alternateName: 'GnRH' },
    ],
  },
  {
    slug: 'glutathione-vs-nad',
    aSlug: 'glutathione',
    bSlug: 'nad-plus',
    aName: 'Glutathione',
    bName: 'NAD+',
    aPill: 'Tripeptide antioxidant',
    bPill: 'Redox cofactor (not a peptide)',
    metaTitle:
      'Glutathione vs NAD+ — Buffer vs Cofactor',
    metaDescription:
      'Research comparison of glutathione and NAD+ — two “longevity” injectables that are both about redox but do different jobs: glutathione is a tripeptide antioxidant that neutralizes damage, while NAD+ is a coenzyme that powers energy metabolism and repair signaling. Cited.',
    keywords: [
      'glutathione vs NAD+',
      'antioxidant vs NAD',
      'longevity injectable comparison',
      'glutathione IV',
      'NAD+ therapy',
    ],
    updated: '2026-09-01',
    breadcrumb: { label: 'Longevity Peptides', href: '/longevity-peptides' },
    headline: 'neutralize the damage versus power the machinery',
    intro: [
      'Glutathione and NAD+ are both sold as “longevity” IVs and both live in the world of cellular redox, which is why they get lumped together. But they do genuinely different jobs — one mops up oxidative damage, the other fuels the reactions that produce energy and drive repair — and only one of them is actually a peptide.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'A tripeptide (γ-Glu-Cys-Gly) — a true peptide', b: 'A coenzyme (dinucleotide) — not a peptide' },
      { dim: 'Primary role', a: 'Master antioxidant / redox buffer', b: 'Metabolic redox cofactor + signaling substrate' },
      { dim: 'What it does', a: 'Neutralizes reactive oxygen species; detox conjugation', b: 'Carries electrons; powers sirtuins and PARP-mediated DNA repair' },
      { dim: 'Key chemistry', a: 'Cysteine thiol donates electrons; cycles GSH ⇄ GSSG', b: 'Cycles NAD+ ⇄ NADH in energy metabolism' },
      { dim: 'Grey-market use', a: 'Antioxidant, detox, and skin-lightening (weak evidence)', b: 'Energy, longevity, “anti-aging” IVs' },
      { dim: 'Research focus', a: 'Oxidative stress, detoxification, skin', b: 'Mitochondrial energy, sirtuin longevity signaling, aging' },
      { dim: 'Status', a: 'Supplement / reagent — not FDA-approved for these uses', b: 'Research reagent / investigational — not FDA-approved' },
      massRow('glutathione', 'nad-plus'),
    ],
    proseSections: [
      {
        title: 'Defense versus fuel',
        paragraphs: [
          'Glutathione (GSH) is the cell’s principal antioxidant — and, unlike NAD+, it is a genuine peptide: a tripeptide of glutamate, cysteine, and glycine, joined through an unusual γ-glutamyl bond that resists ordinary peptidases. Its working end is the cysteine thiol, which donates electrons to neutralize reactive oxygen species and serves as a substrate for the enzymes that conjugate and clear toxins, cycling between reduced (GSH) and oxidized (GSSG) forms. On the grey market it is sold as an injectable and IV for antioxidant support and detox, and especially for skin lightening — a use marketed heavily on thin, inconsistent clinical evidence.',
          'NAD+ is not a peptide at all but a coenzyme, and its job is not to neutralize damage but to run the machinery. Every cell uses it to carry electrons through energy metabolism, and two enzyme families central to aging depend on it: sirtuins, for stress-resistance and longevity signaling, and PARPs, for DNA repair. Cellular NAD+ declines with age, which is why restoring it (directly or via precursors) is a longevity theme and why NAD+ IVs are marketed for energy and “anti-aging.” So the two are complementary rather than competing: glutathione defends the cell against oxidative damage; NAD+ powers the reactions that generate energy and maintain the genome. Both decline with age, both are sold as injectables, and neither is FDA-approved for these uses.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'Same broad theme, different roles. Glutathione is a tripeptide antioxidant — it neutralizes reactive oxygen species and supports detoxification, and its most-marketed use (skin lightening) rests on weak evidence. NAD+ is a metabolic coenzyme — not a peptide — that fuels energy production and the sirtuin/PARP machinery tied to aging. They are complementary parts of cellular redox, not substitutes, and neither is FDA-approved for the antioxidant, longevity, or cosmetic uses they are sold for. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between glutathione and NAD+?', a: 'Glutathione is a tripeptide antioxidant that neutralizes reactive oxygen species and supports detoxification. NAD+ is a coenzyme (not a peptide) that carries electrons in energy metabolism and powers sirtuins and DNA-repair enzymes. One defends against oxidative damage; the other fuels metabolic and repair machinery.' },
      { q: 'Is one a peptide and the other not?', a: 'Yes. Glutathione is a genuine tripeptide (γ-Glu-Cys-Gly). NAD+ is a dinucleotide coenzyme, not a peptide — it is catalogued alongside peptides for its metabolic and longevity relevance.' },
      { q: 'Do glutathione IVs lighten skin?', a: 'Glutathione is marketed heavily for skin lightening, but the clinical evidence is weak and inconsistent and its safety for that use is unclear. This page is a research and educational reference, not medical advice.' },
      { q: 'Are they FDA-approved?', a: 'No. Glutathione is sold as a supplement/reagent and NAD+ as a research reagent and investigational therapeutic; neither is FDA-approved for the antioxidant, detox, longevity, or cosmetic uses they are marketed for. This page is a research and educational reference.' },
    ],
    relatedAreas: ['longevity-aging'],
    about: [
      { name: 'Glutathione', alternateName: 'GSH' },
      { name: 'NAD+', alternateName: 'Nicotinamide Adenine Dinucleotide' },
    ],
  },
  {
    slug: 'klow-vs-glow',
    aSlug: 'klow',
    bSlug: 'glow',
    aName: 'KLOW',
    bName: 'GLOW',
    aPill: 'Four-peptide blend · + KPV',
    bPill: 'Three-peptide blend · skin & repair',
    metaTitle: 'KLOW vs GLOW — Which Repair Blend Differs How',
    metaDescription:
      'Research comparison of the KLOW and GLOW peptide blends. Both combine GHK-Cu, BPC-157, and TB-500; KLOW adds the anti-inflammatory tripeptide KPV. Composition is vendor-defined and neither blend is studied as a mixture. Cited.',
    keywords: [
      'KLOW vs GLOW',
      'KLOW GLOW difference',
      'peptide blend comparison',
      'GHK-Cu BPC-157 TB-500 blend',
      'KPV blend',
    ],
    updated: '2026-11-19',
    breadcrumb: { label: 'Healing & Repair', href: '/catalog/category/healing-repair' },
    headline: 'the same three-peptide base, with or without KPV',
    intro: [
      'KLOW and GLOW are marketed repair-and-skin blends that share a common base — GHK-Cu, BPC-157, and TB-500. The practical difference is one component: KLOW adds KPV, the anti-inflammatory C-terminal tripeptide of α-MSH, making it a four-peptide stack versus GLOW’s three.',
      'Both are physical mixtures, not single molecules, and neither has been studied as a blend. Their composition and ratios are vendor-defined and not standardized, so this comparison is about what the stacks are designed to cover, not about proven combined effects. Every component is a research compound profiled on its own page.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'A four-peptide physical blend', b: 'A three-peptide physical blend' },
      { dim: 'Shared base', a: 'GHK-Cu + BPC-157 + TB-500', b: 'GHK-Cu + BPC-157 + TB-500' },
      { dim: 'Added component', a: 'KPV (anti-inflammatory tripeptide)', b: 'None — base three only' },
      { dim: 'Design intent', a: 'Angiogenesis, migration, skin/matrix, and inflammation', b: 'Angiogenesis, migration, and skin/matrix' },
      { dim: 'Composition', a: 'Vendor-defined, not standardized', b: 'Vendor-defined, not standardized' },
      { dim: 'Studied as a blend', a: 'No — per-component evidence only', b: 'No — per-component evidence only' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
    ],
    proseSections: [
      {
        title: 'One component apart',
        paragraphs: [
          'GLOW pairs the copper tripeptide GHK-Cu — studied for collagen synthesis and extracellular-matrix remodeling — with the two most-referenced repair peptides, BPC-157 (angiogenesis and growth-factor signaling) and TB-500 (actin-driven cell migration). The idea is to cover skin and soft-tissue repair in a single vial.',
          'KLOW is generally the same three peptides plus KPV. KPV is the C-terminal fragment of α-MSH that retains anti-inflammatory activity — associated with NF-κB-pathway inhibition — without the pigmentary effect. Adding it is meant to bring an inflammation-dampening element alongside the repair and skin peptides. Whether that fourth component changes real-world results is untested: like GLOW, KLOW has no controlled study as a mixture, and the more peptides share one solution, the more its stability and net effect depart from anything characterized.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'GLOW and KLOW share the same GHK-Cu / BPC-157 / TB-500 base; KLOW adds KPV to bring an anti-inflammatory component into the stack. That single difference is the whole comparison. Neither is a single molecule, neither is studied as a blend, and both have vendor-defined, non-standardized compositions — so the honest read is that KLOW is GLOW plus KPV, with all the same uncertainties and one more component’s worth of them. For the underlying science, see each component’s monograph. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between KLOW and GLOW?', a: 'Both blends share GHK-Cu, BPC-157, and TB-500. KLOW adds a fourth component, KPV, an anti-inflammatory tripeptide. GLOW is the three-peptide version; KLOW is the four-peptide version.' },
      { q: 'Are these studied as blends?', a: 'No. The individual components are studied, mostly in preclinical work, but neither KLOW nor GLOW has been tested as a mixture in controlled research.' },
      { q: 'Is the composition standardized?', a: 'No — the exact components and ratios are defined by the vendor and are not standardized across suppliers, so treat any stated formula as vendor-specific.' },
      { q: 'Are they approved?', a: 'No. None of the components is FDA-approved, and neither blend is either. This page is a research and educational reference.' },
    ],
    relatedAreas: ['wound-healing', 'skin-hair'],
    about: [{ name: 'KLOW' }, { name: 'GLOW' }],
  },
  {
    slug: 'slu-pp-332-vs-5-amino-1mq',
    aSlug: 'slu-pp-332',
    bSlug: '5-amino-1mq',
    aName: 'SLU-PP-332',
    bName: '5-Amino-1MQ',
    aPill: 'Pan-ERR agonist · exercise mimetic',
    bPill: 'NNMT inhibitor · small molecule',
    metaTitle: 'SLU-PP-332 vs 5-Amino-1MQ — Two Metabolic Small Molecules',
    metaDescription:
      'Research comparison of SLU-PP-332 and 5-Amino-1MQ — two metabolic small molecules (neither is a peptide). One is a pan-ERR agonist studied as an exercise mimetic; the other inhibits NNMT to preserve NAD+ and methyl-donor pools. Both preclinical. Cited.',
    keywords: [
      'SLU-PP-332 vs 5-amino-1MQ',
      'exercise mimetic',
      'ERR agonist',
      'NNMT inhibitor',
      'metabolic small molecule',
    ],
    updated: '2026-11-19',
    breadcrumb: { label: 'Metabolic', href: '/catalog/category/metabolic' },
    headline: 'turn on the oxidative program versus stop the enzyme that wastes NAD+',
    intro: [
      'SLU-PP-332 and 5-Amino-1MQ both appear under the metabolic banner, and neither is a peptide — both are synthetic small molecules catalogued here for their metabolic relevance. They pursue fat loss and metabolic health by entirely different mechanisms: one activates a transcriptional program for oxidative metabolism, the other blocks an enzyme that depletes NAD+ precursors.',
      'Both are preclinical, with the published data in rodents and no human trials. This comparison contrasts their mechanisms and research framing, not proven outcomes.',
    ],
    atAGlance: [
      { dim: 'What it is', a: 'A pan-ERR agonist — not a peptide', b: 'An NNMT inhibitor — not a peptide' },
      { dim: 'Strategy', a: 'Activate the PGC-1α/ERR oxidative program', b: 'Inhibit NNMT to preserve NAD+ / methyl-donor pools' },
      { dim: 'Direct target', a: 'Estrogen-related receptors ERRα/β/γ', b: 'Nicotinamide N-methyltransferase (NNMT)' },
      { dim: 'Framing', a: '“Exercise mimetic” — mitochondrial biogenesis, fat oxidation', b: 'Adipose metabolism, sarcopenia (muscle aging)' },
      { dim: 'Reported effect', a: 'More oxidative muscle fiber, higher energy expenditure, less fat (mice)', b: 'Preserved NAD+/SAM pools, metabolic readouts in fat and muscle (mice)' },
      { dim: 'Evidence stage', a: 'Preclinical', b: 'Preclinical' },
      { dim: 'FDA approval', a: 'None', b: 'None' },
    ],
    proseSections: [
      {
        title: 'Switch on the program versus stop the leak',
        paragraphs: [
          'SLU-PP-332 is a direct agonist of the estrogen-related receptors (ERRα/β/γ), the orphan nuclear receptors downstream of PGC-1α that govern mitochondrial biogenesis and fat oxidation. Activating them pharmacologically reproduces part of the transcriptional response to endurance exercise — the basis for calling it an “exercise mimetic.” In mice it increased oxidative muscle fiber and energy expenditure and reduced diet-induced obesity without changes in food intake.',
          '5-Amino-1MQ works on a different lever entirely. It inhibits nicotinamide N-methyltransferase (NNMT), an enzyme that methylates nicotinamide — consuming both a NAD+ salvage precursor and SAM, the cell’s main methyl donor. Blocking NNMT is studied to preserve those pools, with preclinical metabolic effects in adipose tissue and aging muscle. So the contrast is between switching on an oxidative transcriptional program (SLU-PP-332) and preventing the depletion of a metabolic cofactor (5-Amino-1MQ). Both are small molecules, not peptides, and both are preclinical with no human data.',
        ],
      },
    ],
    verdict: {
      title: 'What the comparison comes down to',
      paragraphs: [
        'Two metabolic small molecules, two mechanisms. SLU-PP-332 activates the ERR/PGC-1α oxidative program and is framed as an exercise mimetic; 5-Amino-1MQ inhibits NNMT to protect NAD+ and methyl-donor pools, with a focus on fat and muscle. Neither is a peptide, both are preclinical with rodent-only data, and neither is FDA-approved. This page is a research and educational reference.',
      ],
    },
    faqs: [
      { q: 'What is the difference between SLU-PP-332 and 5-Amino-1MQ?', a: 'SLU-PP-332 is a pan-ERR agonist that activates the PGC-1α/ERR program for mitochondrial biogenesis and fat oxidation — an “exercise mimetic.” 5-Amino-1MQ is an NNMT inhibitor studied to preserve NAD+ and methyl-donor pools. Different targets, different mechanisms.' },
      { q: 'Are these peptides?', a: 'No. Both are synthetic small molecules catalogued alongside peptides for their metabolic relevance; neither is a peptide.' },
      { q: 'Is there human data?', a: 'No. The published work for both is in rodents; there are no human clinical trials or safety data.' },
      { q: 'Are they approved?', a: 'No — both are preclinical research compounds and neither is FDA-approved. This page is a research and educational reference.' },
    ],
    relatedAreas: ['mitochondrial', 'weight-loss'],
    about: [{ name: 'SLU-PP-332' }, { name: '5-Amino-1MQ' }],
  },
]

export const COMPARISON_BY_SLUG: Record<string, Comparison> = Object.fromEntries(
  COMPARISONS.map((c) => [c.slug, c]),
)

export function getComparison(slug: string): Comparison | undefined {
  return COMPARISON_BY_SLUG[slug]
}

/**
 * Every comparison that involves at least one of `slugs`, in catalog order.
 * Feeds the cluster hubs' head-to-head grids (/glp-1, /bpc-157, /gh-peptides)
 * so a new entry here surfaces on its hub without touching the hub.
 */
export function comparisonsFor(slugs: readonly string[]): Comparison[] {
  const set = new Set(slugs)
  return COMPARISONS.filter(
    (c) => (c.aSlug !== undefined && set.has(c.aSlug)) || (c.bSlug !== undefined && set.has(c.bSlug)),
  )
}

// Only the compact slug mapping crosses the server/client boundary.
export const guidePaths: Record<string, string> = Object.fromEntries(
  COMPARISONS.flatMap(c => c.aSlug && c.bSlug
    ? [[pairKey(c.aSlug, c.bSlug), '/compare/' + c.slug]]
    : []),
)

export function curatedPairHref(ids: readonly string[]): string | undefined {
  if (ids.length === 2) return guidePaths[pairKey(ids[0], ids[1])]
}
