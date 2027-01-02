// Catalog data for AmericanPeptide.com
//
// The catalog is a research reference — mechanism, sequence, structure, and the
// research areas each peptide is studied for. No supplier or price data is
// fabricated; sourcing lives in the separate trust-ranked vendor directory.

import { incretinSequence } from './incretin-sequence'
import { questions as enicepatideQuestions } from './enicepatide'
export * from './peptide-taxonomy'
import {
  BROWSE_SPOTLIGHT,
  CATEGORIES,
  type PeptideCategory,
  type SynthesisDifficulty,
  type SyntheticFeature,
} from './peptide-taxonomy'

export interface Peptide {
  slug: string
  name: string
  aliases?: string[]
  /**
   * For combination blends only: the catalog slugs of the single-compound
   * components this product mixes. Drives the "Components" cross-links on the
   * detail page and the reverse "found in these blends" links on each
   * component's page. Every slug must resolve to another catalog entry.
   */
  components?: string[]
  categories: PeptideCategory[]
  shortDescription: string
  description: string
  mechanism?: string
  researchAreas?: string[]
  /** Longer-form discovery/context paragraphs rendered on the detail page. */
  background?: string[]
  /** Notable research findings — research-framed bullets. */
  keyResearch?: string[]
  /** Per-peptide FAQs — rendered as an accordion and emitted as FAQPage schema. */
  faqs?: { q: string; a: string; basis?: string; sources?: { label: string; href: string }[] }[]
  molecularWeight?: number // Daltons
  molecularFormula?: string
  sequence?: string
  cas?: string
  pubchemCid?: number
  uniprotId?: string
  /** An FDA-approved product is on the market (Drugs@FDA). Approved-then-discontinued compounds are false; their record says approved-discontinued. */
  fdaApproved?: boolean
  /** Storage guidance — lyophilized + reconstituted stability, temperature. */
  storage?: string
  /** Handling notes — reconstitution, light/heat/moisture sensitivity. */
  handling?: string
  /** Synthesis context — sequence length, difficult couplings, why purity is hard for this peptide. */
  synthesisNotes?: string
  story?: { design: string; assembly: string; purification: string; qc: string }
  /**
   * Omit from forward-facing catalog browse (catalog grid, category pages,
   * compounds directory, homepage catalog counts). Separate editorial links
   * can still point to these references. The entry stays fully present
   * everywhere else: its monograph page, the sitemap, catalog text search,
   * the command palette, the API, and llms.txt. Use for compounds that are
   * off-brand for the product catalog but worth keeping for reference/SEO.
   */
  unlisted?: boolean
  /** Research-only monographs with unresolved US approval and no commercial links. */
  researchReference?: true
  /** Controlled-vocabulary synthetic structural features — drive the catalog "made by" facet and detail-page chips. */
  syntheticFeatures?: SyntheticFeature[]
  /** Relative difficulty of synthesizing and purifying to a genuine spec. */
  synthesisDifficulty?: SynthesisDifficulty
}

import pubchemCache from './peptides.pubchem.json'
import { SYNTHESIS_PROFILES } from './synthesis-profiles'

interface PubChemEntry {
  cid: number
  matchedName: string
  molecularWeight: number | null
  molecularFormula: string | null
  iupacName: string | null
}

const PUBCHEM: Record<string, PubChemEntry> = pubchemCache as Record<
  string,
  PubChemEntry
>

// The canonical sequence field represents one chain. Never take a chain
// label or a prefix of descriptive text as a complete sequence.
export function singleChainSequence(sequence?: string) {
  return sequence?.trim().match(/^([A-Z]{2,})(?:\s*\(.*\))?$/)?.[1]
}

function enrich(seed: Peptide): Peptide {
  const hit = PUBCHEM[seed.slug]
  const profile = SYNTHESIS_PROFILES[seed.slug]
  return {
    ...seed,
    // Keep the source annotation intact. Display local positions first on the
    // GLP-1(7–37) backbone, using the same convention as semaglutide.
    ...(seed.slug === 'liraglutide' && seed.sequence ? {
      sequence: seed.sequence.replace('Lys26 palmitoylated, Arg34',
        'Lys20 (GLP-1 position 26) palmitoylated; Arg28 (GLP-1 position 34)'),
    } : {}),
    // Hand-edited seed values win over PubChem; only fill gaps.
    pubchemCid: seed.pubchemCid ?? hit?.cid,
    molecularWeight: seed.molecularWeight ?? hit?.molecularWeight ?? undefined,
    molecularFormula:
      seed.molecularFormula ?? hit?.molecularFormula ?? undefined,
    // Synthetic-feature dimension lives in synthesis-profiles.ts (one reviewable
    // table); inline seed values still win so per-entry overrides are possible.
    syntheticFeatures: seed.syntheticFeatures ?? profile?.features,
    synthesisDifficulty: seed.synthesisDifficulty ?? profile?.difficulty,
    synthesisNotes: seed.synthesisNotes ?? profile?.notes,
  }
}

const RESEARCH_COA_ANSWER =
  'AmericanPeptide looks for at least 99% HPLC purity. Match the certificate of analysis (COA) to the lot and check the mass spectrum for identity. Purity alone cannot establish sterility or suitability for human use.'

const SEED_PEPTIDES: Peptide[] = [
  {
    slug: 'semaglutide',
    name: 'Semaglutide',
    aliases: ['Ozempic', 'Wegovy', 'Rybelsus'],
    categories: ['metabolic'],
    shortDescription:
      'The once-weekly GLP-1 receptor agonist behind Ozempic, Wegovy, and Rybelsus — FDA-approved for type 2 diabetes, chronic weight management, cardiovascular risk reduction, and MASH.',
    description:
      'Semaglutide is a 31-amino-acid GLP-1 receptor agonist engineered for once-weekly dosing via fatty-acid acylation and amino-acid substitutions that resist DPP-4 degradation. It is FDA-approved for type 2 diabetes (Ozempic, 2017; oral Rybelsus, 2019), chronic weight management (Wegovy, 2021), cardiovascular risk reduction in adults with obesity and established heart disease (2024), and — as of August 2025 — metabolic dysfunction-associated steatohepatitis (MASH) with moderate-to-advanced fibrosis. The STEP-1 obesity trial reported ~14.9% mean weight reduction at 68 weeks.',
    mechanism:
      'GLP-1 receptor agonism → glucose-dependent insulin secretion, glucagon suppression, slowed gastric emptying, and central appetite suppression.',
    researchAreas: ['Type 2 diabetes', 'Obesity', 'MASH', 'Cardiovascular risk reduction'],
    background: [
      'Semaglutide is a glucagon-like peptide-1 (GLP-1) receptor agonist built on the backbone of human GLP-1. Two engineering changes define it: a C18 fatty-diacid chain attached through a linker that promotes reversible binding to albumin, and amino-acid substitutions that resist degradation by the enzyme DPP-4. Together these extend its half-life to roughly a week, enabling once-weekly administration. An oral formulation (Rybelsus) co-formulates the peptide with the absorption enhancer SNAC to protect it through the stomach.',
      'Its pivotal data anchor the modern incretin era. The STEP-1 trial (Wilding et al., NEJM 2021, PMID 33567185) reported −14.9% mean body-weight change at 68 weeks on the 2.4 mg dose versus −2.4% on placebo — roughly 70% of participants lost at least 10% of body weight. The SELECT cardiovascular-outcomes trial reported a 20% reduction in major adverse cardiovascular events in adults with overweight or obesity and established cardiovascular disease but without diabetes, leading to a dedicated CV indication in 2024; the SOUL trial (McGuire et al., NEJM 2025, PMID 40162642) then showed the oral formulation cuts MACE by 14% in high-risk type 2 diabetes.',
      'The liver program is the most recent expansion. The ESSENCE Phase 3 trial (Sanyal et al., NEJM 2025, PMID 40305708) reported resolution of steatohepatitis without worsening of fibrosis in 62.9% of participants on semaglutide 2.4 mg versus 34.3% on placebo at 72 weeks, and in August 2025 the FDA granted accelerated approval of Wegovy for noncirrhotic MASH with moderate-to-advanced fibrosis. Semaglutide’s acylation-plus-DPP-4-resistance template now informs the entire incretin class — dual agonists like tirzepatide and triple agonists like retatrutide are its molecular descendants.',
    ],
    keyResearch: [
      'Weight management — STEP-1 (NEJM 2021) reported −14.9% mean weight reduction at 68 weeks (2.4 mg) versus −2.4% placebo; ~70% of participants lost ≥10% of body weight.',
      'Cardiovascular outcomes — SELECT reported a 20% MACE reduction in obesity with established CVD (no diabetes); SOUL (NEJM 2025) reported a 14% MACE reduction for oral semaglutide in high-risk type 2 diabetes.',
      'MASH — ESSENCE Phase 3 (NEJM 2025) reported 62.9% steatohepatitis resolution versus 34.3% placebo; FDA accelerated approval for MASH followed in August 2025.',
      'Glycemic control — the original approved use: glucose-dependent insulin secretion and glucagon suppression in type 2 diabetes (SUSTAIN program).',
      'Half-life engineering — fatty-acid acylation and DPP-4-resistant substitutions extend the half-life to ~1 week; the oral form adds the SNAC absorption enhancer.',
    ],
    faqs: [
      {
        q: 'What is semaglutide?',
        a: 'Semaglutide is a long-acting GLP-1 receptor agonist FDA-approved for type 2 diabetes (Ozempic, Rybelsus), chronic weight management (Wegovy), cardiovascular risk reduction in obesity with established heart disease, and — since August 2025 — MASH with moderate-to-advanced fibrosis.',
      },
      {
        q: 'How much weight loss did semaglutide produce in STEP-1?',
        a: 'In the pivotal STEP-1 trial (NEJM 2021), adults on semaglutide 2.4 mg lost a mean of 14.9% of body weight at 68 weeks versus 2.4% on placebo; about 70% lost at least 10%, and about half lost at least 15%. These are trial population means, not individual predictions.',
      },
      {
        q: 'Is semaglutide the same as Ozempic and Wegovy?',
        a: 'Semaglutide is the active ingredient in Ozempic, Wegovy and Rybelsus. Ozempic (weekly injection) and Rybelsus (daily oral tablet) are approved for type 2 diabetes; Wegovy (weekly injection, higher 2.4 mg dose) is approved for chronic weight management, cardiovascular risk reduction, and MASH. This page is a research reference, not medical advice.',
      },
      {
        q: 'Is semaglutide approved for fatty liver (MASH)?',
        a: 'Yes — in August 2025 the FDA granted accelerated approval of Wegovy for adults with noncirrhotic MASH and moderate-to-advanced liver fibrosis, based on the ESSENCE Phase 3 trial (62.9% steatohepatitis resolution versus 34.3% placebo at 72 weeks).',
      },
      {
        q: 'What are the side effects of semaglutide?',
        a: 'The most common adverse events in trials are gastrointestinal — nausea, vomiting, diarrhea, and constipation — usually during dose escalation. The label carries a boxed warning about thyroid C-cell tumors seen in rodent studies. This page is a research reference, not medical advice.',
      },
      {
        q: 'Why is semaglutide dosed once weekly?',
        a: 'A fatty-diacid side chain lets it bind reversibly to albumin, and amino-acid substitutions resist breakdown by the enzyme DPP-4 — together stretching GLP-1’s natural minutes-long half-life to about one week.',
      },
      {
        q: 'How does semaglutide compare to tirzepatide and retatrutide?',
        a: 'Semaglutide activates GLP-1 alone; tirzepatide adds GIP (dual agonist, ~22.5% mean weight loss in SURMOUNT-1) and retatrutide adds both GIP and glucagon (triple agonist, ~28.7% in the first Phase 3 readout). Cross-trial comparisons are not head-to-head; semaglutide remains the most extensively studied and broadly approved of the three.',
      },
      {
        q: 'Is semaglutide a peptide?',
        a: 'Yes — a 31-residue analog of human GLP-1 (~4,113.6 Da) built by solid-phase synthesis, with a C18 fatty-diacid chain on a linker attached to a lysine. The oral Rybelsus form co-formulates the same peptide with the SNAC absorption enhancer.',
      },
      {
        q: 'What purity should a research-grade COA show?',
        a: RESEARCH_COA_ANSWER,
      },
    ],
    molecularWeight: 4113.58,
    molecularFormula: 'C187H291N45O59',
    cas: '910463-68-2',
    fdaApproved: true,
    // Backbone only. Aib8 is written as Ala (same charge). Lys26 carries the
    // C18 diacid and is not a free amine; Arg34 replaces Lys34.
    sequence: incretinSequence('semaglutide', 'Aib2 as Ala; Arg28'),
    story: {
      design: 'Semaglutide uses two residue numbering systems. The specification maps the 31-residue analog to native GLP-1 so the substitution and lipid attachment sites are unambiguous.',
      qc: 'The intact mass of semaglutide includes the C18 side chain. Mass alone cannot distinguish attachment at different sites, so site-specific evidence matters when reviewing identity.',
      assembly: 'Semaglutide has a 31-residue backbone. Two numbering systems describe the same chain, so a sequence check must distinguish positions in the analog from those in native GLP-1. The fatty diacid attaches through a linker.',
      purification: 'For semaglutide, a batch can contain peptides with the expected backbone but a different side chain. The chromatogram shows how well those components separate, while mass data help check the identity of the main peak.',
    },
    synthesisNotes:
      'Beyond its 31-residue chain, semaglutide carries a fatty-diacid side chain on a linker — extra synthetic steps that each add cost and another opportunity for impurities to form. Genuine material is purified to a defined spec and documented on a certificate of analysis, never judged by appearance.',
    storage:
      'Lyophilized: store frozen and protected from light; stable for extended periods. Reconstituted: refrigerate at 2–8 °C, protected from light.',
    handling:
      'Reconstitute gently — swirl rather than shake, since agitation can shear the peptide. Protect from heat and minimize freeze–thaw cycles.',
  },
  {
    slug: 'liraglutide',
    name: 'Liraglutide',
    aliases: ['Victoza', 'Saxenda', 'NN2211'],
    categories: ['metabolic'],
    shortDescription:
      'The once-daily GLP-1 agonist that preceded semaglutide — FDA-approved for diabetes (Victoza) and obesity (Saxenda).',
    description:
      'Liraglutide is a GLP-1 receptor agonist and the direct predecessor of semaglutide — the drug that proved the once-daily, acylated GLP-1 template before Novo Nordisk stretched it to once-weekly dosing. A fatty-acid chain on the GLP-1 backbone extends its half-life to about 13 hours, enough for daily injection. It was FDA-approved for type 2 diabetes (Victoza, 2010) and later, at higher dose, for chronic weight management (Saxenda, 2014).',
    mechanism:
      'GLP-1 receptor agonism → glucose-dependent insulin secretion, glucagon suppression, slowed gastric emptying, and central appetite reduction.',
    researchAreas: ['Type 2 diabetes', 'Obesity', 'Cardiovascular risk reduction'],
    background: [
      'Liraglutide is where the modern GLP-1 story really begins for daily therapy. It is a GLP-1(7-37) analog carrying a single amino-acid substitution and, crucially, a C16 palmitic-acid chain attached through a glutamate spacer to a lysine — an acylation that lets the peptide bind reversibly to albumin and resist rapid clearance. That change pushed GLP-1’s natural half-life of minutes out to roughly half a day, making once-daily injection practical.',
      'Novo Nordisk brought it to market for type 2 diabetes as Victoza (2010) and then, at a higher dose, for chronic weight management as Saxenda (2014), backed by a cardiovascular-outcomes trial (LEADER) showing benefit in high-risk patients. Semaglutide is its direct successor — the same acylation strategy taken further to reach once-weekly dosing and larger weight effects — which makes liraglutide both a still-used medicine and the historical bridge to the drugs that followed it.',
    ],
    keyResearch: [
      'Glycemic control — the original approved use (Victoza) for type 2 diabetes via GLP-1 receptor agonism.',
      'Weight management — approved at higher dose as Saxenda for chronic weight management.',
      'Cardiovascular outcomes — the LEADER trial reported reduced major adverse cardiovascular events in high-risk type 2 diabetes.',
      'Once-daily acylation — a C16 fatty-acid chain and albumin binding extend its half-life to ~13 hours, the template semaglutide later extended to weekly.',
      'FDA-approved — Victoza (2010) and Saxenda (2014).',
    ],
    faqs: [
      {
        q: 'What is liraglutide?',
        a: 'Liraglutide is a once-daily GLP-1 receptor agonist approved for type 2 diabetes (Victoza) and chronic weight management (Saxenda); it is the direct predecessor of semaglutide.',
      },
      {
        q: 'How is it different from semaglutide?',
        a: 'Both are acylated GLP-1 agonists, but liraglutide is dosed once daily (~13-hour half-life) while semaglutide was engineered for once-weekly dosing and larger average weight loss.',
      },
      {
        q: 'What is the difference between Victoza and Saxenda?',
        a: 'Both are liraglutide. Victoza is approved for type 2 diabetes; Saxenda is the higher-dose version approved for chronic weight management.',
      },
      {
        q: 'Is liraglutide FDA-approved?',
        a: 'Yes — for type 2 diabetes (Victoza) and chronic weight management (Saxenda). This page is a research and educational reference, not medical advice.',
      },
    ],
    molecularWeight: 3751.2,
    molecularFormula: 'C172H265N43O51',
    cas: '204656-20-2',
    pubchemCid: 16134956,
    fdaApproved: true,
    // Backbone only. Lys26 carries the C16 palmitoyl chain and is not a free amine.
    sequence:
      'HAEGTFTSDVSSYLEGQAAKEFIAWLVRGRG (Lys26 palmitoylated, Arg34)',
  },
  {
    slug: 'tirzepatide',
    name: 'Tirzepatide',
    aliases: ['Mounjaro', 'Zepbound'],
    categories: ['metabolic'],
    shortDescription: 'Tirzepatide is the active ingredient in Mounjaro and Zepbound. SURMOUNT-5 compared it directly with semaglutide in adults with obesity.',
    description:
      'Tirzepatide activates both GIP and GLP-1 receptors. In SURMOUNT-1, researchers estimated a 22.5% mean weight reduction at 72 weeks for the 15 mg group assuming continued treatment. In SURMOUNT-5, mean weight loss at 72 weeks was 20.2% with tirzepatide and 13.7% with semaglutide under the modified treatment-regimen estimand (PMID 40353578).',
    mechanism: 'GIP and GLP-1 receptor activation increases glucose-dependent insulin secretion and promotes satiety.',
    researchAreas: ['Type 2 diabetes', 'Obesity', 'Obstructive sleep apnea'],
    background: [
      'Eli Lilly developed tirzepatide as a single 39-amino-acid peptide. A fatty-acid side chain binds albumin, extending circulation time. The FDA approved Mounjaro for type 2 diabetes in 2022 and Zepbound for chronic weight management in 2023.',
      'GIP and GLP-1 are gut hormones released after a meal. Both help the pancreas respond to rising blood glucose. Researchers combined their signals in one molecule to study how they influence appetite and glucose control together.',
      'SURMOUNT-5 asked whether the two drugs differed in the same population. Adults with obesity who did not have diabetes lost more weight on average with tirzepatide than with semaglutide. Because the molecules also differ in structure, the trial cannot isolate the contribution of GIP alone.',
    ],
    keyResearch: [
      'SURMOUNT-1 — mean weight loss at 72 weeks was 20.9% in the 15 mg group and 3.1% with placebo under the treatment-regimen estimand (PMID 35658024).',
      'SURMOUNT-5 — adults with obesity and without diabetes lost an average of 20.2% with tirzepatide and 13.7% with semaglutide at 72 weeks under the modified treatment-regimen estimand (PMID 40353578).',
      'SURMOUNT-OSA — in trial 1, the apnea-hypopnea index fell by 25.3 events per hour with tirzepatide and 5.3 with placebo at 52 weeks (PMID 38912654).',
      'SURPASS-2 — at 40 weeks, mean HbA1c fell by 2.30 percentage points with tirzepatide 15 mg and 1.86 points with semaglutide 1 mg in adults with type 2 diabetes (PMID 34170647).',
      'SURPASS-CVOT — cardiovascular death, myocardial infarction or stroke occurred in 12.2% on tirzepatide and 13.1% on dulaglutide. The trial demonstrated noninferiority but did not establish superiority (PMID 41406444).',
    ],
    faqs: [
      {
        q: 'What did SURMOUNT-OSA measure in obstructive sleep apnea?',
        a: 'Researchers counted breathing interruptions and reductions per hour of sleep in adults with obesity and moderate to severe obstructive sleep apnea. Both trials found a larger decrease with tirzepatide than with placebo (PMID 38912654). Zepbound is FDA-approved for this indication.',
      },
      {
        q: 'How does GIP receptor activation contribute to the effects of tirzepatide?',
        a: 'GIP receptor signaling helps pancreatic beta cells release insulin when glucose rises. Tirzepatide activates both GIP and GLP-1 receptors. SURMOUNT-5 compared two drugs, so it cannot isolate how much of the weight difference came from GIP signaling alone (PMID 40353578).',
      },
      {
        q: 'What is tirzepatide?',
        a: 'Tirzepatide is a dual GIP/GLP-1 receptor agonist approved for type 2 diabetes (Mounjaro) and chronic weight management (Zepbound).',
      },
      {
        q: 'How is tirzepatide different from semaglutide?',
        a: 'Semaglutide activates the GLP-1 receptor alone; tirzepatide activates both GIP and GLP-1 receptors, a dual mechanism studied for greater metabolic effect.',
      },
      {
        q: 'What does "twincretin" mean?',
        a: 'It is an informal term for a peptide that engages two incretin pathways — here GIP and GLP-1 — within a single molecule.',
      },
      {
        q: 'Is tirzepatide FDA approved?',
        a: 'Yes, for type 2 diabetes and chronic weight management under the brand names Mounjaro and Zepbound. This page is a research and educational reference.',
      },
      {
        q: 'How much weight loss did tirzepatide produce in trials?',
        a: 'SURMOUNT-1 estimated 22.5% mean loss at 72 weeks in the 15 mg group assuming adherence. That estimate describes a study group. Individual results varied.',
      },
      {
        q: 'Is tirzepatide the same as Mounjaro and Zepbound?',
        a: 'Tirzepatide is the active ingredient in both prescription products. Their approved uses differ. Those approvals apply only to the prescription products.',
      },
      {
        q: 'How does tirzepatide compare to retatrutide?',
        a: 'Both activate GIP and GLP-1 receptors. Retatrutide also activates the glucagon receptor and remains investigational. SURMOUNT-1 and TRIUMPH-4 enrolled different populations.',
      },
      {
        q: 'What purity should a research-grade tirzepatide COA show?',
        a: RESEARCH_COA_ANSWER,
      },
    ],
    molecularWeight: 4813.53,
    cas: '2023788-19-2',
    fdaApproved: true,
    // Backbone only. Aib2 is written as Ala. The C20 diacid is on Lys20.
    sequence: incretinSequence('tirzepatide', 'Aib2 and Aib13 as Ala'),
    story: {
      design: 'Tirzepatide combines a 39-residue chain with two Aib substitutions, an amidated terminus and a C20 side chain. The single-letter sequence omits those distinctions.',
      qc: 'For tirzepatide, a purity percentage describes the chromatogram. The identity record must also account for the terminal amide and the complete lipid linker.',
      assembly: 'Tirzepatide spans 39 residues and includes two Aib residues. The sequence record also specifies a C-terminal amide and a lipid linker. A one-letter backbone alone leaves those features out.',
      purification: 'A missing residue can leave a chain very similar to intact tirzepatide. A batch report should distinguish the area of the main chromatographic peak from evidence that the peak has the expected molecular mass.',
    },
    synthesisNotes:
      'At 39 residues with a fatty-acid chain and a dual-receptor design, tirzepatide is a long, demanding synthesis — more coupling cycles mean more deletion and truncation impurities for purification to remove. Its length is exactly why a credible purity figure and an actual chromatogram matter here.',
    storage:
      'Lyophilized: keep frozen and shielded from light. Reconstituted: store at 2–8 °C, protected from light.',
    handling:
      'Swirl to dissolve rather than shaking; keep away from heat and minimize repeated freeze–thaw.',
  },
  {
    slug: 'retatrutide',
    name: 'Retatrutide',
    aliases: ['LY3437943', 'Triple G', 'GGG agonist', 'GIP/GLP-1/glucagon triple agonist'],
    categories: ['metabolic'],
    shortDescription:
      'Researchers are studying retatrutide for obesity and related conditions. TRIUMPH-4 measured both weight change and knee pain in adults with osteoarthritis.',
    description:
      'Retatrutide is an Eli Lilly–developed triple agonist targeting GIP, GLP-1, and glucagon receptors. Phase 2 trials reported ~24% mean weight reduction at 48 weeks at the highest dose (NEJM 2023), and the first Phase 3 readout (TRIUMPH-4, December 2025) reported 28.7% mean weight loss at 68 weeks. It remains investigational and is not FDA-approved.',
    mechanism:
      'Triple receptor agonism — GIP + GLP-1 (insulinotropic, satiety, slowed gastric emptying) plus glucagon (energy expenditure, lipolysis, hepatic-fat mobilization) — from a single acylated 39-residue peptide dosed once weekly.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'MASH', 'Knee osteoarthritis'],
    background: [
      'Retatrutide (development code LY3437943) is an investigational single peptide that activates three receptors — GIP, GLP-1, and glucagon. It is sometimes informally called "GLP-3" or a "Triple G" agonist in research and community discussions, though it has no such official designation; the nickname simply reflects the three incretin/glucagon-family receptors one molecule engages. Adding glucagon-receptor agonism to the incretin pair is studied as a way to increase energy expenditure and lipolysis on top of the insulinotropic and satiety effects of GIP and GLP-1 — the receptor logic that separates it from single agonists (semaglutide) and dual agonists (tirzepatide, survodutide, mazdutide).',
      'Developed by Eli Lilly, retatrutide has been studied in separate obesity and diabetes trials. The Phase 2 obesity trial (Jastreboff et al., NEJM 2023, PMID 37366315) reported dose-dependent mean reductions up to −24.2% at 48 weeks at the 12 mg dose, versus −2.1% on placebo — with weight curves that had not plateaued at study end. The Phase 2 type-2-diabetes trial (Rosenstock et al., Lancet 2023, PMID 37385280) reported deep HbA1c reductions alongside up to ~17% weight loss at 36 weeks. A liver-fat sub-study in participants with MASLD (PMID 38858523) reported relative liver-fat reductions exceeding 80% at the two highest doses — the largest such reduction reported for any drug class candidate at the time.',
      'TRIUMPH-4 (NCT05931367) studied adults with overweight or obesity and knee osteoarthritis. In December 2025, Lilly reported a 28.7% mean weight reduction (about 71 lbs) at 68 weeks in the 12 mg arm versus 2.1% with placebo under the efficacy estimand. The published treatment-policy analysis included outcomes after treatment changes and reported 23.7% versus 4.6% (Schnitzer et al., NEJM 2026, PMID 43001755). Both analyses address the same trial but answer different questions.',
    ],
    keyResearch: [
      'Triple agonism — retatrutide activates GIP, GLP-1 and glucagon receptors in one molecule (PMID 35985340).',
      'Weight reduction — the phase 2 obesity trial reported a mean change of −24.2% at 48 weeks in the 12 mg arm (PMID 37366315).',
      'Type 2 diabetes — in the phase 2 trial’s 12 mg escalation group, mean HbA1c fell by 2.02 percentage points at 24 weeks and body weight by 16.94% at 36 weeks (PMID 37385280).',
      'Liver fat — in a MASLD substudy, mean relative liver fat fell by 81.4% and 82.4% at 24 weeks in the two highest dose groups (PMID 38858523).',
      'Knee osteoarthritis — TRIUMPH-4 reported greater reductions in WOMAC pain scores with retatrutide than with placebo at 68 weeks (PMID 43001755).',
      'Investigational status — phase 3 TRIUMPH-4 evaluated retatrutide in adults with overweight or obesity and knee osteoarthritis (PMID 43001755).',
    ],
    faqs: [
      {
        q: 'What is retatrutide?',
        a: 'Retatrutide (LY3437943) is an investigational Eli Lilly triple agonist of the GIP, GLP-1, and glucagon receptors, in late-stage trials for obesity, type 2 diabetes, and MASH. Phase 2 reported ~24% mean weight reduction at 48 weeks; the first Phase 3 readout reported 28.7% at 68 weeks.',
      },
      {
        q: 'What is GLP-3, and is retatrutide the same thing?',
        a: '"GLP-3" is an informal nickname, not an official name — there is no receptor called GLP-3. The community coined it for triple agonists that engage three targets: GIP, GLP-1, and glucagon receptors. Retatrutide (LY3437943) is the most advanced molecule in this class, which is why "GLP-3" in search results and forums almost always refers to retatrutide.',
      },
      {
        q: 'How much weight loss does retatrutide cause in trials?',
        a: 'Phase 2 (NEJM 2023): a dose-dependent mean of −8.7% (1 mg) to −24.2% (12 mg) at 48 weeks, versus −2.1% placebo. Phase 3 TRIUMPH-4 (December 2025 topline): −26.4% (9 mg) to −28.7% (12 mg) at 68 weeks. These are population means from trials, not predictions for any individual.',
      },
      {
        q: 'How does a triple agonist differ from semaglutide or tirzepatide?',
        a: 'Semaglutide activates GLP-1 alone; tirzepatide activates GIP + GLP-1. Retatrutide adds a third target — the glucagon receptor — studied for increased energy expenditure and fat mobilization, including from the liver. That added arm is the proposed basis for its larger reported weight reductions.',
      },
      {
        q: 'What are the side effects of retatrutide?',
        a: 'In published trials the most common adverse events were gastrointestinal — nausea, vomiting, diarrhea, and constipation — mostly during dose escalation and mostly mild to moderate, similar in character to the broader incretin class. Glucagon-receptor agonism is also studied for its effects on heart rate. Full Phase 3 safety data is still being characterized; this page is a research reference, not medical advice.',
      },
      {
        q: 'Is retatrutide available yet?',
        a: 'Retatrutide remains investigational. There is no FDA-approved retatrutide product. The TRIUMPH Phase 3 program began reporting results in December 2025.',
      },
      {
        q: 'Is retatrutide a peptide?',
        a: 'Yes — a single 39-residue synthetic peptide (4,731.42 Da, C221H342N46O68) built by solid-phase synthesis, with Aib substitutions and a fatty-diacid side chain on a lysine that binds albumin to give a once-weekly half-life.',
      },
      {
        q: 'Who develops retatrutide?',
        a: 'Eli Lilly, which created it as LY3437943. This page is a research and educational reference, not medical advice or an offer for sale.',
      },
      {
        q: 'What did TRIUMPH-4 report?',
        a: 'At week 68, the estimated mean weight change was −28.7% with 12 mg and −2.1% with placebo under the efficacy analysis. The published treatment-policy estimates were −23.7% and −4.6%, respectively. Participants also reported less knee pain.',
      },
      {
        q: 'What purity should a research-grade COA show?',
        a: RESEARCH_COA_ANSWER,
      },
    ],
    story: {
      design: 'The retatrutide specification distinguishes two adjacent lysines. Only one carries the lipid chain. Its methylated leucine is another feature that a standard sequence string hides.',
      qc: 'Retatrutide and tirzepatide both have 39 residues and a C20 side chain. A retatrutide identity report must distinguish the single OEG spacer and the modified leucine as well as the attachment site.',
      assembly: 'The 39-residue retatrutide chain includes 2-methylleucine and two Aib residues. Its lipid attachment site differs from the other incretin analogs, so the modification map matters as much as the chain length.',
      purification: 'Retatrutide has a defined modification pattern. A matching intact mass alone cannot establish where a modification sits. A purity percentage describes the chromatographic separation and does not establish the sequence.',
    },
    cas: '2381089-83-2',
    sequence: incretinSequence('retatrutide', 'Aib2 and Aib20 as Ala; 2-methyl-Leu13 as Leu'),
    molecularWeight: 4731.42,
    molecularFormula: 'C221H342N46O68',
    storage:
      'Lyophilized: keep frozen and shielded from light. Reconstituted: store at 2–8 °C. Like the rest of the acylated incretin class, the fatty-acid tail does not protect against slow degradation in solution.',
    handling:
      'Swirl gently to dissolve rather than shaking; protect from heat and light and minimize freeze–thaw cycles.',
  },
  {
    slug: 'survodutide',
    name: 'Survodutide',
    aliases: ['BI 456906'],
    categories: ['metabolic'],
    shortDescription:
      'Investigational once-weekly glucagon / GLP-1 dual agonist from Boehringer Ingelheim and Zealand Pharma — up to 16.6% mean weight loss in Phase 3 SYNCHRONIZE-1, with a Phase 3 MASH program still running.',
    description:
      'Survodutide (BI 456906) is an investigational once-weekly peptide that activates both the glucagon and GLP-1 receptors. Adding glucagon-receptor agonism to GLP-1 is studied as a way to raise energy expenditure and clear liver fat on top of GLP-1’s appetite and glycemic effects. Its Phase 3 SYNCHRONIZE obesity program read out in 2026 — up to 16.6% mean weight reduction at 76 weeks without diabetes, 13.1% with type 2 diabetes, and a cardiovascular-outcomes trial that met its safety endpoint. It holds FDA Breakthrough Therapy designation for MASH, where two Phase 3 trials (LIVERAGE) are ongoing. It is not approved anywhere.',
    mechanism:
      'Dual agonism at the glucagon and GLP-1 receptors — GLP-1 for insulinotropic and satiety effects, glucagon for increased energy expenditure and hepatic-fat reduction. The molecule is weighted toward GLP-1 so that the insulin response offsets glucagon’s tendency to raise blood glucose.',
    researchAreas: ['Obesity', 'MASH', 'Type 2 diabetes', 'Cardiovascular safety'],
    background: [
      'Survodutide belongs to the glucagon/GLP-1 "dual agonist" branch of the incretin family — the two-receptor design that sits between single GLP-1 agonists like semaglutide and triple agonists like retatrutide. The glucagon arm is the point of interest: rather than only suppressing appetite and stimulating insulin, glucagon-receptor activation is studied for increasing energy expenditure and, notably, mobilizing fat from the liver, where glucagon receptors are dense. It is a glucagon-derived, acylated peptide that originated at Zealand Pharma and is licensed to Boehringer Ingelheim, which runs global development.',
      'The liver data are what first set it apart. In the Phase 2 MASH trial (Sanyal et al., NEJM 2024), 293 adults with biopsy-confirmed MASH and F1–F3 fibrosis were treated for 48 weeks: improvement in MASH without worsening of fibrosis was reported in 47%, 62% and 43% of the 2.4 mg, 4.8 mg and 6.0 mg groups versus 14% on placebo. That result earned FDA Breakthrough Therapy designation and entry to the EMA’s PRIME scheme, and it underpins two Phase 3 trials — LIVERAGE (MASH with F2–F3 fibrosis) and LIVERAGE-Cirrhosis (compensated cirrhosis) — neither of which has reported.',
      'The obesity program reported in 2026. SYNCHRONIZE-1 (obesity or overweight without diabetes) reported up to 16.6% mean weight reduction at 76 weeks versus 3.2% on placebo under the efficacy estimand, with about 85% of treated participants losing at least 5% against about 39% on placebo. SYNCHRONIZE-2 (NEJM 2026), in adults who also had type 2 diabetes, reported 13.1% versus 3.1% at the 6 mg dose (9.8% versus 3.9% under the treatment-regimen estimand) with HbA1c falling 0.8–0.9 percentage points. Those figures sit below the tirzepatide and retatrutide Phase 3 readouts — none of these trials is head-to-head.',
      'SYNCHRONIZE-CVOT (Lancet 2026, presented at AHA in November 2026) enrolled 5,530 adults and made survodutide the first glucagon/GLP-1 dual agonist with a completed cardiovascular-outcomes trial. It was non-inferior to placebo for major adverse cardiovascular events (three-point MACE hazard ratio 0.84, 95% CI 0.60–1.18) — which establishes that it did not raise cardiovascular risk, not that it lowers it. Tolerability is the open question: roughly one in five participants on the 3.6 mg and 6 mg doses stopped treatment for gastrointestinal adverse events. Boehringer Ingelheim has said it is preparing obesity submissions, reported as targeted for 2027.',
    ],
    keyResearch: [
      'Obesity, Phase 3 — SYNCHRONIZE-1 reported up to 16.6% mean weight reduction at 76 weeks versus 3.2% placebo (efficacy estimand); ~85% versus ~39% lost at least 5%.',
      'Obesity with type 2 diabetes — SYNCHRONIZE-2 (NEJM 2026) reported 13.1% versus 3.1% at 6 mg (efficacy estimand; 9.8% versus 3.9% treatment-regimen), with HbA1c down 0.8–0.9 points versus 0.2.',
      'Cardiovascular safety — SYNCHRONIZE-CVOT (Lancet 2026, n=5,530) met non-inferiority for MACE (three-point MACE HR 0.84, 95% CI 0.60–1.18); safety shown, benefit not established.',
      'MASH — Phase 2 (NEJM 2024) reported MASH improvement without worsening fibrosis in up to 62% versus 14% placebo at 48 weeks; FDA Breakthrough Therapy designation; Phase 3 LIVERAGE trials ongoing.',
      'Tolerability — about 19–21% of participants in the cardiovascular trial discontinued for gastrointestinal adverse events, higher than typically reported for the approved incretins.',
      'Status — investigational; developed by Boehringer Ingelheim under licence from Zealand Pharma. No regulatory filing had been announced as of November 2026.',
    ],
    faqs: [
      {
        q: 'What is survodutide?',
        a: 'Survodutide (BI 456906) is an investigational once-weekly glucagon / GLP-1 dual receptor agonist from Boehringer Ingelheim and Zealand Pharma, studied for obesity and MASH (fatty liver disease). It is not approved anywhere.',
      },
      {
        q: 'How much weight do people lose on survodutide?',
        a: 'In Phase 3, SYNCHRONIZE-1 (no diabetes) reported up to 16.6% mean weight reduction at 76 weeks versus 3.2% on placebo, and SYNCHRONIZE-2 (with type 2 diabetes) reported 13.1% versus 3.1%. Both are efficacy-estimand figures — the treatment-regimen figures are lower (9.8% versus 3.9% in SYNCHRONIZE-2). Trial population means, not individual predictions.',
      },
      {
        q: 'How does it differ from semaglutide, tirzepatide and retatrutide?',
        a: 'Semaglutide targets GLP-1 alone and tirzepatide targets GIP + GLP-1; survodutide instead pairs GLP-1 with glucagon-receptor activation, studied for extra energy expenditure and liver-fat reduction. Retatrutide uses all three receptors. Survodutide’s Phase 3 weight figures are lower than tirzepatide’s or retatrutide’s, but the trials were not head-to-head.',
      },
      {
        q: 'What is it studied for in the liver?',
        a: 'MASH (metabolic dysfunction-associated steatohepatitis). A Phase 2 trial (NEJM 2024) reported MASH improvement without worsening fibrosis in up to 62% of participants versus 14% on placebo. It has FDA Breakthrough Therapy designation, and the Phase 3 LIVERAGE and LIVERAGE-Cirrhosis trials are ongoing.',
      },
      {
        q: 'Is survodutide safe for the heart?',
        a: 'SYNCHRONIZE-CVOT (Lancet 2026) followed 5,530 adults and found survodutide non-inferior to placebo for major adverse cardiovascular events. That shows it did not increase cardiovascular risk; the confidence interval crossed 1, so a cardiovascular benefit has not been demonstrated.',
      },
      {
        q: 'What are the side effects of survodutide?',
        a: 'Mostly gastrointestinal — nausea, vomiting, diarrhea and constipation, concentrated in dose escalation. In the cardiovascular-outcomes trial about 19–21% of participants on active doses stopped treatment for gastrointestinal events, a higher discontinuation rate than the approved incretins usually report. This page is a research reference, not medical advice.',
      },
      {
        q: 'Is survodutide approved?',
        a: 'No — it is investigational and not approved by the FDA or any other regulator. Boehringer Ingelheim has said it is preparing obesity submissions following the SYNCHRONIZE program. Anything sold as survodutide today is outside any regulated channel.',
      },
    ],
    molecularWeight: 4232,
    molecularFormula: 'C192H289N47O61',
    cas: '2805997-46-8',
    pubchemCid: 171378821,
    fdaApproved: false,
  },
  {
    slug: 'mazdutide',
    unlisted: true, // kept off catalog browse; monograph, search, and API stay
    name: 'Mazdutide',
    aliases: ['IBI362', 'LY3305677'],
    categories: ['metabolic'],
    shortDescription:
      'A once-weekly glucagon / GLP-1 dual agonist (oxyntomodulin-based) approved in China for weight management and type 2 diabetes — the first of its class on any market. Not FDA-approved.',
    description:
      'Mazdutide is a once-weekly glucagon / GLP-1 dual receptor agonist based on mammalian oxyntomodulin, the natural gut hormone that activates both receptors. Licensed by Innovent Biologics from Eli Lilly for China, it became the first GCG/GLP-1 dual agonist to reach the market when China’s NMPA approved it in 2025 — for chronic weight management in June, then for type 2 diabetes in September. Phase 3 GLORY-1 reported ~14.8% mean weight reduction at 6 mg over 48 weeks, and the 9 mg GLORY-2 trial (JAMA 2026) pushed that higher. Its evidence base is almost entirely in Chinese adults; it is not FDA-approved.',
    mechanism:
      'Dual agonism at the glucagon and GLP-1 receptors, modeled on oxyntomodulin — combining GLP-1 satiety and insulin effects with glucagon-driven energy expenditure and hepatic-fat mobilization.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'MASH', 'Serum uric acid'],
    background: [
      'Mazdutide is built on oxyntomodulin, a naturally occurring gut hormone that — unusually — activates both the GLP-1 and glucagon receptors on its own. Engineering that dual activity into a stabilized, acylated, once-weekly peptide gives mazdutide the same glucagon/GLP-1 profile as survodutide, reached from a different molecular starting point.',
      'Its development is notable for geography. Eli Lilly created the molecule (LY3305677) and licensed Chinese rights to Innovent Biologics (as IBI362) in 2019. The Phase 3 GLORY-1 trial (Ji et al., NEJM 2025) randomized 610 Chinese adults with overweight or obesity and reported mean weight change at 48 weeks of −12.0% at 4 mg and −14.8% at 6 mg versus −0.5% on placebo under the efficacy estimand (−11.0% and −14.0% versus +0.3% under the treatment-policy estimand). On that basis China’s NMPA approved it in June 2025 for long-term weight management — the first glucagon/GLP-1 dual agonist approved anywhere — and in September 2025 for glycemic control in type 2 diabetes, supported by the DREAMS program.',
      'The 2026 data extended both indications. GLORY-2 (JAMA 2026) tested a higher 9 mg dose in 462 Chinese adults with obesity for 60 weeks and reported mean weight reduction of roughly 17–19% depending on the estimand, against about 3% on placebo. DREAMS-3, presented at ADA 2026, was an open-label head-to-head in 329 Chinese adults with type 2 diabetes and obesity: 48% on mazdutide 6 mg reached both HbA1c below 7.0% and at least 10% weight loss at 32 weeks, versus 21% on semaglutide 1 mg — a diabetes-dose comparator, not the 2.4 mg obesity dose.',
      'Two caveats frame all of it. The pivotal trials enrolled Chinese adults at lower baseline body-mass index than Western obesity trials, so percentages are not directly comparable to STEP or SURMOUNT. And outside China the drug remains investigational: Eli Lilly retains ex-China rights and no FDA filing has been announced. A recurring secondary finding — reductions in serum uric acid alongside lipids and liver fat — is attributed to the glucagon arm and is being studied in its own right.',
    ],
    keyResearch: [
      'First-in-class approval (China) — NMPA approved mazdutide in June 2025 for chronic weight management and September 2025 for type 2 diabetes; the first GCG/GLP-1 dual agonist on any market.',
      'GLORY-1 (NEJM 2025, n=610, 48 weeks) — −14.8% at 6 mg and −12.0% at 4 mg versus −0.5% placebo (efficacy estimand); −14.0% and −11.0% versus +0.3% under treatment-policy.',
      'GLORY-2 (JAMA 2026, n=462, 60 weeks) — the 9 mg dose reported roughly 17–19% mean weight reduction depending on the estimand, versus about 3% on placebo.',
      'DREAMS-3 (ADA 2026, open-label, n=329) — 48% on mazdutide 6 mg reached HbA1c <7.0% plus ≥10% weight loss at 32 weeks versus 21% on semaglutide 1 mg.',
      'Oxyntomodulin-based dual agonism — activates both glucagon and GLP-1 receptors; trials also report lower serum uric acid, triglycerides and liver fat.',
      'Not FDA-approved — approved in China only; Innovent holds Chinese rights and Lilly retains rights elsewhere, where it is investigational.',
    ],
    faqs: [
      {
        q: 'What is mazdutide?',
        a: 'Mazdutide is a once-weekly glucagon / GLP-1 dual receptor agonist based on oxyntomodulin, approved in China for weight management and type 2 diabetes and developed by Eli Lilly and Innovent Biologics.',
      },
      {
        q: 'How much weight do people lose on mazdutide?',
        a: 'GLORY-1 (NEJM 2025) reported −14.8% at 6 mg and −12.0% at 4 mg versus −0.5% on placebo at 48 weeks (efficacy estimand). GLORY-2 (JAMA 2026) reported roughly 17–19% at 9 mg over 60 weeks, depending on the estimand. Both trials enrolled Chinese adults; these are population means, not individual predictions.',
      },
      {
        q: 'Is mazdutide FDA-approved?',
        a: 'No. China’s NMPA approved it in 2025 for weight management and type 2 diabetes, but it is not FDA-approved and no US filing has been announced; outside China it remains investigational. This page is a research and educational reference.',
      },
      {
        q: 'Did mazdutide beat semaglutide?',
        a: 'In DREAMS-3, an open-label trial in 329 Chinese adults with type 2 diabetes and obesity, 48% on mazdutide 6 mg reached both HbA1c <7.0% and ≥10% weight loss at 32 weeks versus 21% on semaglutide 1 mg. The comparator was the 1 mg diabetes dose rather than the 2.4 mg obesity dose, and the trial was not blinded.',
      },
      {
        q: 'How is it different from survodutide?',
        a: 'Both are glucagon / GLP-1 dual agonists, but mazdutide is based on the natural dual-acting hormone oxyntomodulin, while survodutide is a separately engineered glucagon-derived peptide. Mazdutide is approved in China; survodutide is not approved anywhere but has a global Phase 3 program and a MASH Breakthrough designation.',
      },
      {
        q: 'What does the glucagon component add?',
        a: 'Glucagon-receptor activation is studied for increasing energy expenditure and reducing liver fat, complementing GLP-1’s appetite and glucose effects. Mazdutide trials also report falls in serum uric acid and triglycerides.',
      },
      {
        q: 'What are the side effects of mazdutide?',
        a: 'In trials the most common adverse events were gastrointestinal — nausea, diarrhea and vomiting — mostly mild to moderate and concentrated during dose escalation, in line with the incretin class. Small increases in heart rate have also been reported. This page is a research reference, not medical advice.',
      },
    ],
    molecularWeight: 4476,
    molecularFormula: 'C207H317N45O65',
    cas: '2259884-03-0',
    pubchemCid: 167312357,
    fdaApproved: false,
  },
  {
    slug: 'cagrilintide',
    name: 'Cagrilintide',
    categories: ['metabolic'],
    shortDescription:
      'Long-acting amylin analog, not a GLP-1. It activates a separate satiety pathway and is approved only in combination with semaglutide, as Glemway (CagriSema).',
    description:
      'Cagrilintide is a 37-amino-acid acylated analog of amylin — the satiety hormone co-secreted with insulin — engineered for once-weekly dosing. Developed by Novo Nordisk, it reported ~11.8% mean weight reduction over 68 weeks as Phase 3 monotherapy, and pairs with semaglutide in the fixed combination CagriSema, where Phase 3 REDEFINE-1 reported 20.4%–22.7% mean weight reduction. The FDA approved that combination as Glemway on December 17, 2026. No product containing cagrilintide alone is approved.',
    mechanism:
      'Amylin and calcitonin receptor agonism (distinct from the GLP-1 receptor) → central satiety signaling, slowed gastric emptying, reduced food intake — a complementary appetite pathway to GLP-1.',
    researchAreas: ['Obesity', 'Combination metabolic therapy', 'Type 2 diabetes'],
    background: [
      'Cagrilintide is a long-acting, acylated analog of amylin — the 37-residue pancreatic hormone co-secreted with insulin after meals that signals satiety to the hindbrain and slows gastric emptying. Where GLP-1 agonists work through the GLP-1 receptor, cagrilintide works through amylin and calcitonin receptor complexes — a genuinely separate appetite pathway, which is precisely what makes it interesting as a combination partner. A fatty-acid chain extends its half-life for once-weekly dosing, and the native amylin tendency to aggregate into amyloid fibrils has been engineered out.',
      'As monotherapy it has moved through the clinic quickly. The Phase 2 dose-ranging trial (Lau et al., Lancet 2021, PMID 34798060) reported dose-dependent weight reductions up to ~10.8% at 26 weeks at the 4.5 mg dose — exceeding the liraglutide 3.0 mg comparator arm. The Phase 3 data come from the cagrilintide-only group of REDEFINE 1, where 302 adults took 2.4 mg weekly for 68 weeks. Mean weight reduction was 11.3% versus 2.8% on placebo in the FDA label, and 11.8% versus 2.3% in Novo Nordisk’s estimate for people who stayed on treatment.',
      'Its main role, though, is as one half of CagriSema — the fixed once-weekly combination with semaglutide that pairs the amylin and GLP-1 pathways. The Phase 3 REDEFINE program (NEJM 2025) reported 20.4%–22.7% mean weight reduction at 68 weeks, and the FDA approved CagriSema as Glemway on December 17, 2026. In the open-label REDEFINE 4 head-to-head (2026), CagriSema reduced weight by 23.0% against 25.5% for tirzepatide and did not meet non-inferiority. Cagrilintide on its own remains investigational; other long-acting amylin agonists — petrelintide and eloralintide — are now in late-stage development alongside it.',
    ],
    keyResearch: [
      'Amylin pathway — agonism at amylin/calcitonin receptor complexes, a satiety system distinct from GLP-1 — the mechanistic basis for combining the two.',
      'Monotherapy weight reduction — Phase 2 (Lancet 2021) reported up to ~10.8% at 26 weeks; the cagrilintide-only group of REDEFINE 1 (Phase 3) lost 11.3% over 68 weeks versus 2.8% on placebo (FDA label), or 11.8% versus 2.3% assuming continued treatment.',
      'Combination therapy — with semaglutide as CagriSema, Phase 3 REDEFINE-1 reported 20.4%–22.7% mean weight reduction at 68 weeks (NEJM 2025).',
      'Half-life engineering — acylation supports a once-weekly profile; fibril-forming aggregation of native amylin is engineered out.',
      'Head-to-head — in REDEFINE 4 (2026, open-label, n=809, 84 weeks) CagriSema reduced weight by 23.0% versus 25.5% for tirzepatide and missed non-inferiority.',
      'Regulatory status — approved only in combination with semaglutide, as Glemway (NDA 220573, December 17, 2026). Cagrilintide alone is investigational.',
    ],
    faqs: [
      {
        q: 'What is cagrilintide?',
        a: 'Cagrilintide is a long-acting synthetic version of amylin, a hormone the pancreas releases with insulin after meals. Novo Nordisk developed it as a once-weekly injection for weight management. It is approved only in combination with semaglutide, as Glemway (CagriSema).',
      },
      {
        q: 'Is cagrilintide a GLP-1?',
        a: 'No. Cagrilintide is an amylin analog. It acts on amylin and calcitonin receptors, while GLP-1 drugs such as semaglutide act on the GLP-1 receptor. The two are often mentioned together because CagriSema combines cagrilintide with semaglutide.',
      },
      {
        q: 'How does cagrilintide compare with pramlintide?',
        a: 'Both are amylin analogs. Pramlintide (Symlin) is short-acting and is injected before meals alongside insulin to treat diabetes. It was approved in 2005 and is now being discontinued. Cagrilintide carries a fatty-acid chain that extends its action enough for one injection a week, and it was developed for obesity.',
      },
      {
        q: 'What does cagrilintide do?',
        a: 'It activates amylin receptors in the brain, which increases fullness and reduces food intake. In mice lacking two amylin receptor components, RAMP1 and RAMP3, it was less effective at lowering body weight (PMID 40609154).',
      },
      {
        q: 'How does cagrilintide affect blood glucose?',
        a: 'Amylin slows stomach emptying and lowers glucagon after meals. In a 32-week Phase 2 trial of 92 adults with type 2 diabetes, HbA1c fell by 0.9 percentage points with cagrilintide alone, 1.8 with semaglutide and 2.2 with both (PMID 37364590). Cagrilintide is not approved to treat diabetes.',
      },
      {
        q: 'Is cagrilintide FDA approved?',
        a: 'Not on its own. The FDA approved it on December 17, 2026 as one half of Glemway, a fixed combination with semaglutide (NDA 220573). Drugs@FDA lists no product containing cagrilintide alone.',
      },
      {
        q: 'What is the brand name for cagrilintide?',
        a: 'Glemway is the US brand name for cagrilintide combined with semaglutide. The combination was called CagriSema during development. Cagrilintide alone has no brand name.',
      },
      {
        q: 'How does cagrilintide compare with tirzepatide and retatrutide?',
        a: 'They act on different receptors. Cagrilintide targets amylin receptors, tirzepatide targets GIP and GLP-1, and retatrutide targets GIP, GLP-1 and glucagon. No trial listed here compares cagrilintide alone with either. In REDEFINE 4, CagriSema reduced weight by 23.0% against 25.5% for tirzepatide and did not show non-inferiority.',
      },
      {
        q: 'How much weight do people lose on cagrilintide alone?',
        a: 'In the 26-week Phase 2 trial, mean loss reached 10.8% at the highest dose against 3.0% on placebo (PMID 34798060). In REDEFINE 1, the group taking cagrilintide alone lost 11.3% over 68 weeks against 2.8% on placebo, according to the Glemway label. Novo Nordisk’s figure of 11.8% assumes everyone stayed on treatment. These are trial averages, not individual predictions.',
      },
      {
        q: 'What are the side effects of cagrilintide?',
        a: 'Nausea, constipation, diarrhea and injection-site reactions were the most common in the Phase 2 trial. Between 41% and 63% of participants on cagrilintide had gastrointestinal effects, against 32% on placebo (PMID 34798060). This page is a research reference, not medical advice.',
      },
      {
        q: 'Is cagrilintide a peptide?',
        a: 'Yes. It is a 37-residue analog of human amylin (about 4,409 Da, C194H312N54O59S2) with a fatty-acid chain that binds albumin. Its sequence was changed to prevent the clumping that native amylin is known for.',
      },
    ],
    molecularWeight: 4409.07,
    molecularFormula: 'C194H312N54O59S2',
    cas: '1415456-99-3',
    pubchemCid: 171397054,
  },
  {
    slug: 'cagrisema',
    name: 'CagriSema',
    aliases: ['Glemway', 'Cagrilintide/semaglutide', 'cagrilintide + semaglutide'],
    categories: ['metabolic'],
    fdaApproved: true, // Glemway, NDA220573, approved 2026-12-17
    shortDescription:
      'Novo Nordisk’s fixed once-weekly combination of cagrilintide (amylin) + semaglutide (GLP-1) — 20.4%–22.7% mean weight loss in Phase 3, FDA-approved as Glemway in December 2026.',
    description:
      'CagriSema is not a single molecule but a fixed-dose combination of two peptides already in this catalog: cagrilintide, a long-acting amylin analog, and semaglutide, the GLP-1 agonist. Novo Nordisk pairs two distinct satiety pathways in one once-weekly injection. The Phase 3 REDEFINE program reported 20.4%–22.7% mean weight reduction at 68 weeks (NEJM 2025), and the FDA approved the combination as Glemway on December 17, 2026.',
    mechanism:
      'Co-agonism across two complementary satiety systems: semaglutide activates the GLP-1 receptor while cagrilintide activates amylin and calcitonin receptor complexes — additive appetite suppression and slowed gastric emptying from one weekly injection.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Combination metabolic therapy', 'Cardiovascular outcomes'],
    background: [
      'CagriSema is a combination product, and that is the whole point of it. Rather than engineer a single peptide that hits several receptors — the multi-agonist route taken by tirzepatide and retatrutide — Novo Nordisk co-formulates two of its existing peptides: the amylin analog cagrilintide and the GLP-1 agonist semaglutide. Both suppress appetite, but through different receptor systems (amylin/calcitonin complexes versus the GLP-1 receptor), so combining them is studied for additive weight effect from a single weekly injection.',
      'The Phase 3 REDEFINE program delivered the largest data package ever assembled for a combination obesity therapy. REDEFINE-1 (Garvey et al., NEJM 2025, NCT05567796) reported 20.4% mean weight reduction at 68 weeks regardless of adherence — 22.7% among participants who stayed on treatment — versus 3.0% on placebo, with 40.4% of adherent participants losing ≥25% of body weight and 23.1% losing ≥30%. REDEFINE-2 (NEJM 2025), in adults with overweight/obesity and type 2 diabetes, reported −13.7% versus −3.4% placebo. REDEFINE-3, a cardiovascular-outcomes trial, is ongoing. REDEFINE 4 (2026) then tested it directly against tirzepatide in an open-label trial of 809 adults over 84 weeks: CagriSema reduced mean body weight by 23.0% against 25.5% for tirzepatide (20.2% versus 23.6% under the treatment-regimen estimand) and did not meet its primary endpoint of non-inferiority.',
      'Three Phase 3 trials compare CagriSema directly with semaglutide. In REDEFINE 1, weight fell by 20.4% with CagriSema and 14.9% with semaglutide 2.4 mg. REDEFINE 5 (PMID 42009015), in 331 adults in Japan and Taiwan, reported 18.4% against 11.9% at 68 weeks, assuming continued treatment. REIMAGINE 2 (PMID 42251859), in adults with type 2 diabetes, measured blood sugar: HbA1c fell by 1.91 percentage points against 1.75 at the 2.4 mg doses, a small but statistically significant difference. Lower doses have also been tested. In REDEFINE 9 (PMID 43033821), 309 adults without diabetes lost 20.7% on 1.7 mg of each peptide and 21.0% on 1.0 mg of each, against 2.0% on placebo, by the efficacy estimand.',
      'Because it is a co-formulation, CagriSema has no molecular formula or sequence of its own — its properties are those of its two components, each documented on its own monograph here. The FDA approved it as Glemway on December 17, 2026 (NDA 220573), for reducing excess body weight and maintaining the reduction long term in adults with obesity, or with overweight and a weight-related condition. Novo Nordisk describes it as the only approved weight-management therapy that combines a GLP-1 and an amylin analog, and planned a US launch in early January 2027. Novo’s single-molecule successor, amycretin, pursues the same two pathways in one peptide.',
    ],
    keyResearch: [
      'Two-pathway combination — pairs semaglutide (GLP-1) with cagrilintide (amylin) to engage two distinct satiety systems in one weekly injection.',
      'REDEFINE-1 (NEJM 2025) — 20.4% mean weight reduction at 68 weeks (22.7% with treatment adherence) versus 3.0% placebo; ~40% of adherent participants lost ≥25%, and ~23% lost ≥30%.',
      'REDEFINE-2 (NEJM 2025) — −13.7% versus −3.4% placebo in adults with type 2 diabetes; half of participants with obesity crossed below the obesity BMI threshold in REDEFINE-1.',
      'Not a single molecule — a fixed-dose co-formulation; its chemistry is that of its two component peptides, each catalogued separately here.',
      'Against semaglutide — REDEFINE 5 (2026, n=331, 68 weeks) reported −18.4% versus −11.9% in Japan and Taiwan (PMID 42009015). REIMAGINE 2 (2026, n=2,713) reported HbA1c changes of −1.91 versus −1.75 percentage points in type 2 diabetes (PMID 42251859).',
      'Lower doses — REDEFINE 9 (n=309, 68 weeks) reported −20.7% at 1.7 mg of each peptide and −21.0% at 1.0 mg of each, versus −2.0% with placebo (PMID 43033821).',
      'REDEFINE 4 (2026, open-label, n=809, 84 weeks) — 23.0% versus 25.5% for tirzepatide (20.2% versus 23.6% treatment-regimen); non-inferiority not met.',
      'Regulatory status — FDA-approved as Glemway on December 17, 2026 (NDA 220573). Its own effect on cardiovascular events has not been established; the outcomes trial (REDEFINE-3) is ongoing.',
    ],
    faqs: [
      {
        q: 'What is CagriSema?',
        a: 'CagriSema is Novo Nordisk’s fixed once-weekly combination of two peptides — cagrilintide (an amylin analog) and semaglutide (a GLP-1 agonist) — for weight management, sold as Glemway. Phase 3 reported 20.4%–22.7% mean weight reduction at 68 weeks. The FDA approved it on December 17, 2026.',
      },
      {
        q: 'How much weight do people lose on CagriSema?',
        a: 'REDEFINE-1 (NEJM 2025): 20.4% mean at 68 weeks regardless of adherence, 22.7% among those who stayed on treatment, versus 3.0% placebo. About 40% of adherent participants lost ≥25% of body weight and 23% lost ≥30%. REDEFINE-2 (with type 2 diabetes): 13.7% versus 3.4%. Trial means, not individual predictions.',
      },
      {
        q: 'Is CagriSema better than semaglutide for weight loss?',
        a: 'In direct trials, average weight loss was greater with CagriSema. REDEFINE 1 reported 20.4% against 14.9% for semaglutide 2.4 mg at 68 weeks, and REDEFINE 5 reported 18.4% against 11.9%. Semaglutide alone has more approved uses, including lowering the risk of heart attack and stroke in some adults. That benefit has not been established for CagriSema.',
      },
      {
        q: 'Is CagriSema a single peptide?',
        a: 'No — it is a co-formulation of two separate peptides (cagrilintide and semaglutide), each with its own monograph here, so it has no single molecular formula or sequence.',
      },
      {
        q: 'How does CagriSema compare with tirzepatide and retatrutide?',
        a: 'Tirzepatide is one molecule hitting two receptors (GIP + GLP-1, ~22.5% mean weight loss in SURMOUNT-1); retatrutide is one molecule hitting three (adds glucagon, ~28.7% in its first Phase 3 readout). CagriSema reaches a similar range by combining two molecules (GLP-1 + amylin) instead. The one direct comparison, REDEFINE 4 (2026), reported 23.0% for CagriSema against 25.5% for tirzepatide and did not show non-inferiority; there is no head-to-head against retatrutide.',
      },
      {
        q: 'What are the side effects of CagriSema?',
        a: 'Mostly stomach and bowel effects. In REDEFINE 1, the Glemway label lists nausea in 55% of people (13% on placebo), constipation in 31%, vomiting in 26% and diarrhea in 25%. Fatigue affected 29%. The label carries a boxed warning about thyroid C-cell tumors seen in rodents. This page is a research reference, not medical advice.',
      },
      {
        q: 'Is CagriSema FDA approved, and what is its brand name?',
        a: 'Yes. The FDA approved CagriSema on December 17, 2026 under the brand name Glemway (NDA 220573). Novo Nordisk said it expected US availability in early January 2027. The approval covers Glemway only, not vials sold as CagriSema or cagrilintide.',
      },
    ],
    synthesisNotes:
      'CagriSema is a co-formulation, not a synthesized molecule: it is manufactured by making its two component peptides — cagrilintide and semaglutide — separately, each to its own spec and certificate of analysis, and combining them at fixed doses. Its quality therefore rests on the identity and purity of two peptides at once, described on their individual monographs.',
  },
  {
    slug: 'orforglipron',
    unlisted: true, // small molecule; kept off catalog browse
    name: 'Orforglipron',
    aliases: ['Foundayo', 'LY3502970', 'OWL833'],
    categories: ['metabolic'],
    shortDescription:
      'The first small-molecule (non-peptide) GLP-1 receptor agonist to reach approval — a once-daily pill with no food or water restrictions, FDA-approved as Foundayo for chronic weight management in April 2026.',
    description:
      'Orforglipron is not a peptide. It is a small organic molecule (~883 Da) that activates the same GLP-1 receptor as semaglutide, which is why it belongs in this reference: it is the non-peptide answer to the problems peptides create — injection, cold chain, and complex synthesis. Discovered by Chugai and developed by Eli Lilly, it is taken once daily by mouth without the fasting rules oral semaglutide requires. The FDA approved it as Foundayo for chronic weight management on April 1, 2026, on Phase 3 ATTAIN-1 data showing 12.4% mean weight reduction at 72 weeks on the highest dose versus 0.9% on placebo.',
    mechanism:
      'Non-peptide agonist of the GLP-1 receptor that binds within the transmembrane domain rather than at the peptide-binding site. Signaling is biased toward G-protein / cAMP activation with little β-arrestin recruitment. Downstream effects match the class: glucose-dependent insulin secretion, slowed gastric emptying, reduced appetite.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Oral incretin therapy', 'Weight maintenance'],
    background: [
      'Every other GLP-1 agonist in this catalog is a peptide — a chain of amino acids that the gut digests, which is why they are injected (or, for oral semaglutide, co-formulated with an absorption enhancer and taken fasting with a sip of water). Orforglipron takes a different route entirely: it is a conventional small molecule, made by organic synthesis rather than peptide synthesis, that happens to switch on the GLP-1 receptor. It survives digestion, is absorbed like an ordinary tablet, and has a half-life of roughly 29–49 hours, supporting once-daily dosing at any time of day.',
      'It was discovered at Chugai Pharmaceutical (as OWL833) and licensed to Eli Lilly in 2018. The Phase 3 program ran on two tracks. ATTAIN-1 (Wharton et al., NEJM 2025) randomized 3,127 adults with obesity or overweight and reported mean weight change at 72 weeks of −12.4% on the 36 mg dose versus −0.9% on placebo. ACHIEVE-1 (Rosenstock et al., NEJM 2025), in early type 2 diabetes, reported HbA1c reductions of 1.3–1.6 percentage points at 40 weeks. Those weight figures are below injectable semaglutide 2.4 mg and well below tirzepatide — the case for orforglipron is convenience and manufacturing scale, not peak efficacy.',
      'The FDA approved orforglipron as Foundayo on April 1, 2026 for chronic weight management in adults with obesity, or overweight with a weight-related condition — the first new molecular entity cleared under the Commissioner’s National Priority Voucher pilot, after an unusually short review. The label carries the class boxed warning about thyroid C-cell tumors. A type 2 diabetes indication was being pursued separately on the ACHIEVE program; check the current label before relying on its status.',
    ],
    keyResearch: [
      'Non-peptide GLP-1 agonism — a small molecule that activates the GLP-1 receptor from within the transmembrane domain, with G-protein-biased signaling.',
      'ATTAIN-1 (NEJM 2025, n=3,127, 72 weeks) — −12.4% mean weight change at 36 mg versus −0.9% placebo; basis for the obesity approval.',
      'ACHIEVE-1 (NEJM 2025, 40 weeks) — HbA1c reduced by 1.3–1.6 percentage points in early type 2 diabetes versus ~0.1 on placebo.',
      'Oral without restrictions — once daily, no fasting or water rules; unlike oral semaglutide, which needs the SNAC absorption enhancer and an empty stomach.',
      'Regulatory — FDA-approved as Foundayo on April 1, 2026 for chronic weight management, under the National Priority Voucher pilot.',
    ],
    faqs: [
      {
        q: 'What is orforglipron?',
        a: 'Orforglipron (Foundayo) is a once-daily oral GLP-1 receptor agonist from Eli Lilly. Unlike semaglutide or tirzepatide it is a small molecule, not a peptide. The FDA approved it for chronic weight management in April 2026.',
      },
      {
        q: 'Is orforglipron a peptide?',
        a: 'No. It is a small organic molecule (C48H48F2N10O5, about 883 Da) that activates the GLP-1 receptor. It is included in this peptide reference because it is the direct non-peptide counterpart to the GLP-1 peptides — same receptor, entirely different chemistry.',
      },
      {
        q: 'How much weight do people lose on orforglipron?',
        a: 'In ATTAIN-1 (NEJM 2025), adults on the highest dose lost a mean of 12.4% of body weight at 72 weeks versus 0.9% on placebo. That is less than injectable semaglutide 2.4 mg (~14.9% in STEP-1) or tirzepatide (~22.5% in SURMOUNT-1); the trials were not head-to-head. Population means, not individual predictions.',
      },
      {
        q: 'How is it different from oral semaglutide (Rybelsus)?',
        a: 'Oral semaglutide is a peptide co-formulated with the absorption enhancer SNAC and must be taken on an empty stomach with a small amount of water. Orforglipron is a small molecule absorbed like an ordinary tablet, with no food or water restrictions.',
      },
      {
        q: 'What are the side effects of orforglipron?',
        a: 'The same pattern as the injectable class — nausea, vomiting, diarrhea and constipation, mostly during dose escalation. The label carries the class boxed warning about thyroid C-cell tumors seen in rodents and advises against combining it with other GLP-1 therapies. This page is a research reference, not medical advice.',
      },
      {
        q: 'Why does a small-molecule GLP-1 matter?',
        a: 'Peptide GLP-1 drugs need long solid-phase or recombinant synthesis, fatty-acid acylation, sterile injectable manufacturing and cold storage. A small molecule is made by conventional chemical synthesis and pressed into room-temperature tablets — far easier to scale.',
      },
    ],
    molecularWeight: 883,
    molecularFormula: 'C48H48F2N10O5',
    cas: '2212020-52-3',
    pubchemCid: 137319706,
    fdaApproved: true,
    storage:
      'An oral tablet stored at controlled room temperature in its original packaging — no refrigeration or reconstitution, unlike the injectable peptide agonists.',
    handling:
      'Not a lyophilized peptide: there is no vial, diluent, or reconstitution step. As a reference standard it is handled as a conventional small-molecule solid, protected from moisture.',
  },
  {
    slug: 'dulaglutide',
    unlisted: true, // kept off catalog browse; monograph, search, and API stay
    name: 'Dulaglutide',
    aliases: ['Trulicity', 'LY2189265'],
    categories: ['metabolic', 'peptide-hormone'],
    shortDescription:
      'Once-weekly GLP-1 receptor agonist built as an Fc-fusion protein (Trulicity) — FDA-approved for type 2 diabetes since 2014, with cardiovascular-outcomes data from REWIND.',
    description:
      'Dulaglutide solves the half-life problem a different way from semaglutide. Instead of attaching a fatty acid to a synthetic peptide, it fuses two copies of a DPP-4-resistant GLP-1 analog to a modified human IgG4 Fc fragment, producing a ~59.7 kDa recombinant protein with a half-life of about five days. Eli Lilly’s Trulicity was approved by the FDA in September 2014 for type 2 diabetes; the REWIND trial (Lancet 2019) later showed a 12% reduction in major adverse cardiovascular events, extending the label to cardiovascular risk reduction.',
    mechanism:
      'GLP-1 receptor agonism → glucose-dependent insulin secretion, glucagon suppression, slowed gastric emptying and reduced appetite. The Fc domain enlarges the molecule beyond renal filtration and recycles it through the neonatal Fc receptor, extending exposure to once-weekly.',
    researchAreas: ['Type 2 diabetes', 'Cardiovascular risk reduction', 'Pediatric type 2 diabetes', 'Obesity'],
    background: [
      'Native GLP-1 lasts about two minutes in circulation — cleaved by DPP-4 and cleared by the kidney. The incretin field found three engineering answers. Liraglutide and semaglutide attach a fatty acid so the peptide rides on albumin. Albiglutide fused GLP-1 to albumin directly. Dulaglutide fuses it to an antibody fragment: each of its two identical chains is a GLP-1(7–37) analog with substitutions that block DPP-4 cleavage, joined by a short peptide linker to a modified IgG4 Fc domain engineered to minimize immune effector function.',
      'That makes it a biologic rather than a synthetic peptide — expressed in mammalian cell culture, glycosylated, and far too large for solid-phase synthesis. The AWARD Phase 3 program established its glycemic efficacy at 0.75 mg and 1.5 mg weekly, and AWARD-11 added 3.0 mg and 4.5 mg doses (approved 2020). Weight loss is modest by current standards — a few kilograms on average — which is why it is positioned as a diabetes drug and has no obesity indication.',
      'Its landmark is REWIND (Gerstein et al., Lancet 2019): 9,901 adults with type 2 diabetes followed for a median 5.4 years, most of them without established cardiovascular disease. Dulaglutide reduced major adverse cardiovascular events by 12% (hazard ratio 0.88, 95% CI 0.79–0.99), supporting an indication that covers primary as well as secondary prevention. It is also approved for type 2 diabetes in patients aged 10 and older. Dulaglutide now serves as the active comparator the newer agents are measured against — including tirzepatide’s cardiovascular-outcomes trial, SURPASS-CVOT.',
    ],
    keyResearch: [
      'Fc-fusion half-life extension — two GLP-1 analog chains fused to a modified IgG4 Fc; ~59.7 kDa, half-life ~5 days, once-weekly dosing.',
      'Cardiovascular outcomes — REWIND (Lancet 2019, n=9,901, median 5.4 years) reported a 12% MACE reduction (HR 0.88), largely in a primary-prevention population.',
      'Glycemic control — the AWARD program supports doses from 0.75 mg to 4.5 mg weekly in type 2 diabetes.',
      'Pediatric use — approved for type 2 diabetes from age 10 (AWARD-PEDS).',
      'Benchmark comparator — the reference arm in later incretin trials, including tirzepatide’s SURPASS-CVOT.',
    ],
    faqs: [
      {
        q: 'What is dulaglutide?',
        a: 'Dulaglutide (Trulicity) is a once-weekly GLP-1 receptor agonist from Eli Lilly, FDA-approved since 2014 for type 2 diabetes and for reducing cardiovascular risk in adults with type 2 diabetes.',
      },
      {
        q: 'How is dulaglutide different from semaglutide?',
        a: 'Both are once-weekly GLP-1 agonists, but they are built differently. Semaglutide is a ~4.1 kDa synthetic peptide carrying a fatty-acid chain that binds albumin. Dulaglutide is a ~59.7 kDa recombinant protein — two GLP-1 analog chains fused to an antibody Fc fragment. Semaglutide produces substantially more weight loss and has an obesity indication; dulaglutide does not.',
      },
      {
        q: 'Is dulaglutide a peptide?',
        a: 'It is a fusion protein rather than a synthetic peptide: the GLP-1-like portion is a peptide sequence, but it is expressed as part of a larger Fc-fusion in mammalian cells and cannot be made by solid-phase synthesis.',
      },
      {
        q: 'Does dulaglutide cause weight loss?',
        a: 'Modestly — trials report average losses of a few kilograms, increasing with dose. It is not approved for weight management.',
      },
      {
        q: 'What did the REWIND trial show?',
        a: 'In 9,901 adults with type 2 diabetes followed for a median 5.4 years, dulaglutide reduced major adverse cardiovascular events by 12% versus placebo (HR 0.88, 95% CI 0.79–0.99). Most participants had risk factors rather than established cardiovascular disease.',
      },
      {
        q: 'What are the side effects of dulaglutide?',
        a: 'Mainly gastrointestinal — nausea, diarrhea, vomiting and reduced appetite. The label carries the class boxed warning about thyroid C-cell tumors seen in rodent studies. This page is a research reference, not medical advice.',
      },
    ],
    molecularWeight: 59700,
    cas: '923950-08-7',
    fdaApproved: true,
    storage:
      'Supplied as a ready-to-use solution in a single-dose pen, stored refrigerated at 2–8 °C and protected from light; do not freeze.',
    handling:
      'A glycosylated fusion protein, not a lyophilized peptide — there is no reconstitution step. Sensitive to freezing, heat and agitation, which can cause aggregation.',
  },
  {
    slug: 'exenatide',
    unlisted: true, // kept off catalog browse; monograph, search, and API stay
    name: 'Exenatide',
    aliases: ['Byetta', 'Bydureon', 'Exendin-4', 'AC2993'],
    categories: ['metabolic', 'peptide-hormone'],
    shortDescription:
      'The first GLP-1 receptor agonist ever approved (Byetta, 2005) — synthetic exendin-4, a 39-residue peptide first isolated from Gila monster venom.',
    description:
      'Exenatide is where the GLP-1 drug class began. It is the synthetic form of exendin-4, a 39-amino-acid peptide discovered in the venom of the Gila monster (Heloderma suspectum) that activates the human GLP-1 receptor but resists the enzyme that destroys native GLP-1 in minutes. The FDA approved it as twice-daily Byetta in April 2005 for type 2 diabetes, and as once-weekly Bydureon — the same peptide in slow-release microspheres — in 2012. It has since been overtaken by longer-acting agents, but every later GLP-1 drug descends from its proof of concept.',
    mechanism:
      'GLP-1 receptor agonism → glucose-dependent insulin secretion, glucagon suppression, slowed gastric emptying, increased satiety. A glycine at position 2 (where GLP-1 has alanine) blocks DPP-4 cleavage.',
    researchAreas: ['Type 2 diabetes', 'Cardiovascular outcomes', 'Parkinson’s disease', 'Peptide drug delivery'],
    background: [
      'In 1992 the endocrinologist John Eng, screening lizard venoms for bioactive peptides, isolated exendin-4 from the Gila monster. It shares only about half its sequence with human GLP-1, yet it binds and activates the same receptor — and because its second residue is glycine rather than alanine, the enzyme DPP-4 cannot clip it. A two-minute hormone became a peptide with a half-life of about 2.4 hours.',
      'Amylin Pharmaceuticals and Eli Lilly developed the synthetic peptide as exenatide. Byetta (twice daily before meals) was approved in 2005 as the first GLP-1 receptor agonist, with modest weight loss noted from the start. The next step was a delivery solution rather than a new molecule: Bydureon encapsulates the unmodified peptide in biodegradable poly(lactide-co-glycolide) microspheres that release it over weeks, allowing once-weekly dosing without acylation or fusion — a formulation approach none of the later blockbusters took.',
      'Its outcomes record is mixed, and worth stating plainly. EXSCEL (Holman et al., NEJM 2017) followed 14,752 adults with type 2 diabetes: weekly exenatide was non-inferior to placebo for major cardiovascular events (hazard ratio 0.91, 95% CI 0.83–1.00) but narrowly missed superiority. Interest in GLP-1 agonists for neurodegeneration began with small exenatide trials in Parkinson’s disease, but the Phase 3 Exenatide-PD3 trial (Lancet 2025) found no benefit over 96 weeks. Exenatide is a 39-residue linear peptide with no acylation, which makes it one of the more tractable incretins to synthesize.',
    ],
    keyResearch: [
      'First in class — approved April 2005 (Byetta) as the first GLP-1 receptor agonist; the proof of concept for the entire incretin drug class.',
      'Natural-product origin — synthetic exendin-4 from Gila monster venom; ~53% sequence identity with human GLP-1, with a Gly2 that confers DPP-4 resistance.',
      'Extended release by formulation — Bydureon uses PLGA microspheres for once-weekly dosing of the unmodified peptide (approved 2012).',
      'Cardiovascular outcomes — EXSCEL (NEJM 2017, n=14,752) showed non-inferiority (HR 0.91) but not superiority for MACE.',
      'Parkinson’s disease — early signals were not confirmed: the Phase 3 Exenatide-PD3 trial (Lancet 2025) reported no benefit at 96 weeks.',
    ],
    faqs: [
      {
        q: 'What is exenatide?',
        a: 'Exenatide is a 39-amino-acid GLP-1 receptor agonist — the synthetic version of exendin-4 — FDA-approved for type 2 diabetes as twice-daily Byetta (2005) and once-weekly Bydureon (2012). It was the first drug in the GLP-1 class.',
      },
      {
        q: 'Does exenatide really come from Gila monster venom?',
        a: 'The peptide it copies does. Exendin-4 was isolated from Gila monster venom in 1992. The drug itself is made by chemical peptide synthesis, not extracted from lizards.',
      },
      {
        q: 'How is exenatide different from semaglutide?',
        a: 'Exenatide is based on a lizard peptide, has a half-life of about 2.4 hours, and reaches weekly dosing only through a slow-release microsphere formulation. Semaglutide is based on human GLP-1 and is acylated so the molecule itself lasts about a week. Semaglutide produces much larger weight and HbA1c reductions.',
      },
      {
        q: 'Does exenatide cause weight loss?',
        a: 'Modestly — typically a few kilograms in diabetes trials. It has no weight-management indication.',
      },
      {
        q: 'Does exenatide help Parkinson’s disease?',
        a: 'Small early trials suggested a possible effect, but the Phase 3 Exenatide-PD3 trial (Lancet 2025) found no benefit over placebo across 96 weeks. It is not approved for any neurological use.',
      },
      {
        q: 'What are the side effects of exenatide?',
        a: 'Nausea is the most common, along with vomiting and diarrhea; the weekly formulation can cause injection-site nodules. Bydureon carries the class boxed warning about thyroid C-cell tumors. This page is a research reference, not medical advice.',
      },
    ],
    molecularWeight: 4186.6,
    molecularFormula: 'C184H282N50O60S',
    sequence: 'HGEGTFTSDLSKQMEEEAVRLFIEWLKNGGPSSGAPPPS',
    cas: '141758-74-9',
    pubchemCid: 45588096,
    fdaApproved: true,
    storage:
      'Lyophilized reference material: store frozen and protected from light. Reconstituted: refrigerate at 2–8 °C and use promptly. The methionine at position 14 is prone to oxidation.',
    handling:
      'Reconstitute gently — swirl rather than shake. Minimize air exposure and freeze–thaw cycles to limit methionine oxidation.',
  },
  {
    slug: 'amycretin',
    name: 'Amycretin',
    aliases: ['Zenagamtide'],
    categories: ['metabolic'],
    shortDescription:
      'Novo Nordisk’s single-molecule GLP-1 + amylin receptor agonist (INN zenagamtide) — CagriSema’s two pathways in one peptide, in Phase 3 as a weekly injection with an oral form in development.',
    description:
      'Amycretin, now carrying the international name zenagamtide, is an investigational unimolecular agonist of both the GLP-1 and amylin receptors. Where CagriSema reaches those two satiety pathways by co-formulating two peptides, amycretin does it with one — and is being developed in both subcutaneous and oral forms. An early subcutaneous study (Lancet 2025) reported 24.3% mean weight reduction at 36 weeks on the highest dose. Novo Nordisk began the Phase 3 AMAZE obesity program in early 2026. It is not approved anywhere.',
    mechanism:
      'One peptide with agonist activity at both the GLP-1 receptor and amylin receptors — GLP-1-mediated insulin secretion and appetite suppression combined with amylin-mediated hindbrain satiety and slowed gastric emptying.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Oral incretin therapy', 'Combination satiety pathways'],
    background: [
      'The GLP-1 and amylin pathways suppress appetite through different receptors in different parts of the brain, and engaging both is additive — the premise of CagriSema. Amycretin is Novo Nordisk’s attempt to put both activities into a single molecule, which simplifies manufacturing and dosing ratios and, critically, makes an oral version feasible in a way a two-peptide combination is not.',
      'The early data drew attention because of how fast the weight came off. A Phase 1b/2a trial of the once-weekly subcutaneous form (Lancet 2025) reported estimated mean weight reduction of 24.3% at 36 weeks on the top dose, with no plateau at the end of treatment. A Phase 1 trial of the once-daily oral form reported about 13% at just 12 weeks. Both were small, short studies in which participants were titrated quickly, and gastrointestinal adverse events were common — the figures are signals, not Phase 3 estimates.',
      'Phase 3 began in 2026: the AMAZE program opened its first obesity trial in February, followed by a weight-maintenance study, with the subcutaneous form leading. In type 2 diabetes, a Phase 2 trial presented at ADA 2026 reported significant HbA1c reductions with up to 14.6% weight loss. No Phase 3 efficacy data exist yet, and primary completion of the lead obesity trial is not expected for several years.',
    ],
    keyResearch: [
      'Unimolecular GLP-1 + amylin agonism — one peptide engaging both satiety pathways, versus CagriSema’s two-peptide co-formulation.',
      'Subcutaneous Phase 1b/2a (Lancet 2025) — 24.3% estimated mean weight reduction at 36 weeks on the highest weekly dose; no plateau observed.',
      'Oral form — a once-daily tablet reported ~13% mean weight reduction at 12 weeks in Phase 1.',
      'Type 2 diabetes — Phase 2 data (ADA 2026) reported significant HbA1c reductions with up to 14.6% weight loss.',
      'Status — Phase 3 AMAZE program began in early 2026; investigational, no Phase 3 results yet.',
    ],
    faqs: [
      {
        q: 'What is amycretin?',
        a: 'Amycretin (INN zenagamtide) is an investigational Novo Nordisk peptide that activates both the GLP-1 and amylin receptors in a single molecule. It is in Phase 3 for obesity as a once-weekly injection, with an oral version also in development.',
      },
      {
        q: 'Is zenagamtide the same as amycretin?',
        a: 'Yes. Zenagamtide is the international nonproprietary name assigned to the compound previously known by its development name, amycretin.',
      },
      {
        q: 'How is amycretin different from CagriSema?',
        a: 'Both combine GLP-1 and amylin activity. CagriSema is two separate peptides — semaglutide and cagrilintide — in one injection. Amycretin is a single peptide with both activities, which also allows an oral formulation.',
      },
      {
        q: 'How much weight do people lose on amycretin?',
        a: 'An early subcutaneous trial (Lancet 2025) reported 24.3% mean weight reduction at 36 weeks on the top dose, and an oral Phase 1 trial about 13% at 12 weeks. These were small early-phase studies; Phase 3 results are not yet available.',
      },
      {
        q: 'Is amycretin approved?',
        a: 'No. It is investigational everywhere, with Phase 3 trials that began in 2026. Anything sold as amycretin today is outside any regulated channel. This page is a research reference, not medical advice.',
      },
    ],
    fdaApproved: false,
  },
  {
    slug: 'maritide',
    syntheticFeatures: ['Monoclonal antibody', 'Antibody–peptide conjugate'],
    name: 'MariTide',
    aliases: ['Maridebart cafraglutide', 'AMG 133'],
    categories: ['metabolic'],
    shortDescription:
      'Amgen’s once-monthly antibody–peptide conjugate — a GIP-receptor-blocking antibody carrying two GLP-1 agonist peptides. Phase 2 reported up to ~20% weight loss at 52 weeks; Phase 3 MARITIME is running.',
    description:
      'MariTide (maridebart cafraglutide) is an investigational bispecific molecule that does something no other incretin drug does: it blocks the GIP receptor while activating the GLP-1 receptor. Structurally it is a monoclonal antibody against the GIP receptor with two GLP-1 analog peptides chemically attached, and the antibody scaffold gives it a half-life long enough for monthly — possibly less frequent — dosing. The Phase 2 trial (NEJM 2025) reported up to ~20% mean weight reduction at 52 weeks without a plateau. Amgen’s Phase 3 MARITIME program is ongoing; it is not approved.',
    mechanism:
      'Antagonism of the GIP receptor by the antibody domain combined with GLP-1 receptor agonism by two conjugated peptide arms. The antibody’s FcRn recycling extends exposure to weeks.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Long-interval dosing', 'Weight maintenance'],
    background: [
      'MariTide sits at the center of an unresolved question in incretin biology. Tirzepatide activates the GIP receptor and produces more weight loss than GLP-1 alone; MariTide blocks the same receptor and also produces large weight loss. Human genetics motivated Amgen’s choice — variants that reduce GIP-receptor function are associated with lower body-mass index — and one proposed reconciliation is that sustained agonism desensitizes the receptor, so both approaches end up reducing GIP signaling. The question is not settled.',
      'It is an antibody–peptide conjugate: a fully human monoclonal antibody that binds and blocks the GIP receptor, with two GLP-1 analog peptides joined to it through linkers. At roughly 150 kDa it is produced in mammalian cell culture and then conjugated — manufacturing closer to an antibody–drug conjugate than to a synthetic peptide.',
      'In the Phase 2 trial (Jastreboff et al., NEJM 2025), adults with obesity and without diabetes lost up to about 20% of body weight at 52 weeks on monthly dosing, with weight still falling at the end of treatment; those with type 2 diabetes lost up to about 17%. Early dose escalation was marked by frequent nausea and vomiting, which the Phase 3 program addresses with slower titration. The Phase 3 MARITIME trials are enrolling across obesity, type 2 diabetes and related conditions, with first data expected in 2027; no regulatory filing has been made.',
    ],
    keyResearch: [
      'GIP-receptor antagonism plus GLP-1 agonism — the opposite GIP strategy to tirzepatide, motivated by human genetic data.',
      'Antibody–peptide conjugate — a GIPR-blocking monoclonal antibody carrying two GLP-1 analog peptides; ~150 kDa.',
      'Phase 2 (NEJM 2025, 52 weeks) — up to ~20% mean weight reduction in obesity without diabetes and ~17% with type 2 diabetes, without a plateau.',
      'Monthly dosing — antibody pharmacokinetics support once-monthly injection; less frequent maintenance schedules are under study.',
      'Status — Phase 3 MARITIME program ongoing, first data expected 2027; investigational.',
    ],
    faqs: [
      {
        q: 'What is MariTide?',
        a: 'MariTide (maridebart cafraglutide, AMG 133) is Amgen’s investigational once-monthly obesity drug — an antibody that blocks the GIP receptor, linked to two peptides that activate the GLP-1 receptor.',
      },
      {
        q: 'Is MariTide a peptide?',
        a: 'Partly. It is an antibody–peptide conjugate: a ~150 kDa monoclonal antibody with two GLP-1 analog peptides attached. It cannot be made by peptide synthesis alone.',
      },
      {
        q: 'How can blocking GIP and activating GIP both cause weight loss?',
        a: 'This is genuinely unresolved. Tirzepatide activates the GIP receptor; MariTide blocks it; both reduce weight. One hypothesis is that chronic agonism desensitizes the receptor so that both strategies lower GIP signaling over time. Human genetic data linking reduced GIP-receptor function to lower BMI motivated the antagonist approach.',
      },
      {
        q: 'How much weight do people lose on MariTide?',
        a: 'The Phase 2 trial (NEJM 2025) reported up to about 20% mean weight reduction at 52 weeks in adults with obesity without diabetes, and about 17% in those with type 2 diabetes. Phase 3 results are not yet available. Population means, not individual predictions.',
      },
      {
        q: 'Is MariTide approved?',
        a: 'No. It is investigational, in the Phase 3 MARITIME program, and no regulatory filing has been made. This page is a research reference, not medical advice.',
      },
    ],
    molecularWeight: 150000,
    fdaApproved: false,
    storage:
      'Stored refrigerated (2–8 °C), protected from light and freezing, not shaken; investigational handling per trial protocol.',
    handling:
      'A large antibody conjugate sensitive to freezing, heat and agitation, which can cause aggregation.',
  },
  {
    slug: 'enicepatide',
    name: 'Enicepatide',
    aliases: ['CT-388', 'RO7795068', 'RG6640'],
    categories: ['metabolic'],
    shortDescription:
      'Investigational once-weekly GIP and GLP-1 receptor agonist from Roche, in Phase 3 for obesity and type 2 diabetes. Most of its clinical results have not been published in a journal.',
    description:
      'Enicepatide (CT-388) activates the GLP-1 and GIP receptors and was designed to favor cAMP signaling over β-arrestin-2. In a 48-week Phase 2 trial in adults with obesity and no diabetes, the highest arm lost 22.7% of body weight against 0.2% on placebo under the efficacy estimand. The treatment-regimen estimand, which counts people who stopped, gives a placebo-adjusted 18.3 points. Those results come from a congress poster. The one primary journal article covers laboratory work, animals and Phase 1. Enicepatide is not FDA-approved.',
    mechanism:
      'Enicepatide activates GLP-1R and GIPR, with cell-assay potency about 28-fold higher at GLP-1R. It recruits little β-arrestin-2 and causes less receptor internalization than the native hormones. A C20 fatty diacid binds albumin, which supports weekly administration in trials. Longer activity from reduced desensitization is a hypothesis. No trial has tested it against an unbiased comparator.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Cardiovascular outcomes', 'MASH'],
    background: [
      'Carmot Therapeutics discovered CT-388 by screening changes to a dual GLP-1/GIP peptide scaffold. Roche agreed to buy the company in December 2023 for $2.7 billion up front and up to $400 million in milestones, and closed the deal on 29 January 2024.',
      'The design rests on biased agonism. After a receptor is activated, β-arrestin often shuts its signal down and pulls it into the cell. A compound that signals through cAMP without recruiting β-arrestin might act for longer. Cell assays support the first step, with low recruitment and little internalization. The evidence stops there. No clinical trial has isolated the contribution of bias to weight loss or tolerability.',
      'Three Carmot molecules are easily confused. CT-388 is enicepatide. CT-996 is an oral small-molecule GLP-1 receptor agonist. CT-868 (acmopatide) was a separate daily injectable that Roche dropped in 2026 before Phase 3.',
    ],
    keyResearch: [
      'Signal bias (cell assays, PMID 41319798) — cAMP EC50 of 0.087 nM at GLP-1R and 2.47 nM at GIPR. β-arrestin-2 recruitment reached about 4% and 28% of the maximum.',
      'Phase 1b (company release, 24 weeks) — 18.8% placebo-adjusted weight loss, with no estimand named.',
      'Phase 2 in obesity (NCT06525935, congress poster, n=467, 48 weeks) — −22.7% in the highest arm versus −0.2% on placebo under the efficacy estimand. The treatment-regimen difference was 18.3 points (95% CI 14.9 to 21.6).',
      'Phase 2 in type 2 diabetes (NCT06628362, company release, n=447, 48 weeks) — HbA1c fell 2.65 points from 8.1% and weight fell 15.5% in the highest arm. The release gives no placebo result for either.',
      'Safety in the Phase 2 obesity trial — gastrointestinal events in 47–65% of treated groups versus 28% on placebo. Serious events ran 1–5% and none occurred on placebo.',
      'Publication status — neither Phase 2 trial had a journal article on 2027-01-02.',
    ],
    faqs: enicepatideQuestions,
    molecularWeight: 4825.44,
    molecularFormula: 'C226H345FN48O67',
    sequence: incretinSequence('enicepatide', 'β-Ala1 and Aib12 as Ala; capped N-terminus'),
    cas: '2869147-44-2',
    fdaApproved: false,
    storage:
      'No product label or published stability study gives storage conditions. Follow the certificate supplied with a research batch.',
    handling:
      'Record the batch, diluent and final volume. General peptide practice is to limit light, heat and repeated freeze–thaw cycles, but this has not been tested publicly for enicepatide.',
    story: {
      design: 'The target is a 38-residue chain with β-alanine at 1, Aib at 12 and an amide at Ser38. An aromatic cap sits on the N-terminus.',
      assembly: 'Solid-phase synthesis would build the chain from Ser38 back to the cap, with the C20 diacid and its linker attached at Lys19. Roche has not published its process.',
      purification: 'Preparative HPLC has to separate deletion sequences and products missing the cap or side chain.',
      qc: 'Mass spectrometry is checked against 4,825.44 Da. With no PubChem compound record, identity also needs comparison with the WHO structure.',
    },
  },
  {
    slug: 'petrelintide',
    unlisted: true, // kept off catalog browse; monograph, search, and API stay
    name: 'Petrelintide',
    aliases: ['ZP8396'],
    categories: ['metabolic'],
    shortDescription:
      'Zealand Pharma and Roche’s once-weekly amylin analog — positioned as a better-tolerated alternative to GLP-1. Phase 2 ZUPREME-1 reported up to 10.7% weight loss at 42 weeks.',
    description:
      'Petrelintide is an investigational long-acting amylin analog designed for once-weekly dosing and — unlike native amylin — chemical and physical stability at neutral pH, which permits co-formulation with other peptides. Developed by Zealand Pharma and partnered with Roche in 2025, it is aimed at weight loss with fewer gastrointestinal side effects than the GLP-1 class. The Phase 2 ZUPREME-1 trial reported up to 10.7% mean weight reduction at 42 weeks versus 1.7% on placebo, with discontinuation for adverse events no higher than placebo. It is not approved.',
    mechanism:
      'Agonism at amylin and calcitonin receptors → hindbrain satiety signaling and slowed gastric emptying. A pathway distinct from GLP-1, studied for restoring leptin sensitivity and reducing food intake through increased fullness rather than nausea.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Amylin pathway', 'Combination metabolic therapy'],
    background: [
      'Amylin is the satiety hormone co-secreted with insulin. The native peptide is short-lived and aggregates into amyloid fibrils, which is why the first amylin drug, pramlintide, needs injections with every meal. Petrelintide is a second-generation answer: an acylated analog with a half-life of about ten days and no tendency to fibrillate at neutral pH — the property that lets it be mixed in one solution with a GLP-1 or GIP/GLP-1 agonist.',
      'Zealand Pharma’s thesis is tolerability. If amylin agonism can deliver meaningful weight loss with less nausea and vomiting than the incretins, it has a role both as a standalone option for people who cannot stay on GLP-1 therapy and as a combination partner. In March 2025 Roche entered a co-development and co-commercialization agreement for the molecule, including combination with its own GIP/GLP-1 agonist CT-388.',
      'The Phase 2 ZUPREME-1 trial, reported in 2026, enrolled about 490 adults with obesity or overweight and met its primary endpoint at week 28; at week 42 mean weight reduction reached 10.7% on the top dose versus 1.7% on placebo. Nausea was reported by 19.6% of participants on petrelintide versus 6.2% on placebo, and discontinuation for adverse events was 4.8% versus 4.9%. The weight effect is smaller than the leading incretins — or than Lilly’s amylin agonist eloralintide in its own Phase 2 — so the program’s case rests on the tolerability profile. Phase 3 monotherapy trials were slated to start in the second half of 2026.',
    ],
    keyResearch: [
      'Long-acting amylin analog — once-weekly, ~10-day half-life, engineered against the fibril formation of native amylin.',
      'Neutral-pH stability — allows co-formulation with GLP-1-class peptides in a single solution.',
      'ZUPREME-1 (Phase 2, 2026) — up to 10.7% mean weight reduction at 42 weeks versus 1.7% placebo.',
      'Tolerability — nausea 19.6% versus 6.2% placebo; discontinuation for adverse events 4.8% versus 4.9%.',
      'Status — partnered with Roche (2025); Phase 3 program slated to begin in the second half of 2026; investigational.',
    ],
    faqs: [
      {
        q: 'What is petrelintide?',
        a: 'Petrelintide (ZP8396) is an investigational once-weekly amylin analog from Zealand Pharma, co-developed with Roche, studied for weight management as a monotherapy and in combination with incretin agonists.',
      },
      {
        q: 'How is petrelintide different from GLP-1 drugs?',
        a: 'It works through amylin and calcitonin receptors rather than the GLP-1 receptor. The weight loss reported so far is smaller than semaglutide or tirzepatide, but Phase 2 discontinuation for adverse events matched placebo — tolerability is the intended advantage.',
      },
      {
        q: 'How does it compare with cagrilintide and eloralintide?',
        a: 'All three are long-acting amylin-pathway agonists. Cagrilintide (Novo Nordisk) is the amylin half of CagriSema; eloralintide (Eli Lilly) reported larger Phase 2 weight loss; petrelintide (Zealand/Roche) emphasizes tolerability and co-formulation. They have not been compared head-to-head.',
      },
      {
        q: 'How much weight do people lose on petrelintide?',
        a: 'In the Phase 2 ZUPREME-1 trial, up to 10.7% mean weight reduction at 42 weeks versus 1.7% on placebo. Population means from a Phase 2 trial, not individual predictions.',
      },
      {
        q: 'Is petrelintide approved?',
        a: 'No — it is investigational and has not completed Phase 3. This page is a research reference, not medical advice.',
      },
    ],
    molecularWeight: 4192,
    molecularFormula: 'C185H305N49O61',
    pubchemCid: 172915807,
    fdaApproved: false,
  },
  {
    slug: 'eloralintide',
    name: 'Eloralintide',
    aliases: ['LY3841136'],
    categories: ['metabolic'],
    shortDescription:
      'Eli Lilly’s once-weekly selective amylin receptor agonist — Phase 2 reported up to 20.1% weight loss at 48 weeks; the tirzepatide combination EloraTZP reached 23.3% in type 2 diabetes.',
    description:
      'Eloralintide (LY3841136, CAS 2883634-40-8) is an investigational once-weekly agonist selective for the amylin-1 receptor, developed by Eli Lilly as a non-incretin obesity therapy and as a partner for tirzepatide. In adults with obesity without diabetes, Phase 2 (Billings et al., Lancet 2025, PMID 41207310, NCT06230523) reported up to 20.1% mean weight reduction at 48 weeks versus 0.4% on placebo. In adults with obesity and type 2 diabetes, the Phase 2b combination with tirzepatide (EloraTZP, NCT06603571) reached 23.3% at the highest dose. The Phase 3 ENLIGHTEN program is ongoing. It is not approved.',
    mechanism:
      'Selective agonism at the human amylin-1 receptor (calcitonin receptor plus RAMP1). In cAMP assays it is about 12-fold more potent at AMY1R (EC50 23.9 pM) than at the calcitonin receptor alone (291 pM) and about 11-fold more potent than at AMY3R (254 pM) → hindbrain satiety signaling and slowed gastric emptying, independent of the GLP-1 receptor.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Amylin pathway', 'Combination metabolic therapy'],
    background: [
      'Eloralintide is a 37-residue, C-terminally amidated analog of human amylin. The native 2–7 disulfide is replaced by a methylene thioacetal, which Lilly reports improves chemical stability. Three non-coded residues sit at positions 11 (ornithine), 15 (α-methyl-phenylalanine) and 22 (N-methyl-asparagine). Lysine 26 carries two γ-glutamate residues and a C20 fatty diacid so the peptide binds albumin; the human half-life after a single subcutaneous dose was 12.9–15.3 days (Briere et al., Molecular Metabolism 2025, PMID 41109426, NCT05295940), which is the basis for once-weekly dosing.',
      'In the same discovery paper, eloralintide preferred human AMY1R over the bare calcitonin receptor and over AMY3R. Cagrilintide, by contrast, activates those receptors with similar potency. In diet-induced obese rats, repeated dosing lowered body weight mainly by fat-mass loss (about 12.3% at the top dose over 13 days) and produced less conditioned taste avoidance than cagrilintide. A single human dose of 4 mg or 12 mg cut weight 2.5% and 4.4% at four weeks, versus a 0.6% gain on placebo, with gastrointestinal events in 2 of 36 treated participants.',
      'The 48-week Phase 2 monotherapy trial (Billings et al., Lancet 2025, NCT06230523) randomized 263 adults with obesity or overweight and at least one weight-related comorbidity, without type 2 diabetes (mean weight 109.1 kg, BMI 39.1). Efficacy-estimand mean weight change was −9.5% at 1 mg, −12.4% at 3 mg, −17.6% at 6 mg, −20.1% at 9 mg, −19.9% on a 6-to-9 mg escalation and −16.4% on a 3-to-6-to-9 mg escalation, versus −0.4% on placebo. The Lancet abstract rounds the same arms to −9%, −12%, −18%, −20%, −20% and −16%. Nausea was 11%, 13%, 64%, 33%, 54% and 25% across those arms versus 14% on placebo; fatigue was 0%, 13%, 29%, 43%, 46% and 21% versus 12%. Slower escalation lowered both the gastrointestinal rate and, at the top step-up, some of the weight loss.',
      'In adults who also had type 2 diabetes, weight loss was smaller. The 48-week Phase 2b trial of eloralintide alone or with tirzepatide (EloraTZP, NCT06603571; Lilly, 30 September 2026, presented at EASD) enrolled 367 adults (mean weight 105.4 kg, baseline A1C 8.1%). Eloralintide alone reached −8.2% (3 mg), −12.3% (6 mg) and −11.1% (9 mg) versus −3.0% on placebo and −14.8% on tirzepatide 15 mg. The combinations were −13.2% (3 mg + tirzepatide 5 mg), −19.4% (6 + 5 mg), −19.9% (6 + 10 mg) and −23.3% (9 + 15 mg). A1C fell 2.9% at the highest combination versus 2.4% on tirzepatide 15 mg and up to 1.4% on eloralintide alone. Discontinuation for adverse events was 10.8–27.0% on the combinations, 0–10.8% on eloralintide, 2.9% on tirzepatide and 16.7% on placebo. Phase 3 for EloraTZP was planned for the fourth quarter of 2026. The monotherapy Phase 3 ENLIGHTEN program began in February 2026; no Phase 3 results have been reported.',
    ],
    keyResearch: [
      'Structure — 37-residue C-terminal amide; Cys2–Cys7 methylene thioacetal instead of a disulfide; ornithine, α-methyl-Phe and N-methyl-Asn; Lys26 acylated with γ-Glu-γ-Glu-C20 diacid (CAS 2883634-40-8).',
      'Selectivity — human AMY1R EC50 23.9 pM versus 291 pM at the calcitonin receptor and 254 pM at AMY3R (Briere et al., Mol Metab 2025, PMID 41109426).',
      'Pharmacokinetics — single-dose half-life 12.9–15.3 days (NCT05295940), supporting once-weekly injection.',
      'Phase 2 monotherapy without diabetes (Billings et al., Lancet 2025, PMID 41207310, NCT06230523) — efficacy estimand −9.5% to −20.1% at 48 weeks versus −0.4% placebo; nausea up to 64% and fatigue up to 46% on the higher fixed doses.',
      'Phase 2b in type 2 diabetes (NCT06603571, reported 30 September 2026) — eloralintide alone up to −12.3%; EloraTZP up to −23.3% and −2.9% A1C at eloralintide 9 mg plus tirzepatide 15 mg, versus −14.8% and −2.4% A1C on tirzepatide 15 mg.',
      'Status — investigational. Phase 3 ENLIGHTEN (monotherapy) began February 2026; Phase 3 for EloraTZP was planned for Q4 2026. No Phase 3 results yet.',
    ],
    faqs: [
      {
        q: 'What is eloralintide?',
        a: 'Eloralintide (LY3841136, CAS 2883634-40-8) is an investigational once-weekly selective amylin-1 receptor agonist from Eli Lilly. It is a 37-residue amylin analog with a thioacetal in place of the native disulfide and a C20 fatty diacid for albumin binding, studied alone and with tirzepatide (EloraTZP).',
      },
      {
        q: 'How much weight do people lose on eloralintide?',
        a: 'In adults with obesity without diabetes (Phase 2, Lancet 2025, NCT06230523), efficacy-estimand mean weight change at 48 weeks was −9.5% (1 mg), −12.4% (3 mg), −17.6% (6 mg) and −20.1% (9 mg), versus −0.4% on placebo. Step-up arms were −19.9% (6 to 9 mg) and −16.4% (3 to 9 mg). In a separate Phase 2b trial in adults who also had type 2 diabetes, eloralintide alone reached −12.3% and the highest tirzepatide combination reached −23.3%. Population means, not individual predictions. Phase 3 results are not yet available.',
      },
      {
        q: 'What are the side effects of eloralintide?',
        a: 'In the Phase 2 monotherapy trial the most common adverse events were nausea and fatigue, and both rose with dose: nausea 11% to 64% and fatigue 0% to 46% across arms, versus 14% and 12% on placebo. Slower dose escalation reduced those rates. In the diabetes combination trial, discontinuation for adverse events was higher on eloralintide plus tirzepatide (10.8–27%) than on either drug alone. This page is a research reference, not medical advice.',
      },
      {
        q: 'Is eloralintide a GLP-1 drug?',
        a: 'No. It acts on amylin receptors, a separate satiety pathway. EloraTZP pairs it with tirzepatide, which does activate the GIP and GLP-1 receptors. The two are given as separate weekly injections in the Phase 2b trial.',
      },
      {
        q: 'How is it different from cagrilintide?',
        a: 'Both are long-acting acylated amylin analogs. Cagrilintide activates amylin and calcitonin receptors with similar potency and is developed with semaglutide as CagriSema. Eloralintide is about 12-fold more potent at the human amylin-1 receptor than at the calcitonin receptor, replaces the disulfide with a thioacetal, and reported larger monotherapy weight loss in its own Phase 2 (up to 20.1% at 48 weeks) than cagrilintide’s Phase 3 monotherapy (~11.8% at 68 weeks). Those trials are not head-to-head.',
      },
      {
        q: 'Is eloralintide approved?',
        a: 'No. Phase 3 monotherapy trials (ENLIGHTEN) began in 2026, and Phase 3 for the tirzepatide combination was planned for late 2026. This page is a research reference, not medical advice.',
      },
    ],
    sequence:
      'γ-Glu-[Cys-Asn-Thr-Ala-Thr-Cys]-Ala-Thr-Gly-Orn-Leu-Ala-Glu-(α-Me)Phe-Leu-Val-Arg-Ser-Ser-Asn-(N-Me)Asn-Phe-Gly-Pro-Lys(γ-Glu-γ-Glu-C20 diacid)-Leu-Pro-Pro-Thr-Glu-Val-Gly-Ser-Asn-Thr-Tyr-NH2',
    molecularWeight: 4526,
    molecularFormula: 'C201H319N49O65S2',
    cas: '2883634-40-8',
    pubchemCid: 175663130,
    fdaApproved: false,
  },
  {
    slug: 'pemvidutide',
    name: 'Pemvidutide',
    aliases: ['ALT-801'],
    categories: ['metabolic'],
    shortDescription:
      'Altimmune’s once-weekly balanced glucagon / GLP-1 dual agonist — developed liver-first, with a Phase 3 MASH trial (PERFORMA) that began in 2026.',
    description:
      'Pemvidutide is an investigational once-weekly peptide that activates the glucagon and GLP-1 receptors in roughly equal measure — a more glucagon-weighted balance than survodutide or mazdutide. Altimmune is developing it primarily for MASH rather than obesity. The Phase 2b IMPACT trial reported MASH resolution without worsening of fibrosis in 52–59% of treated participants at 24 weeks versus 19% on placebo, an effect sustained to 48 weeks, and the Phase 3 PERFORMA trial began in August 2026. It holds FDA Fast Track and Breakthrough Therapy designations for MASH and is not approved.',
    mechanism:
      'Balanced (approximately 1:1) agonism at the glucagon and GLP-1 receptors. The glucagon arm drives hepatic fat oxidation and energy expenditure; the GLP-1 arm supplies appetite and glycemic effects. A proprietary glycolipid side chain slows absorption to blunt peak concentrations.',
    researchAreas: ['MASH', 'Obesity', 'Alcohol use disorder', 'Alcohol-associated liver disease'],
    background: [
      'Glucagon/GLP-1 dual agonists differ in how much glucagon activity they carry. Survodutide and mazdutide lean toward GLP-1; pemvidutide is closer to an even split. More glucagon means more direct action on the liver — the organ richest in glucagon receptors — which is the rationale for developing it as a liver drug first.',
      'It also takes a distinct approach to tolerability. Instead of a conventional fatty-acid chain, the peptide carries a glycolipid surfactant-like moiety (Altimmune’s EuPort domain) intended to slow entry into the bloodstream and flatten the concentration peak, with the aim of allowing dosing without a long titration.',
      'In the Phase 2 MOMENTUM obesity trial, the 2.4 mg dose produced 15.6% mean weight reduction at 48 weeks. In the Phase 2b IMPACT trial in biopsy-confirmed MASH, 59.1% and 52.1% of participants on 1.2 mg and 1.8 mg achieved MASH resolution without worsening of fibrosis at 24 weeks versus 19.1% on placebo; fibrosis improvement did not reach statistical significance at that early timepoint. The 48-week data reported in December 2025 showed the effect was sustained, with adverse-event discontinuations below 2%. The global Phase 3 PERFORMA trial began enrolling in August 2026, testing 1.8 mg and 2.4 mg on biopsy endpoints, with a 52-week readout expected in 2029. Mid-stage trials in alcohol use disorder and alcohol-associated liver disease are also running.',
    ],
    keyResearch: [
      'Balanced glucagon / GLP-1 agonism — roughly 1:1, more glucagon-weighted than survodutide or mazdutide, for direct hepatic effect.',
      'IMPACT (Phase 2b MASH) — MASH resolution without worsening fibrosis in 59.1% (1.2 mg) and 52.1% (1.8 mg) versus 19.1% placebo at 24 weeks; sustained at 48 weeks.',
      'Fibrosis — improvement did not reach statistical significance at 24 weeks; the Phase 3 trial tests it on biopsy at 52 weeks.',
      'MOMENTUM (Phase 2 obesity) — 15.6% mean weight reduction at 48 weeks on 2.4 mg.',
      'Status — Phase 3 PERFORMA (MASH) began August 2026, readout expected 2029; FDA Fast Track and Breakthrough Therapy designations; investigational.',
    ],
    faqs: [
      {
        q: 'What is pemvidutide?',
        a: 'Pemvidutide (ALT-801) is an investigational once-weekly glucagon / GLP-1 dual receptor agonist from Altimmune, developed mainly for MASH (fatty liver disease with inflammation) and also studied in obesity and alcohol-related conditions.',
      },
      {
        q: 'How is pemvidutide different from survodutide and mazdutide?',
        a: 'All three activate the glucagon and GLP-1 receptors, but pemvidutide is closer to a 1:1 balance, giving it relatively more glucagon activity. It also uses a glycolipid side chain to slow absorption. Its lead indication is MASH rather than obesity.',
      },
      {
        q: 'What did the MASH trial show?',
        a: 'In the Phase 2b IMPACT trial, 52–59% of participants on pemvidutide achieved MASH resolution without worsening of fibrosis at 24 weeks versus 19% on placebo, sustained through 48 weeks. Improvement in fibrosis itself was not statistically significant at 24 weeks.',
      },
      {
        q: 'Does pemvidutide cause weight loss?',
        a: 'Yes — the Phase 2 MOMENTUM trial reported 15.6% mean weight reduction at 48 weeks on the 2.4 mg dose. Obesity is not currently its lead development program.',
      },
      {
        q: 'Is pemvidutide approved?',
        a: 'No. It is investigational; the Phase 3 PERFORMA trial in MASH began in August 2026 with a readout expected in 2029. This page is a research reference, not medical advice.',
      },
    ],
    fdaApproved: false,
  },
  {
    slug: 'insulin',
    unlisted: true, // hidden from catalog browse (too pharmacy); kept in data/sitemap/search
    name: 'Insulin (human)',
    aliases: [
      'Recombinant human insulin',
      'rhInsulin',
      'regular insulin',
      'Humulin',
      'Novolin',
    ],
    categories: ['metabolic', 'peptide-hormone'],
    shortDescription:
      'The archetypal protein biologic — a 51-amino-acid two-chain hormone, disulfide-linked, and the first recombinant DNA drug ever marketed.',
    description:
      'Insulin is the hormone that defined the biologic era. It is a small but genuinely complex protein: two peptide chains — an A chain of 21 residues and a B chain of 30 — held together by two interchain disulfide bonds, with a third disulfide looping within the A chain. At ~5.8 kDa it is the smallest hormone in this catalog’s biologic tier, yet it is assembled, folded, and processed exactly like the larger proteins, and it was the molecule that proved recombinant human therapeutics were possible.',
    mechanism:
      'Binds the insulin receptor, a tyrosine kinase, triggering autophosphorylation and the PI3K/AKT cascade that drives GLUT4 translocation and glucose uptake into muscle and fat, suppresses hepatic glucose output, and promotes glycogen, lipid, and protein synthesis.',
    researchAreas: ['Type 1 diabetes', 'Type 2 diabetes', 'Glucose metabolism', 'Anabolic signaling', 'Peptide hormones'],
    background: [
      'Insulin is synthesized in the body as a single chain — preproinsulin → proinsulin — that folds and forms its disulfide bonds before a connecting C-peptide is excised, leaving the mature two-chain hormone. That biosynthetic detail is why early recombinant manufacturing expressed the A and B chains (or proinsulin) in bacteria and then handled folding and disulfide pairing as a controlled step: the chemistry that the body does enzymatically has to be reproduced and verified in a reactor. Get the disulfides wrong and you get a misfolded, inactive — or immunogenic — product.',
      'Its history is foundational twice over. Insulin was discovered in 1921 in Toronto by Banting, Best, Macleod, and Collip, and the patent was famously sold to the university for one dollar on the principle that "insulin belongs to the world." Six decades later, in 1982, recombinant human insulin (Humulin) became the first recombinant-DNA drug ever approved — the proof of concept for the entire modern biologic industry, including most of the engineered peptides elsewhere in this catalog.',
      'And then the American drama. Despite the dollar patent and a century of manufacturing experience, US insulin list prices roughly tripled between 2002 and 2013, pushing some patients to ration a drug they cannot live without — a recurring, deadly access failure that sits uncomfortably against the molecule’s origin story. For a reference that takes provenance and honest pricing seriously, insulin is the clearest case study in the gap between what a medicine costs to make and what it is sold for.',
      'Insulin is also widely misunderstood at the edges: it is occasionally misused in bodybuilding for its anabolic effects, where dosing errors cause life-threatening hypoglycemia, and the modern GLP-1 era has shifted public perception of what "diabetes medicine" even means. It remains, first and foremost, essential replacement therapy for type 1 diabetes and an important tool in advanced type 2.',
    ],
    keyResearch: [
      'Type 1 diabetes — life-sustaining replacement therapy; the body produces no insulin without it.',
      'Type 2 diabetes — used when oral agents and incretins no longer maintain glycemic control.',
      'Insulin-receptor signaling — the PI3K/AKT and MAPK pathways that make it a central anabolic and metabolic hormone.',
      'Analog engineering — rapid-acting (lispro, aspart) and long-acting (glargine, detemir) analogs re-engineer the sequence/formulation to reshape the absorption curve.',
      'First recombinant drug — Humulin (1982) established recombinant human protein manufacturing.',
      'Hypoglycemia risk — narrow therapeutic margin; misuse outside medical supervision is dangerous.',
    ],
    faqs: [
      {
        q: 'What is human insulin?',
        a: 'A 51-amino-acid protein hormone made of two disulfide-linked chains that lowers blood glucose by driving its uptake into cells. Recombinant human insulin is produced in engineered bacteria or yeast and was the first recombinant-DNA drug approved (1982).',
      },
      {
        q: 'Why is insulin considered a biologic and not just a peptide?',
        a: 'It is a folded, multi-chain protein whose activity depends on correct disulfide pairing, and it is produced in living cells. Its manufacturing and quality control are protein-grade, not the solid-phase synthesis used for short research peptides.',
      },
      {
        q: 'Why is insulin so expensive in the US if the patent was sold for a dollar?',
        a: 'The original patent was sold for $1, but modern insulin products, manufacturing, and the US pricing system are separate from that history. List prices rose sharply in the 2000s–2010s, a widely documented access problem.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No. This is a research and educational reference. Insulin has a narrow safety margin and is a prescription medicine; nothing here is dosing guidance.',
      },
    ],
    sequence:
      'A chain: GIVEQCCTSICSLYQLENYCN | B chain: FVNQHLCGSHLVEALYLVCGERGFFYTPKT',
    molecularWeight: 5808,
    molecularFormula: 'C257H383N65O77S6',
    cas: '11061-68-0',
    pubchemCid: 118984375,
    fdaApproved: true,
    storage:
      'Unopened insulin is refrigerated (2–8 °C); in-use vials/pens are typically kept at room temperature for a limited number of days per the product label. It must not be frozen — freezing denatures the protein and destroys activity — and should be protected from heat and direct light.',
    handling:
      'As a folded protein it is sensitive to heat, freezing, and agitation, which can cause aggregation (visible as clumping or frosting) and loss of potency. Aggregated insulin should never be used.',
    synthesisNotes:
      'Recombinant human insulin is expressed in E. coli or yeast — historically as separate A and B chains or as proinsulin — then folded, disulfide-paired, and (for the proinsulin route) enzymatically processed to remove C-peptide. Release testing is protein-specific: identity by peptide mapping and mass spectrometry, correct disulfide connectivity, potency by bioassay, plus host-cell-protein and endotoxin limits. This is biologic manufacturing, not peptide synthesis.',
  },
  {
    slug: 'glucagon',
    unlisted: true, // hidden from catalog browse (too big-brain); kept in data/sitemap/search
    name: 'Glucagon',
    aliases: ['GlucaGen', 'Baqsimi', 'Gvoke'],
    categories: ['metabolic', 'peptide-hormone'],
    shortDescription:
      'Insulin’s counter-hormone — a 29-amino-acid peptide that raises blood glucose, the emergency rescue for severe lows, and the "G" in the new triple agonists.',
    description:
      'Glucagon is the metabolic mirror image of insulin. Released by the pancreatic alpha cells when blood sugar falls, this 29-amino-acid peptide tells the liver to break down glycogen and make new glucose, pushing blood sugar back up. It is the body’s primary defense against hypoglycemia, the basis of emergency rescue products, and — in a development that has put it back at the center of metabolic drug design — one of the three receptors the newest weight-loss agonists deliberately engage.',
    mechanism:
      'Binds the glucagon receptor on hepatocytes, raising cAMP and driving glycogenolysis and gluconeogenesis to increase blood glucose. It opposes insulin in the moment-to-moment regulation of blood sugar.',
    researchAreas: ['Severe hypoglycemia', 'Glucose counter-regulation', 'Triple-agonist metabolic drugs', 'Peptide hormones'],
    background: [
      'Glucagon and insulin are a push-pull pair: insulin lowers blood glucose, glucagon raises it, and health depends on their balance. When blood sugar drops dangerously — most often in insulin-treated diabetes — glucagon is the rescue, which is why it is sold as emergency kits: the classic reconstituted injection (GlucaGen), a nasal powder (Baqsimi, 2019), and a ready-to-use autoinjector (Gvoke). It is also used in radiology and endoscopy to relax smooth muscle.',
      'As a molecule it is a 29-residue peptide derived from the same precursor (preproglucagon) that gives rise to GLP-1 and GLP-2 — a family relationship that matters more than it first appears. For decades glucagon was framed only as the hormone you suppress in diabetes. The reframing came from drug design: adding glucagon-receptor agonism to incretin drugs increases energy expenditure and fat mobilization, and the glucagon receptor is the "G" in the GIP/GLP-1/glucagon triple agonists (such as retatrutide) now posting the largest weight-loss numbers in trials.',
      'That is the forward-looking turn — the same hormone that, unopposed, worsens diabetic hyperglycemia becomes, when balanced against incretin signaling, a lever for greater fat loss and metabolic rate. It is a clean example of how a "bad" hormone in one context is a deliberate design ingredient in another.',
    ],
    keyResearch: [
      'Severe hypoglycemia rescue — the approved use; raises blood glucose fast via hepatic glycogenolysis.',
      'Insulin counter-regulation — the opposing arm of moment-to-moment glucose control.',
      'Triple-agonist drugs — glucagon-receptor agonism is the "G" in GIP/GLP-1/glucagon agonists studied for large weight loss.',
      'Procedural use — relaxes GI smooth muscle for imaging and endoscopy.',
      'Preproglucagon family — shares a precursor with GLP-1 and GLP-2.',
    ],
    faqs: [
      {
        q: 'What does glucagon do?',
        a: 'Glucagon raises blood sugar — it is the counter-hormone to insulin. The pancreas releases it when glucose falls, signaling the liver to release stored glucose. As a drug it is the emergency rescue for severe hypoglycemia.',
      },
      {
        q: 'Why is glucagon in weight-loss drugs?',
        a: 'Glucagon-receptor agonism increases energy expenditure and fat mobilization. It is the "G" in the GIP/GLP-1/glucagon triple agonists (like retatrutide) that show the largest weight-loss effects in trials.',
      },
      {
        q: 'How is it related to GLP-1?',
        a: 'Both come from the same precursor protein, preproglucagon. Glucagon raises blood sugar; GLP-1 lowers it and curbs appetite — different products of one parent molecule.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'HSQGTFTSDYSKYLDSRRAQDFVQWLMNT',
    pubchemCid: 16132283,
    molecularWeight: 3482.8,
    molecularFormula: 'C153H225N43O49S',
    cas: '16941-32-5',
    fdaApproved: true,
    storage:
      'Older glucagon kits are stored as lyophilized powder + diluent and reconstituted immediately before use; ready-to-use and nasal products follow their own label storage. The peptide is unstable in solution and is not kept reconstituted.',
    handling:
      'Reconstituted glucagon should be used promptly — it can aggregate/fibrillate in solution. Emergency products are designed for immediate single use.',
    synthesisNotes:
      'Glucagon is a 29-residue peptide produced by chemical synthesis or recombinant expression. It is prone to aggregation and fibrillation in aqueous solution, which is why traditional products are lyophilized and reconstituted at the point of use, and why newer formulations engineered for ready-to-use stability were a meaningful advance.',
  },
  {
    slug: 'bpc-157',
    name: 'BPC-157',
    aliases: ['Body Protective Compound 157', 'PL 14736'],
    categories: ['healing-repair'],
    shortDescription: 'Synthetic gastric pentadecapeptide investigated in cell and rodent models of tendon, ligament, and GI injury. Research use only.',
    description:
      'BPC-157 is a 15-amino-acid sequence derived from a protective protein found in human gastric juice. Preclinical work suggests pro-angiogenic and cytoprotective activity across tendon, ligament, muscle, and GI tissue.',
    mechanism: 'Reported in endothelial-cell and rodent studies to activate and up-regulate VEGFR2 with downstream Akt–eNOS signaling (PMID 27847966), and to drive tendon-fibroblast migration via FAK–paxillin (PMID 21030672). Proposed, not established in humans.',
    researchAreas: ['Tendinopathy', 'Wound healing', 'IBD models'],
    background: [
      'BPC-157 (Body Protective Compound-157) is a synthetic 15-amino-acid sequence derived from a protective protein identified in human gastric juice. It is studied as a cytoprotective and pro-angiogenic agent, with most of the interest centered on connective-tissue and gastrointestinal repair.',
      'Essentially all of the evidence is preclinical — cell cultures and rodent models — and BPC-157 is not approved by the FDA for any use. It is widely discussed in the tissue-repair literature but lacks the controlled human trials that characterize approved peptides, so model choice and endpoint definition are central caveats.',
    ],
    keyResearch: [
      'Angiogenesis mechanism — BPC-157 activated and up-regulated VEGFR2 with downstream Akt–eNOS signaling in endothelial cells, and increased vessel formation in a rat hind-limb ischemia model (Hsieh et al., J Mol Med 2017, PMID 27847966). Preclinical.',
      'Nitric-oxide and growth-factor framing — the originating Zagreb (Sikiric) group reviews its NO and angiogenic growth-factor work across GI, tendon, ligament, muscle and bone models (Seiwerth et al., Curr Pharm Des 2018, PMID 29998800). Preclinical, and largely from one group.',
      'Tendon models — faster healing of transected rat Achilles tendon (Staresinic et al., J Orthop Res 2003, PMID 14554208); tendon-fibroblast outgrowth, survival under oxidative stress, and migration via FAK–paxillin, from an independent Taiwanese group (Chang et al., J Appl Physiol 2011, PMID 21030672). Preclinical.',
      'Mechanistic contrast with TB-500 — BPC-157 work centers on angiogenesis and NO signaling, TB-500 work on actin regulation. They are separate research questions, and nothing here is guidance on combining them.',
      'Human data — a 2026 systematic review found three uncontrolled human reports (n=30 total: retrospective knee injections, retrospective intravesical use, a two-person intravenous safety pilot), judged poor quality with very-low certainty of evidence (Poolton et al., Acta Orthop Belg 2026, PMID 42885452). There are no controlled human trials, and BPC-157 is not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is the amino acid sequence of BPC-157?',
        a: 'GEPPPGKPADDAGLV, a linear chain of 15 residues: Gly-Glu-Pro-Pro-Pro-Gly-Lys-Pro-Ala-Asp-Asp-Ala-Gly-Leu-Val. The PubChem record has a free amine at the start and a free acid at the end.',
      },
      {
        q: 'What are the molecular weight and formula of BPC-157?',
        a: 'The free peptide has the formula C62H98N16O22 and an average molecular weight of 1,419.5 g/mol (PubChem CID 9941957). An acetate salt weighs more, so check which form a certificate of analysis reports.',
      },
      {
        q: 'How many human studies of BPC-157 are there?',
        a: 'A 2026 systematic review found three, with 30 participants in total and no control groups (PMID 42885452). The trials listed on this page are registrations, not results.',
      },
      {
        q: 'Is BPC-157 FDA approved?',
        a: 'No. BPC-157 is not approved for any medical use. The specification table shows its current compounding status and the source.',
      },
    ],
    molecularWeight: 1419.5,
    sequence: 'GEPPPGKPADDAGLV',
    synthesisNotes:
      'At 15 residues BPC-157 is a comparatively short synthesis, which makes it cheap to produce — and cheap to fake. The short, low-cost sequence is exactly why the market is flooded with under-characterized material; a batch-specific certificate of analysis is the only way to tell real from filler.',
    storage:
      'Lyophilized: store frozen and protected from light for long-term stability. Reconstituted: refrigerate at 2–8 °C, protected from light.',
    handling:
      'Reconstitute gently and avoid shaking; protect from heat, light, and repeated freeze–thaw.',
  },
  {
    slug: 'tb-500',
    name: 'TB-500',
    aliases: ['Thymosin Beta-4 fragment'],
    categories: ['healing-repair'],
    shortDescription:
      'The seven-residue actin motif of thymosin β4 (LKKTETQ) — the fragment sold as a stand-in for the full 43-residue protein.',
    description:
      'TB-500 is residues 17–23 of thymosin β4, the LKKTETQ motif that contacts G-actin. It is studied as a shorter, easier-to-make piece of the parent protein’s cell-migration activity. Most of the wound, cardiac, and dermal literature was done with full-length thymosin β4, so results on the fragment should be read as a subset of that record.',
    mechanism:
      'Reproduces the actin-binding motif of thymosin β4. It does not carry the N-terminal Ac-SDKP fragment, so the anti-fibrotic NF-κB story belongs to the parent protein, not to this heptapeptide.',
    researchAreas: ['Wound healing', 'Cardiac repair models', 'Hair growth'],
    background: [
      'TB-500 is not a nickname for thymosin β4. It is the heptapeptide LKKTETQ, residues 17–23, the stretch that sits on monomeric actin. Full-length thymosin β4 is 43 residues, N-terminally acetylated, and also releases Ac-SDKP — a tetrapeptide with its own anti-fibrotic literature. Buying or citing “TB-500” and meaning the whole protein mixes two molecules.',
      'The fragment is preclinical, not FDA-approved, and prohibited in sport. Endothelial migration, wound closure, and cardiac models are the usual contexts, and a large share of those papers dosed thymosin β4 itself.',
    ],
    keyResearch: [
      'Actin regulation — corresponds to the actin-binding motif of thymosin β4; promotes G-actin sequestration and the polymerization / depolymerization cycle that mobilizes cells to injury sites.',
      'Angiogenesis & re-epithelialization — thymosin β4 research reports accelerated wound closure in rodent full-thickness models, with increased collagen deposition and new-vessel growth.',
      'Cardiac & dermal repair — investigated in myocardial-injury and dermal wound models, and explored in hair-follicle biology.',
      'Mechanistic contrast with BPC-157 — TB-500 work centers on actin regulation, BPC-157 work on angiogenesis and NO signaling. They are separate research questions, not guidance on combining them.',
      'Evidence quality — much of the data derives from thymosin β4 rather than the TB-500 fragment specifically; preclinical, not FDA-approved, and prohibited by WADA.',
    ],
    faqs: [
      {
        q: 'What is TB-500?',
        a: 'TB-500 is a synthetic peptide based on the actin-binding region of thymosin β4, studied in preclinical models for cell migration and tissue repair.',
      },
      {
        q: 'How is TB-500 related to thymosin β4?',
        a: 'TB-500 is residues 17–23 (LKKTETQ), the actin-binding motif. Thymosin β4 is the 43-residue parent. The fragment does not include Ac-SDKP, the N-terminal tetrapeptide tied to the anti-fibrotic literature.',
      },
      {
        q: 'Is TB-500 approved or allowed in sport?',
        a: 'No — it is not FDA-approved and is prohibited by the World Anti-Doping Agency. This page is a research and educational reference.',
      },
      {
        q: 'What is TB-500 studied for?',
        a: 'Research contexts include wound healing, angiogenesis, cardiac repair, and hair-follicle biology, primarily in animal and cell models.',
      },
    ],
    sequence: 'LKKTETQ',
    storage:
      'Lyophilized: store frozen and protected from light for long-term stability. Reconstituted: refrigerate at 2–8 °C, protected from light.',
    handling:
      'Reconstitute gently and avoid shaking; protect from heat, light, and repeated freeze–thaw.',
  },
  {
    slug: 'thymosin-beta-4',
    name: 'Thymosin β4',
    aliases: ['Tβ4', 'TMSB4X', 'thymosin beta-4'],
    categories: ['healing-repair', 'immune'],
    shortDescription:
      'A 43-residue actin buffer. It holds G-actin so cells can move, and its first four residues become the anti-fibrotic peptide Ac-SDKP.',
    description:
      'Thymosin β4 is the main G-actin sequestering peptide in platelets and most other cells. One molecule binds one actin monomer and keeps it out of filaments until the cell needs to crawl, close a wound, or build a vessel. A second, chemically separate activity sits at the N-terminus: prolyl oligopeptidase clips off Ac-SDKP, a tetrapeptide studied for NF-κB and fibrosis. The research peptide TB-500 is only residues 17–23.',
    mechanism:
      '1:1 sequestration of G-actin through the LKKTETQ motif (residues 17–23), which sets the monomer pool available for filament assembly. Separately, N-terminal cleavage yields Ac-SDKP, studied as an inhibitor of NF-κB-linked inflammatory and fibrotic signaling.',
    researchAreas: ['Wound closure', 'Cardiac repair models', 'Corneal repair', 'Fibrosis (Ac-SDKP)'],
    background: [
      'Thymosin β4 was isolated from thymus extract and later found in far higher amounts in platelets. The protein is short — 43 residues, N-acetylated, no disulfides — and its job in the cell is bookkeeping: it is the largest buffer of monomeric actin. When a cell needs to move, that buffer is the supply of subunits for new filament.',
      'The healing literature treats two molecules as one. Full-length Tβ4 is what most rodent wound, corneal, and myocardial papers actually dosed. Ac-SDKP is the clipped N-terminus and has its own cardiac and renal fibrosis papers. TB-500 is a synthetic heptapeptide of the actin motif and does not carry Ac-SDKP. Phase 1 and Phase 2 wound studies exist for Tβ4; it is not FDA-approved.',
    ],
    keyResearch: [
      'Actin buffer — binds G-actin about 1:1 through residues 17–23 (LKKTETQ) and is the dominant sequestering peptide in platelets.',
      'Two products, two literatures — the intact chain is the migration story; Ac-SDKP (residues 1–4) is the anti-fibrotic story. They should not be cited as the same result.',
      'Wound and cornea — dermal and corneal models report faster re-epithelialization; early human wound trials exist and remain small.',
      'Heart — myocardial injury models and a separate Ac-SDKP fibrosis literature. Neither is an approved cardiac therapy.',
      'TB-500 is the motif only — residues 17–23. Papers that dosed the 43-mer do not automatically transfer to the fragment.',
    ],
    faqs: [
      {
        q: 'What does thymosin β4 do?',
        a: 'It binds monomeric actin and holds a pool of subunits the cell can polymerize when it needs to move. That is the core of the wound-closure and angiogenesis research.',
      },
      {
        q: 'How is it different from TB-500?',
        a: 'TB-500 is residues 17–23, the actin-binding motif LKKTETQ. Thymosin β4 is the full 43-residue chain and also the source of Ac-SDKP. The fragment does not include that tetrapeptide.',
      },
      {
        q: 'How is it different from thymosin α1?',
        a: 'They share a name and little else. Thymosin α1 is a 28-residue thymic peptide studied for T-cell responses. Thymosin β4 is an actin buffer studied for cell migration and repair.',
      },
      {
        q: 'Is thymosin β4 FDA-approved?',
        a: 'No. Published work includes preclinical models and early wound trials. This page is a research reference.',
      },
    ],
    sequence: 'SDKPDMAEIEKFDKSKLKKTETQEKNPLPSKETIEQEKQAGES',
    uniprotId: 'P62328',
    cas: '77591-33-4',
    pubchemCid: 16132341,
    molecularWeight: 4963.5,
    molecularFormula: 'C212H350N56O78S',
    synthesisNotes:
      'Forty-three linear residues, N-terminally acetylated, no disulfides and no unnatural amino acids. Length is the problem: each extra cycle adds deletion sequences that preparative HPLC has to clear. Lots sold as “TB-500” are often this full chain or the heptapeptide — the certificate should state which sequence was made.',
    storage:
      'Lyophilized: frozen, dry, and protected from light. Reconstituted: 2–8 °C and used within weeks.',
    handling:
      'Reconstitute without vigorous shaking. The N-acetyl group is part of the endogenous molecule; a non-acetylated lot is a different substance.',
  },
  {
    slug: 'b7-33',
    name: 'B7-33',
    pubchemCid: 162662592,
    molecularFormula: 'C131H229N41O36S',
    molecularWeight: 2986.5,
    aliases: ['Single-chain relaxin', 'relaxin B7-33'],
    categories: ['healing-repair'],
    shortDescription:
      'A 27-residue single-chain relaxin-2 analog and selective RXFP1 agonist — a simplified relaxin mimetic studied for anti-fibrotic effects.',
    description:
      'B7-33 is a single-chain peptide derived from the B-chain of human relaxin-2, the hormone best known for remodeling connective tissue in pregnancy. Native relaxin is a complex two-chain, disulfide-linked hormone that is hard to make; B7-33 strips it down to a single 27-residue chain that still activates relaxin’s main receptor, RXFP1. Its research interest is anti-fibrotic: like relaxin, it has reduced or reversed scarring (fibrosis) in preclinical heart and lung models, but as a far simpler, more manufacturable molecule.',
    mechanism:
      'Functionally selective agonist of the relaxin receptor RXFP1 — signaling (in part via RXFP1–angiotensin II type-2 receptor heterodimers) toward pERK1/2 and the collagen-degrading enzyme MMP-2, driving anti-fibrotic remodeling.',
    researchAreas: ['Fibrosis', 'Cardiac repair', 'Pulmonary fibrosis', 'Tissue remodeling'],
    background: [
      'B7-33 is an exercise in simplification. Human relaxin-2 is a powerful anti-fibrotic hormone, but it is a two-chain, disulfide-linked protein — expensive and difficult to produce, which has long limited its therapeutic use. Researchers at the Florey Institute engineered B7-33 as a minimal single-chain version: a 27-residue peptide based on relaxin’s B-chain that dispenses with the second chain while still switching on the relaxin receptor RXFP1.',
      'What makes it notable is that the simplification did not cost the biology. In preclinical rodent models of heart and lung disease, B7-33 prevented or reversed fibrosis with potency similar to native relaxin, apparently through a functionally selective signal (via RXFP1–AT2 receptor complexes) that favors the collagen-degrading enzyme MMP-2. That combination — relaxin-like anti-fibrotic activity in a small, synthesizable peptide — is why it draws interest as a research compound. It is not FDA-approved.',
    ],
    keyResearch: [
      'Single-chain relaxin mimetic — a 27-residue analog of the relaxin-2 B-chain that activates RXFP1 without relaxin’s two-chain, disulfide-linked architecture.',
      'Anti-fibrotic — prevented or reversed fibrosis in preclinical heart and lung models with potency similar to native relaxin.',
      'Functionally selective signaling — proposed to act via RXFP1–angiotensin II type-2 receptor heterodimers toward pERK1/2 and MMP-2 (collagen degradation).',
      'Manufacturability — a small synthetic peptide, far simpler to make than the native two-chain hormone.',
      'Investigational — a research compound; not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is B7-33?',
        a: 'B7-33 is a 27-residue single-chain analog of the relaxin-2 B-chain that activates the relaxin receptor RXFP1, studied as a simplified, anti-fibrotic relaxin mimetic.',
      },
      {
        q: 'How is it different from natural relaxin?',
        a: 'Native relaxin-2 is a two-chain, disulfide-linked protein that is hard to make; B7-33 is a single 27-residue chain that still activates RXFP1, so it is far simpler to synthesize.',
      },
      {
        q: 'What is it studied for?',
        a: 'Chiefly fibrosis — it reduced or reversed scarring in preclinical heart and lung models — along with broader tissue-remodeling research.',
      },
      {
        q: 'Is B7-33 approved?',
        a: 'No — it is an investigational research compound, not FDA-approved. This page is a research and educational reference.',
      },
    ],
    cas: '1818415-56-3',
    // Parent hormone relaxin-2 (H2). B7-33 is a synthetic single-chain analog of
    // the relaxin-2 B-chain, not itself a UniProt entry.
    uniprotId: 'P04090',
  },
  {
    slug: 'ghk-cu',
    name: 'GHK-Cu',
    aliases: ['Copper Peptide', 'Tripeptide-1 Copper', 'Copper Tripeptide-1'],
    categories: ['cosmetic', 'healing-repair'],
    shortDescription: 'Endogenous copper-binding tripeptide widely studied in skin and hair biology.',
    description:
      'GHK-Cu is the copper complex of the tripeptide glycyl-L-histidyl-L-lysine, an endogenous fragment first isolated from human plasma. Reported to modulate ECM remodeling, fibroblast activity, and antioxidant defense.',
    mechanism: 'Copper delivery, ECM gene modulation, antioxidant pathway activation.',
    researchAreas: ['Skin aging', 'Hair follicle biology', 'Wound healing'],
    background: [
      'GHK-Cu is the copper(II) complex of glycyl-L-histidyl-L-lysine (GHK), a tripeptide first isolated from human plasma in 1973. The free GHK sequence binds copper with high affinity, and the resulting complex is generally regarded as the biologically active species. Plasma GHK is highest in early adulthood and declines with age, which has motivated long-standing interest in its role in tissue maintenance and repair.',
      'Because copper is a cofactor for enzymes involved in extracellular-matrix (ECM) remodeling and antioxidant defense, much of the research framing treats GHK-Cu as a signaling and copper-delivery molecule rather than a simple nutrient source. It is one of the most extensively studied "copper peptides" in the dermatologic and wound-healing literature and is widely used as a topical cosmetic ingredient under the INCI name Copper Tripeptide-1.',
    ],
    keyResearch: [
      'Extracellular-matrix remodeling — studied for effects on collagen, elastin, glycosaminoglycan, and decorin synthesis in dermal fibroblast models.',
      'Wound healing & angiogenesis — investigated for fibroblast activation and new-vessel formation in tissue-repair models.',
      'Antioxidant & anti-inflammatory signaling — reported to modulate oxidative-stress and inflammatory pathways.',
      'Hair-follicle biology — examined for effects on follicle size and the growth (anagen) phase.',
      'Gene expression — a widely cited transcriptomic analysis (originating from Loren Pickart\'s work) reported GHK can shift the expression of a large set of human genes, often framed as a move toward a more youthful profile.',
      'Compared to other copper / collagen peptides — GHK-Cu is the most-studied for skin remodeling; AHK-Cu is oriented toward the hair follicle, while Matrixyl (palmitoyl pentapeptide-4) stimulates collagen via matrikine signaling and contains no copper.',
    ],
    faqs: [
      {
        q: 'What is GHK-Cu?',
        a: 'GHK-Cu is the copper complex of the naturally occurring tripeptide glycyl-L-histidyl-L-lysine (GHK), first isolated from human plasma. The copper-bound form is considered the active species in most research.',
      },
      {
        q: 'What is GHK-Cu studied for?',
        a: 'Research focuses on skin remodeling (collagen and elastin), wound healing and angiogenesis, antioxidant and anti-inflammatory signaling, and hair-follicle biology. It is a reference compound in the "copper peptide" literature.',
      },
      {
        q: 'Why does it contain copper?',
        a: 'The GHK tripeptide binds copper(II) with high affinity, and copper is a cofactor for matrix-remodeling and antioxidant enzymes — so the complex is studied as both a signaling molecule and a copper-delivery vehicle.',
      },
      {
        q: 'Is GHK-Cu the same as the copper peptides used in skincare?',
        a: 'Yes — cosmetic "copper peptide" ingredients are typically GHK-Cu (INCI name Copper Tripeptide-1), applied topically. This page is a research and educational reference, not a product or usage recommendation.',
      },
    ],
    sequence: 'GHK',
    // GHK-Cu is the copper(II) complex C14H22CuN6O4 (~401.9 Da). The bare GHK
    // tripeptide is ~340.4 Da — do not use that here; this entry is the complex.
    molecularWeight: 401.91,
    molecularFormula: 'C14H22CuN6O4',
    cas: '89030-95-5',
    storage:
      'Lyophilized: store frozen and protected from light. Reconstituted: refrigerate at 2–8 °C and keep dark; copper complexes are light- and oxidation-sensitive.',
    handling:
      'Reconstitute gently; protect from light and air, since the copper(II) complex is prone to oxidation. The characteristic blue color indicates copper binding but is not a substitute for assay.',
  },
  {
    slug: 'ahk-cu',
    name: 'AHK-Cu',
    aliases: ['Copper Tripeptide AHK', 'Ala-His-Lys Copper'],
    categories: ['cosmetic'],
    shortDescription: 'Copper-binding tripeptide (Ala-His-Lys) studied for hair-follicle stimulation and dermal repair.',
    description:
      'AHK-Cu is the copper complex of the tripeptide alanyl-L-histidyl-L-lysine, structurally related to GHK-Cu but studied primarily in hair-follicle biology rather than facial-skin remodeling.',
    mechanism: 'Copper delivery with VEGF upregulation and anti-apoptotic signaling in dermal papilla cells.',
    researchAreas: ['Hair growth', 'Dermal repair'],
    background: [
      'AHK-Cu is the copper(II) complex of the tripeptide alanyl-L-histidyl-L-lysine (AHK). It shares the histidine–lysine copper-binding motif of the better-known GHK-Cu but differs at the first residue (alanine in place of glycine), and the research interest is oriented toward the hair follicle rather than facial skin.',
      'Like other copper peptides it is studied as both a copper-delivery vehicle and a signaling molecule. The evidence base is preclinical — cell and ex-vivo follicle models — and it is used as a cosmetic ingredient rather than an approved drug.',
    ],
    keyResearch: [
      'Dermal papilla cells — studied for stimulating proliferation and reducing apoptosis (raised Bcl-2/Bax ratio, lower cleaved caspase-3 / PARP) in DPCs (Pyo & Yoo et al., 2007).',
      'Hair-follicle elongation — promotes elongation of human hair follicles ex vivo in preclinical work.',
      'Angiogenesis — upregulates VEGF and stimulates dermal fibroblast proliferation while reducing TGF-β1 secretion.',
      'Compared to GHK-Cu — the same copper-binding chemistry but oriented toward the follicle, where GHK-Cu is the reference compound for facial-skin remodeling.',
      'Preclinical / cosmetic — not FDA-approved as a drug.',
    ],
    faqs: [
      {
        q: 'What is AHK-Cu?',
        a: 'AHK-Cu is the copper complex of the tripeptide alanyl-histidyl-lysine, a copper peptide studied primarily for hair-follicle stimulation and dermal repair.',
      },
      {
        q: 'How does AHK-Cu differ from GHK-Cu?',
        a: 'They share the same histidine–lysine copper-binding motif but differ at the first residue. GHK-Cu is the reference compound for facial-skin remodeling; AHK-Cu research is oriented toward the hair follicle.',
      },
      {
        q: 'What is it studied for?',
        a: 'Dermal-papilla-cell proliferation, hair-follicle elongation, and angiogenesis (VEGF) — mostly in cell and ex-vivo models. It is used as a cosmetic ingredient, not an approved drug.',
      },
      {
        q: 'Is AHK-Cu FDA-approved?',
        a: 'No. It is a research and cosmetic compound, not an approved drug. This page is a research and educational reference.',
      },
    ],
    sequence: 'AHK',
    // AHK-Cu is the copper(II) complex of Ala-His-Lys. Represented as the neutral
    // complex C15H24CuN6O4 (~415.9 Da), matching how GHK-Cu is handled here (the
    // bare tripeptide is ~354 Da — not used). PubChem indexes AHK-Cu as the
    // monohydrochloride: CID 168431292, C15H24ClCuN6O4-, 451.4 Da.
    molecularWeight: 415.9,
    molecularFormula: 'C15H24CuN6O4',
    cas: '682809-81-0',
    pubchemCid: 168431292,
    storage:
      'Lyophilized: store frozen and protected from light. Reconstituted: refrigerate at 2–8 °C and keep dark; copper complexes are light- and oxidation-sensitive.',
    handling:
      'Reconstitute gently; protect from light and air, since the copper(II) complex is prone to oxidation.',
  },
  {
    slug: 'matrixyl',
    unlisted: true, // hidden from catalog browse (too niche cosmetic); kept in data/sitemap/search
    name: 'Matrixyl (Palmitoyl Pentapeptide-4)',
    aliases: ['Palmitoyl Pentapeptide-4', 'Pal-KTTKS', 'Matrixyl'],
    categories: ['cosmetic'],
    shortDescription: 'Palmitoylated matrikine peptide that signals fibroblasts to synthesize collagen — contains no copper.',
    description:
      'Matrixyl is palmitoyl pentapeptide-4 (Pal-KTTKS), a lipidated peptide whose KTTKS core is a fragment of type-I procollagen. Rather than delivering copper, it acts as a matrikine signal that stimulates extracellular-matrix synthesis.',
    mechanism: 'Matrikine signaling — mimics a procollagen-I fragment to upregulate collagen and fibronectin synthesis.',
    researchAreas: ['Skin aging', 'Collagen synthesis'],
    background: [
      'Matrixyl is the trade name for palmitoyl pentapeptide-4, a five-amino-acid sequence (KTTKS) joined to a palmitic-acid chain that improves skin penetration. The KTTKS sequence is a fragment naturally cleaved from the C-terminal propeptide of type-I procollagen during collagen assembly.',
      'The body uses that fragment as a feedback signal — a "matrikine" — telling fibroblasts to keep producing matrix. Matrixyl exploits this: it is studied not as a copper peptide but as a signaling molecule that drives collagen synthesis, and it is one of the better-evidenced cosmetic peptide ingredients.',
    ],
    keyResearch: [
      'Matrikine signaling — the KTTKS core mimics a procollagen-I breakdown fragment, signaling fibroblasts to upregulate collagen I, collagen IV, and fibronectin.',
      'Clinical cosmetic data — a 12-week split-face randomized controlled trial (Robinson et al., 2005) reported improvements in wrinkle depth and skin roughness at low concentration.',
      'Palmitoylation — the lipid chain improves penetration of the otherwise hydrophilic peptide through the stratum corneum.',
      'Compared to copper peptides — unlike GHK-Cu or AHK-Cu, Matrixyl contains no copper and works purely by signaling, not metal delivery.',
      'Cosmetic ingredient — topical use; not a drug.',
    ],
    faqs: [
      {
        q: 'What is Matrixyl?',
        a: 'Matrixyl is palmitoyl pentapeptide-4 (Pal-KTTKS), a lipidated peptide whose KTTKS core is a procollagen-I fragment that signals fibroblasts to produce collagen. It is a widely used cosmetic ingredient.',
      },
      {
        q: 'Is Matrixyl a copper peptide?',
        a: 'No. Unlike GHK-Cu and AHK-Cu, Matrixyl contains no copper. It works as a matrikine signal, not by delivering a metal.',
      },
      {
        q: 'What is the evidence for Matrixyl?',
        a: 'A 12-week split-face randomized controlled trial (Robinson et al., 2005) reported improvements in wrinkle depth and skin roughness, making it one of the better-evidenced cosmetic peptides.',
      },
      {
        q: 'How does it work?',
        a: 'Its KTTKS sequence mimics a collagen-breakdown fragment, signaling fibroblasts to upregulate collagen I, collagen IV, and fibronectin synthesis.',
      },
    ],
    sequence: 'KTTKS',
    molecularWeight: 802.1,
    molecularFormula: 'C39H75N7O10',
    cas: '214047-00-4',
    pubchemCid: 9897237,
    storage:
      'Store the lyophilized peptide frozen and protected from light; in cosmetic formulation, follow the product’s stability guidance.',
    handling:
      'Palmitoylation makes it amphiphilic — disperse carefully in formulation. Protect from heat and light.',
  },
  {
    slug: 'argireline',
    name: 'Argireline',
    aliases: ['Acetyl Hexapeptide-8', 'Acetyl Hexapeptide-3', 'Ac-EEMQRR-NH2'],
    categories: ['cosmetic'],
    shortDescription:
      'A topical "neurocosmetic" hexapeptide that mimics SNAP-25 to soften expression wrinkles — often called topical Botox.',
    description:
      'Argireline (acetyl hexapeptide-8) is a synthetic hexapeptide widely used in anti-aging cosmetics. It mimics the N-terminal end of SNAP-25, a protein in the SNARE complex that nerve endings use to release the signals that make facial muscles contract. By competing in that complex, Argireline is proposed to reduce the muscle contractions behind expression lines — the reason it is marketed as a topical, needle-free alternative to botulinum toxin.',
    mechanism:
      'Mimics the N-terminus of SNAP-25, competitively interfering with SNARE-complex assembly and reducing neurotransmitter release at the neuromuscular junction — dampening the muscle contractions that form expression wrinkles.',
    researchAreas: ['Topical anti-aging', 'Expression-line reduction', 'Cosmetic formulation'],
    background: [
      'Argireline was the peptide that launched the "neurocosmetic" category — topical ingredients that borrow the logic of botulinum toxin without the toxin. Its six-residue, N-acetylated sequence mimics the very end of SNAP-25, one of the SNARE proteins a nerve terminal uses to dock and release its signaling vesicles. By slotting into that machinery, Argireline is proposed to blunt the release that tells a facial muscle to contract, so repeated expressions crease the skin less.',
      'In practice it is a cosmetic-formulation ingredient, applied to the skin in serums and creams rather than injected, and its measured effects are modest and surface-level compared with injected botulinum toxin. It sits in this catalog alongside the other skin peptides — the copper peptides and matrixyl — as a reference entry: a well-defined, widely sold compound whose mechanism is genuinely interesting even where the marketing outruns the evidence. It is a cosmetic ingredient, not an FDA-approved drug.',
    ],
    keyResearch: [
      'SNAP-25 mimic — its acetylated hexapeptide sequence imitates the SNAP-25 N-terminus, competing in the SNARE complex that drives neurotransmitter release.',
      'The "topical Botox" concept — marketed as a needle-free way to soften expression lines by reducing muscle contraction; effects are modest and surface-level.',
      'Cosmetic ingredient — formulated into topical serums and creams (INCI: Acetyl Hexapeptide-8), not injected.',
      'Well-characterized peptide — a defined synthetic hexapeptide, in contrast to the marketing language around it.',
      'Not an FDA-approved drug — a cosmetic ingredient; this page is a research and educational reference.',
    ],
    faqs: [
      {
        q: 'What is Argireline?',
        a: 'Argireline (acetyl hexapeptide-8) is a synthetic hexapeptide used in anti-aging cosmetics that mimics SNAP-25 to reduce the muscle contractions behind expression wrinkles.',
      },
      {
        q: 'Is it really "topical Botox"?',
        a: 'It borrows the same SNARE / SNAP-25 logic as botulinum toxin, but it is applied topically and its effects are modest and superficial — not equivalent to injected Botox.',
      },
      {
        q: 'How does it compare with matrixyl?',
        a: 'Argireline targets muscle-contraction signaling (expression lines); matrixyl (a palmitoyl peptide) signals fibroblasts to make more collagen. They address different aspects of skin aging.',
      },
      {
        q: 'Is Argireline approved?',
        a: 'It is a cosmetic ingredient, not an FDA-approved drug. This page is a research and educational reference.',
      },
    ],
    sequence: 'Ac-Glu-Glu-Met-Gln-Arg-Arg-NH2',
    molecularWeight: 887.0,
    molecularFormula: 'C35H62N14O11S',
    cas: '616204-22-9',
    pubchemCid: 71587772,
  },
  {
    slug: 'snap-8',
    name: 'SNAP-8',
    aliases: ['Acetyl Octapeptide-3', 'Acetyl Octapeptide-1', 'Ac-EEMQRRAD-NH2'],
    categories: ['cosmetic'],
    shortDescription:
      'An elongated, higher-potency relative of Argireline — an eight-residue SNAP-25 mimic used as a topical, needle-free anti-wrinkle peptide.',
    description:
      'SNAP-8 (acetyl octapeptide-3) is a topical anti-aging peptide closely related to Argireline: it extends the same acetylated SNAP-25-mimicking sequence from six residues to eight, and is marketed as a more potent version of the same "topical Botox" concept. Like Argireline, it is proposed to interfere with the SNARE complex that triggers muscle contraction, softening expression lines when applied to the skin.',
    mechanism:
      'An elongated SNAP-25 N-terminal mimic that competes in SNARE-complex assembly, reducing neurotransmitter release at the neuromuscular junction and the muscle contractions that create expression wrinkles.',
    researchAreas: ['Topical anti-aging', 'Expression-line reduction', 'Cosmetic formulation'],
    background: [
      'SNAP-8 is Argireline’s longer sibling. Where Argireline is a six-residue fragment mimicking the tip of SNAP-25, SNAP-8 extends the same idea to eight residues (acetyl octapeptide-3), a change its developers positioned as improving the peptide’s ability to compete in the SNARE complex and therefore its wrinkle-softening effect. The mechanism is identical in spirit: interfere with the docking machinery that lets a nerve tell a facial muscle to contract.',
      'It is used the same way as Argireline — a cosmetic-formulation ingredient in topical serums and creams, not an injectable — and the same caveat applies: the effects are modest and surface-level next to injected botulinum toxin, and the marketing tends to outrun the controlled evidence. It is catalogued here as a well-defined companion to Argireline on the cosmetic-peptide shelf. It is a cosmetic ingredient, not an FDA-approved drug.',
    ],
    keyResearch: [
      'Elongated SNAP-25 mimic — an eight-residue acetylated peptide extending the Argireline concept, proposed to compete more effectively in the SNARE complex.',
      'Higher-potency positioning — marketed as a stronger version of the "topical Botox" idea than Argireline, though comparative evidence is limited.',
      'Cosmetic ingredient — used topically in serums and creams (INCI: Acetyl Octapeptide-3), not injected.',
      'Companion to Argireline — the same mechanism and use, one shelf over in the cosmetic peptides.',
      'Not an FDA-approved drug — a cosmetic ingredient; this page is a research and educational reference.',
    ],
    faqs: [
      {
        q: 'What is SNAP-8?',
        a: 'SNAP-8 (acetyl octapeptide-3) is a topical anti-aging peptide, an eight-residue relative of Argireline that mimics SNAP-25 to soften expression wrinkles.',
      },
      {
        q: 'How is it different from Argireline?',
        a: 'SNAP-8 extends Argireline’s six-residue sequence to eight residues and is marketed as more potent, but the mechanism and topical use are the same and comparative evidence is limited.',
      },
      {
        q: 'Is it injected like Botox?',
        a: 'No — like Argireline it is a topical cosmetic ingredient. Its effects are modest and superficial compared with injected botulinum toxin.',
      },
      {
        q: 'Is SNAP-8 approved?',
        a: 'It is a cosmetic ingredient, not an FDA-approved drug. This page is a research and educational reference.',
      },
    ],
    sequence: 'Ac-Glu-Glu-Met-Gln-Arg-Arg-Ala-Asp-NH2',
    molecularWeight: 1075.2,
    molecularFormula: 'C41H70N16O16S',
    cas: '868844-74-0',
    pubchemCid: 76283482,
  },
  {
    slug: 'epo',
    name: 'EPO (Erythropoietin)',
    aliases: [
      'Erythropoietin',
      'Epoetin alfa',
      'Epogen',
      'Procrit',
      'recombinant human erythropoietin',
      'rhEPO',
    ],
    categories: ['healing-repair'],
    shortDescription:
      'A glycoprotein hormone that drives red-blood-cell production — a recombinant biologic famous in medicine for treating anemia and infamous in sport for blood doping.',
    description:
      'Erythropoietin is the hormone the kidneys release to tell the bone marrow to make more red blood cells. It is a 165-amino-acid glycoprotein, roughly 30–34 kDa once its sugar chains are counted, and like other glycoprotein hormones its carbohydrate is not optional — the glycosylation governs its stability and circulating half-life. Recombinant versions (epoetin alfa and its relatives) are produced in mammalian cells so that human-like glycosylation occurs, and beyond its core role in red-cell production it has a substantial research literature in tissue protection.',
    mechanism:
      'Binds the erythropoietin receptor on red-cell progenitors in the bone marrow, activating JAK2/STAT5 signaling that promotes their survival, proliferation, and maturation into erythrocytes — raising the blood’s oxygen-carrying capacity. The same receptor is expressed in other tissues, the basis for its cytoprotective research.',
    researchAreas: ['Anemia', 'Tissue protection', 'Neuroprotection', 'Erythropoiesis'],
    background: [
      'EPO is a glycoprotein, and that places it firmly in the biologic tier of this catalog. Its 165-residue chain folds into a four-helix bundle (the same architectural family as growth hormone) and is decorated with three N-linked and one O-linked glycan. Those sugars are functionally decisive: more heavily glycosylated, engineered versions (such as darbepoetin) circulate far longer. This is why EPO is made in mammalian cell culture rather than bacteria — only a eukaryotic cell adds the human-style glycosylation the molecule needs.',
      'In medicine it is well established and genuinely important: recombinant EPO treats the anemia of chronic kidney disease, chemotherapy, and other marrow-suppressed states, sparing transfusions for millions. Its receptor turns up in the nervous system and elsewhere, which has driven a long research thread into EPO as a cytoprotective and neuroprotective agent after ischemic injury — promising in models, unproven as therapy.',
      'Then there is the doping. EPO became the defining drug of endurance-sport scandals: by raising red-cell mass it boosts oxygen delivery and stamina, and it sat at the center of professional cycling’s doping era. The misuse carries real danger — thickened blood raises the risk of clots, stroke, and heart attack — and the same caution emerged in medicine, where trials showed that over-correcting hemoglobin to normal or high targets increased cardiovascular events and mortality. EPO is a clean example of a molecule whose reputation splits sharply between its legitimate, life-improving medical use and its dangerous performance misuse.',
    ],
    keyResearch: [
      'Anemia of chronic kidney disease — the core approved use, replacing the EPO failing kidneys no longer make.',
      'Chemotherapy-induced anemia — used to reduce transfusion need in selected patients.',
      'Hemoglobin-target caution — trials found that normalizing/over-correcting hemoglobin raised cardiovascular events and mortality, reshaping dosing.',
      'Tissue/neuroprotection — EPO-receptor signaling outside marrow is studied for cytoprotection after ischemic injury (research, not approved).',
      'Endurance doping — banned in sport; raising red-cell mass increases clot, stroke, and heart-attack risk.',
      'Glycosylation engineering — added glycans (darbepoetin) extend half-life, underscoring that the sugar defines the drug.',
    ],
    faqs: [
      {
        q: 'What is EPO?',
        a: 'Erythropoietin — a glycoprotein hormone, mainly from the kidneys, that signals the bone marrow to produce red blood cells. Recombinant EPO (epoetin alfa) treats anemia in kidney disease and chemotherapy.',
      },
      {
        q: 'Why is EPO a biologic rather than a peptide?',
        a: 'It is a folded, glycosylated 165-amino-acid protein whose sugar chains are essential to its activity and half-life. It is produced in mammalian cells so that human-like glycosylation occurs — something bacterial peptide synthesis cannot do.',
      },
      {
        q: 'Why is EPO associated with doping?',
        a: 'By increasing red-cell mass it raises oxygen delivery and endurance, which made it a notorious performance drug, especially in cycling. The misuse is dangerous — it thickens the blood and raises clot, stroke, and heart-attack risk.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. EPO is a prescription biologic with significant cardiovascular risks when misused.',
      },
    ],
    molecularWeight: 30400,
    cas: '113427-24-0',
    uniprotId: 'P01588',
    fdaApproved: true,
    storage:
      'Recombinant EPO is stored refrigerated (2–8 °C) and protected from light; it must not be frozen or shaken. Glycoprotein integrity is sensitive to heat and freeze–thaw.',
    handling:
      'A glycosylated protein sensitive to heat, freezing, and agitation, which can aggregate it and reduce potency. Aggregated protein is also an immunogenicity concern — historically linked to rare pure red-cell aplasia from anti-EPO antibodies.',
    synthesisNotes:
      'EPO is produced recombinantly in mammalian (CHO) cell culture so that its essential N- and O-linked glycosylation is human-like; its ~30–34 kDa mass is approximate and varies with glycosylation, so it has no single molecular formula. Characterization is glycoprotein-grade — glycan/isoform profiling, identity by mass spectrometry and peptide mapping, and cell-based potency — far beyond an HPLC purity figure.',
  },
  {
    slug: 'ara-290',
    name: 'ARA-290',
    aliases: ['Cibinetide', 'pHBSP', 'Pyroglutamate helix B surface peptide'],
    categories: ['healing-repair'],
    shortDescription:
      'An 11-amino-acid, non-erythropoietic fragment of erythropoietin that keeps EPO’s tissue-protective, anti-inflammatory activity without raising red blood cells.',
    description:
      'ARA-290 (cibinetide) is a synthetic 11-amino-acid peptide taken from the helix-B surface of erythropoietin (EPO). It was designed to separate EPO’s tissue-protective and anti-inflammatory effects from its blood-building ones: ARA-290 activates the so-called innate repair receptor without stimulating red-cell production, so it carries none of EPO’s thrombotic risk. It has been studied mainly for neuropathic pain and tissue repair, most notably in sarcoidosis-related small-fiber neuropathy.',
    mechanism:
      'Selective agonist at the innate repair receptor — a heterocomplex of the EPO receptor and the β-common receptor (CD131) — driving tissue-protective and anti-inflammatory signaling without erythropoiesis.',
    researchAreas: ['Neuropathic pain', 'Small-fiber neuropathy', 'Tissue protection', 'Anti-inflammatory / repair'],
    background: [
      'ARA-290 is what you get when you ask which part of erythropoietin does the healing. EPO — the red-cell hormone catalogued just above — turns out to have two distinct jobs: it builds red blood cells, and, through a different receptor, it protects and repairs injured tissue and calms inflammation. Those activities are separable, and ARA-290 (cibinetide) is the 11-residue piece of EPO’s helix-B surface engineered to trigger only the second one.',
      'Because it does not act on the classic EPO receptor that raises red-cell mass, ARA-290 avoids the clotting and blood-thickening dangers that make EPO risky, while retaining EPO’s tissue-protective, anti-inflammatory signaling through the innate repair receptor. Its most developed research is in small-fiber neuropathy — including the neuropathic pain of sarcoidosis — along with broader work in tissue repair and metabolic inflammation. It carries an N-terminal pyroglutamate that improves its stability. It is investigational and not FDA-approved.',
    ],
    keyResearch: [
      'Non-erythropoietic by design — activates EPO’s tissue-protective innate repair receptor without raising red-cell mass, avoiding EPO’s thrombotic risk.',
      'Neuropathic pain — the most-developed indication; studied in sarcoidosis-associated small-fiber neuropathy.',
      'Tissue protection & anti-inflammation — retains EPO’s repair and immunomodulatory signaling, examined across injury and metabolic-inflammation models.',
      'Derived from EPO helix-B — an 11-residue surface fragment with an N-terminal pyroglutamate for stability.',
      'Investigational — not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is ARA-290?',
        a: 'ARA-290 (cibinetide) is a synthetic 11-amino-acid fragment of erythropoietin that triggers EPO’s tissue-protective, anti-inflammatory signaling without stimulating red-blood-cell production.',
      },
      {
        q: 'How is it different from EPO?',
        a: 'EPO both builds red cells and protects tissue; ARA-290 keeps only the tissue-protective, anti-inflammatory activity, so it does not carry EPO’s clotting and blood-thickening risks.',
      },
      {
        q: 'What is it studied for?',
        a: 'Chiefly neuropathic pain and small-fiber neuropathy — including in sarcoidosis — plus broader tissue-protection and anti-inflammatory research.',
      },
      {
        q: 'Is ARA-290 approved?',
        a: 'No — it is investigational and not FDA-approved. This page is a research and educational reference.',
      },
    ],
    sequence: 'pGlu-Glu-Gln-Leu-Glu-Arg-Ala-Leu-Asn-Ser-Ser',
    molecularWeight: 1257.3,
    molecularFormula: 'C51H84N16O21',
    cas: '1208243-50-8',
    pubchemCid: 91810664,
  },
  {
    slug: 'teriparatide',
    name: 'Teriparatide (PTH 1-34)',
    aliases: ['PTH(1-34)', 'Forteo', 'Bonsity', 'recombinant parathyroid hormone'],
    categories: ['healing-repair', 'longevity', 'peptide-hormone'],
    shortDescription:
      'The active fragment of parathyroid hormone — a recombinant peptide that builds bone, exploiting a paradox: the same hormone resorbs bone when continuous, but builds it when pulsed.',
    description:
      'Teriparatide is the first 34 amino acids of parathyroid hormone (PTH), the body’s master regulator of calcium. It is one of the few osteoporosis drugs that is genuinely anabolic — it builds new bone rather than just slowing its loss — and it does so by exploiting a striking biological paradox. The same PTH signal that dissolves bone when it is chronically elevated stimulates bone formation when it is delivered as a brief, once-daily pulse. Teriparatide turns that timing trick into a therapy.',
    mechanism:
      'Agonist at the PTH1 receptor on osteoblasts. Intermittent (once-daily) exposure favors osteoblast activity and new bone formation; continuous elevation (as in hyperparathyroidism) instead drives osteoclastic resorption. The therapeutic effect depends entirely on the pulsatile dosing.',
    researchAreas: ['Osteoporosis', 'Bone formation', 'Fracture healing', 'Calcium regulation', 'Peptide hormones'],
    background: [
      'Parathyroid hormone is the body’s calcium thermostat, and the N-terminal 1-34 fragment retains its full receptor activity — which is why teriparatide is that fragment rather than the whole 84-residue hormone. Its defining feature is the dose-pattern paradox: a continuously high PTH level (the disease state of hyperparathyroidism) leaches calcium from bone, but a short daily spike tips the balance toward the bone-building osteoblasts. Teriparatide (Forteo, approved 2002) was among the first treatments to add bone rather than merely preserve it, used in severe osteoporosis and high fracture risk.',
      'It also carries one of the more instructive drug-safety stories. Teriparatide launched with a black-box warning for osteosarcoma, a bone cancer seen when rats were given very high, lifelong doses — which translated into a strict two-year lifetime limit on use in people. Over nearly two decades of post-marketing data that signal did not materialize in humans, and in 2020 the FDA removed the boxed warning and the lifetime restriction. It is a useful case of a precautionary animal-derived warning being revised as real-world human evidence accumulated.',
      'For a reference catalog, teriparatide is a clean example of how *timing*, not just the molecule, determines a hormone’s effect — and of how a peptide fragment can outperform the full hormone for a specific therapeutic goal.',
    ],
    keyResearch: [
      'Anabolic osteoporosis therapy — builds new bone, distinct from antiresorptives that only slow loss.',
      'The dose-pattern paradox — intermittent PTH builds bone; continuous PTH resorbs it.',
      'Fracture-risk reduction — the approved use in severe osteoporosis and high fracture risk.',
      'Boxed-warning reversal — the rat osteosarcoma warning and 2-year limit were removed by the FDA in 2020 after human data.',
      'PTH1-receptor signaling — acts on osteoblasts; the 1-34 fragment retains full activity of the 84-residue hormone.',
    ],
    faqs: [
      {
        q: 'What is teriparatide?',
        a: 'Teriparatide is PTH(1-34), the active fragment of parathyroid hormone, used as a recombinant injectable (Forteo) for osteoporosis. Unlike most bone drugs, it is anabolic — it builds new bone.',
      },
      {
        q: 'How can parathyroid hormone both build and break down bone?',
        a: 'It is about timing. A brief once-daily pulse of PTH favors bone-building osteoblasts, while a continuously high level (as in hyperparathyroidism) drives bone resorption. Teriparatide uses the pulsatile pattern deliberately.',
      },
      {
        q: 'Is teriparatide still limited to two years?',
        a: 'The original 2-year lifetime limit and osteosarcoma boxed warning — based on high-dose rat studies — were removed by the FDA in 2020 after long-term human data did not show that risk.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'SVSEIQLMHNLGKHLNSMERVEWLRKKLQDVHNF',
    pubchemCid: 129631922,
    molecularWeight: 4117.8,
    molecularFormula: 'C181H291N55O51S2',
    cas: '52232-67-4',
    fdaApproved: true,
    storage:
      'Teriparatide is supplied as a refrigerated (2–8 °C) solution pen; it must not be frozen and is protected from light, with an in-use window defined by the label.',
    handling:
      'A peptide in aqueous solution — kept cold, not frozen or shaken. Pen devices deliver fixed daily doses to maintain the pulsatile exposure the mechanism depends on.',
    synthesisNotes:
      'Teriparatide is recombinant human PTH(1-34), expressed in E. coli and purified to a defined 34-residue peptide. Because it is the minimal active fragment rather than the full 84-residue hormone, it can be manufactured and characterized more like a long synthetic/recombinant peptide than a large folded protein — identity by mass spectrometry and peptide mapping, with potency confirmed functionally.',
  },
  {
    slug: 'somatropin',
    name: 'Somatropin (rHGH)',
    aliases: [
      'Recombinant human growth hormone',
      'rhGH',
      '191aa HGH',
      'Human growth hormone',
      'Genotropin',
      'Humatrope',
      'Norditropin',
      'Nutropin',
      'Saizen',
      'Omnitrope',
      'Serostim',
    ],
    categories: ['growth-hormone', 'longevity'],
    shortDescription:
      'Recombinant 191-amino-acid human growth hormone — a folded protein biologic identical in sequence to pituitary GH, not a synthetic research peptide.',
    description:
      'Somatropin is recombinant human growth hormone (rHGH): a single 191-amino-acid polypeptide, ~22.1 kDa, with the exact sequence of the major form secreted by the human pituitary. Unlike the short synthetic peptides elsewhere in this catalog, it is a folded protein biologic — produced in engineered cells, stabilized by two internal disulfide bonds, and dependent on its three-dimensional structure for activity. It is FDA-approved for several growth-hormone-deficiency and short-stature indications, and is simultaneously one of the most misunderstood molecules in the anti-aging conversation.',
    mechanism:
      'Binds a single GH receptor that then dimerizes, activating JAK2/STAT5 signaling. Most anabolic and growth effects are mediated indirectly through hepatic IGF-1 induction; GH also acts directly to drive lipolysis and oppose insulin.',
    researchAreas: [
      'Growth hormone deficiency',
      'Body composition',
      'Anti-aging (off-label)',
      'Longevity',
      'GH/IGF-1 axis',
    ],
    background: [
      'Somatropin is a biologic, and that distinction is the point of including it here. The research peptides in this catalog are mostly short chains built by solid-phase synthesis; somatropin is a full 191-residue protein with defined secondary and tertiary structure — a four-helix bundle held by two disulfide bridges (Cys53–Cys165 and Cys182–Cys189). Its sequence is identical to the dominant 22 kDa form of growth hormone the pituitary releases, which is why it is called "recombinant human" growth hormone rather than an analog. Activity lives in the fold: denature the protein and you do not get a weaker peptide, you get an inactive one.',
      'The molecule also carries its own history. Until 1985, growth hormone was extracted from cadaveric pituitaries — a supply that was abruptly halted when several recipients developed Creutzfeldt–Jakob disease from prion contamination. Recombinant production solved both the supply and the safety problem. The first recombinant product (somatrem) carried an extra N-terminal methionine, a 192-amino-acid artifact of bacterial expression; somatropin is the true 191-amino-acid, native-sequence version that followed and now defines the class across brands such as Genotropin, Humatrope, Norditropin, and Saizen.',
      'Mechanistically, growth hormone is a relay, not a direct effector. It binds and dimerizes the GH receptor, triggering JAK2/STAT5 signaling, and much of what people attribute to "GH" is actually the work of IGF-1 produced downstream in the liver. GH does have direct actions — it mobilizes fat and antagonizes insulin — but the growth and anabolic story runs largely through the GH/IGF-1 axis. This is also why the secretagogues elsewhere in this catalog (the GHRH analogs and GHRPs) exist: they coax the pituitary into releasing this same molecule, preserving the body’s pulsatile feedback rather than supplying a flat exogenous dose.',
      'Then there is the drama. In 1990 a small New England Journal of Medicine study by Daniel Rudman gave GH to twelve older men and reported reduced fat and increased lean mass over six months. That single paper — 12 subjects, no functional endpoints — became the founding myth of the GH anti-aging industry. The journal’s own editors later published an unusual note cautioning against using it to justify anti-aging treatment, and subsequent work documented the costs of supraphysiologic GH in healthy adults: fluid retention, carpal tunnel syndrome, joint pain, and insulin resistance. The headline rarely traveled with the footnotes.',
      'The deepest irony is the longevity science. Across model organisms, it is reduced GH/IGF-1 signaling — not elevated — that tracks with extended lifespan: GH-receptor-knockout mice are among the longest-lived strains known, and humans with Laron syndrome (GH-receptor insensitivity) show strikingly low rates of cancer and diabetes. So a hormone marketed for "longevity" sits on an axis whose downregulation is one of the most reproducible pro-longevity signals in biology. That tension — real, FDA-approved medicine for genuine deficiency; oversold and legally restricted as an anti-aging tonic; and pointing the opposite direction from the longevity data — is exactly why it belongs in an honest reference.',
    ],
    keyResearch: [
      'Growth hormone deficiency — the core approved use, in both pediatric and adult GHD, restoring GH/IGF-1 signaling to a physiologic range.',
      'Approved short-stature and wasting indications — Turner syndrome, Prader-Willi syndrome, chronic renal insufficiency, SHOX deficiency, idiopathic short stature, AIDS wasting, and short bowel syndrome, depending on the specific product label.',
      'Body composition — supraphysiologic GH reduces fat mass and increases lean/water mass, the effect that drives off-label anti-aging and athletic use; functional and long-term benefit in healthy adults is not established.',
      'Documented adverse effects — fluid retention/edema, carpal tunnel syndrome, arthralgia, and insulin resistance are recurrent findings when GH is given above physiologic need.',
      'Longevity paradox — reduced GH/IGF-1 signaling (GH-receptor knockout models, Laron syndrome) is associated with extended lifespan and lower cancer/diabetes risk, complicating the "anti-aging" rationale.',
      'Legally restricted — U.S. federal law (21 U.S.C. § 333(e)) makes distribution of hGH for any use not specifically authorized by the FDA a crime; this is a near-unique statutory restriction among prescription drugs.',
    ],
    faqs: [
      {
        q: 'What is somatropin (191aa rHGH)?',
        a: 'Somatropin is recombinant human growth hormone — a 191-amino-acid protein, ~22 kDa, with the same sequence as the growth hormone made by the human pituitary. It is a folded biologic, not a synthetic peptide, and is FDA-approved for several growth-hormone-deficiency and short-stature conditions.',
      },
      {
        q: 'Why is it described as a biologic rather than a peptide?',
        a: 'Its activity depends on three-dimensional structure — a four-helix fold stabilized by two disulfide bonds — and it is produced in living cells, not by solid-phase synthesis. That makes its manufacturing, characterization, and quality control much closer to a protein drug than to a short research peptide.',
      },
      {
        q: 'Is it really used for anti-aging?',
        a: 'Off-label, yes — that use traces largely to a small 1990 study whose authors and journal later warned against extrapolating it. Healthy-adult use carries documented side effects (edema, carpal tunnel, joint pain, insulin resistance), and U.S. law specifically restricts distributing hGH for uses the FDA has not authorized.',
      },
      {
        q: 'Does growth hormone extend lifespan?',
        a: 'The reverse is better supported in research: lower GH/IGF-1 signaling is associated with longer lifespan in animal models and with reduced cancer and diabetes in people with GH-receptor insensitivity (Laron syndrome). The popular "longevity" framing runs against much of the aging biology.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No. This is a research and educational reference. Somatropin is a prescription biologic with specific approved indications and significant legal restrictions; nothing here is a recommendation to obtain or use it.',
      },
    ],
    sequence:
      'FPTIPLSRLFDNAMLRAHRLHQLAFDTYQEFEEAYIPKEQKYSFLQNPQTSLCFSESIPTPSNREETQQKSNLELLRISLLLIQSWLEPVQFLRSVFANSLVYGASDSNVYDLLKDLEEGIQTLMGRLEDGSPRTGQIFKQTYSKFDTNSHNDDALLKNYGLLYCFRKDMDKVETFLRIVQCRSVEGSCGF',
    molecularWeight: 22125,
    molecularFormula: 'C990H1528N262O300S7',
    cas: '12629-01-5',
    uniprotId: 'P01241',
    fdaApproved: true,
    storage:
      'Lyophilized somatropin is stored refrigerated (2–8 °C); most products must stay cold and are reconstituted with a supplied diluent. Reconstituted solution is typically used within days to weeks under refrigeration and must not be frozen — freezing and agitation can denature and aggregate the protein.',
    handling:
      'As a folded biologic it is sensitive to heat, freeze–thaw, vigorous shaking, and surface adsorption, any of which can unfold or aggregate it and destroy potency without changing appearance. Aggregated protein is also a potential immunogenicity concern, which is why protein therapeutics carry a tighter cold chain than small peptides.',
    synthesisNotes:
      'Somatropin is not made by solid-phase peptide synthesis. It is expressed recombinantly — historically in E. coli (often as inclusion bodies requiring refolding) and in mammalian cell lines — then purified by multi-step chromatography and verified for correct folding and disulfide pairing. Identity and potency rest on protein-specific methods (peptide mapping, mass spectrometry, bioassay/cell-based potency, host-cell-protein and endotoxin testing), not an HPLC purity percentage alone. This is the defining difference between a complex biologic hormone and the short synthetic peptides in the rest of this catalog.',
  },
  {
    slug: 'igf-1',
    name: 'IGF-1 (Mecasermin)',
    aliases: [
      'Insulin-like growth factor 1',
      'Mecasermin',
      'Increlex',
      'Somatomedin C',
      'rhIGF-1',
    ],
    categories: ['growth-hormone', 'longevity'],
    shortDescription:
      'The downstream effector of growth hormone — a 70-amino-acid recombinant protein, structurally a cousin of proinsulin, that carries out most of GH’s growth signal.',
    description:
      'IGF-1 is the molecule that does much of growth hormone’s work. It is a 70-amino-acid single-chain protein (~7.6 kDa) with three disulfide bonds, structurally homologous to proinsulin — which is why insulin and IGF-1 signaling overlap. Produced mainly in the liver under GH stimulation, it is the mediator most responsible for GH’s anabolic and growth-promoting effects. The recombinant therapeutic version, mecasermin, is FDA-approved for severe IGF-1 deficiency. It pairs naturally with somatropin in this catalog: GH is the signal, IGF-1 is the message that actually reaches the tissues.',
    mechanism:
      'Binds the IGF-1 receptor (a tyrosine kinase) and, with lower affinity, the insulin receptor, activating PI3K/AKT and MAPK signaling to drive cell growth, proliferation, and survival. Circulating IGF-1 is largely bound to IGF-binding proteins, which modulate its availability.',
    researchAreas: ['Severe primary IGF-1 deficiency', 'GH/IGF-1 axis', 'Growth disorders', 'Longevity'],
    background: [
      'Where somatropin is the broadcast, IGF-1 is the signal received. Growth hormone acts on the liver and other tissues to induce IGF-1, and it is IGF-1 — acting through its own tyrosine-kinase receptor — that mediates most of the downstream growth and anabolic effects. Its structural kinship to proinsulin is not a coincidence: the IGF and insulin systems are evolutionary relatives, which is why IGF-1 has weak insulin-like (hypoglycemic) activity and why dosing is constrained by that overlap.',
      'The therapeutic form, mecasermin (Increlex), is recombinant human IGF-1 approved in 2005 for children with severe primary IGF-1 deficiency or growth-hormone insensitivity — the Laron syndrome population, in whom GH itself does not work because the receptor or its signaling is broken. In those patients, supplying IGF-1 directly bypasses the failed step.',
      'IGF-1 carries the same two layers of drama as growth hormone, sharpened. It is banned in sport and has been a recurring doping target; the most public episode was the 2013 "deer antler velvet spray" affair, in which an IGF-1-marketed product was tied to several athletes — a reminder that much of what is sold as IGF-1 outside medicine is unverified. And the longevity paradox is, if anything, cleaner here: low IGF-1 signaling is one of the most reproducible pro-longevity signals in biology, with IGF-1-pathway mutants living longer across species and Laron-syndrome individuals showing strikingly low cancer and diabetes incidence. A protein marketed for anti-aging sits on the very axis whose suppression extends life.',
    ],
    keyResearch: [
      'Severe primary IGF-1 deficiency — the approved use of mecasermin, supplying IGF-1 where GH signaling has failed.',
      'GH/IGF-1 axis — IGF-1 is the principal mediator of growth hormone’s anabolic effects.',
      'Insulin cross-talk — structural homology to proinsulin gives it weak hypoglycemic activity, a dosing constraint.',
      'Longevity paradox — reduced IGF-1 signaling tracks with extended lifespan and lower cancer/diabetes risk (Laron syndrome).',
      'Doping target — WADA-banned; "deer antler velvet" IGF-1 products are a notable case of unverified marketing.',
      'IGF-binding proteins — circulating IGF-1 is mostly protein-bound, which regulates its activity and half-life.',
      'Research analogs & splice variants — IGF-1 LR3 is a long-acting modified analog studied for systemic hypertrophy, while MGF (mechano growth factor) is a local IGF-1 splice variant studied for satellite-cell activation after muscle damage.',
    ],
    faqs: [
      {
        q: 'What is IGF-1?',
        a: 'Insulin-like growth factor 1 — a 70-amino-acid protein, made mainly in the liver under growth-hormone stimulation, that carries out most of GH’s growth-promoting effects. The recombinant drug mecasermin (Increlex) is approved for severe IGF-1 deficiency.',
      },
      {
        q: 'How is IGF-1 related to growth hormone?',
        a: 'GH stimulates the liver to produce IGF-1, and IGF-1 then does much of the actual signaling to tissues. That is why IGF-1 can treat people whose GH does not work (Laron syndrome).',
      },
      {
        q: 'Why is it called "insulin-like"?',
        a: 'IGF-1 is structurally homologous to proinsulin and binds the insulin receptor weakly, giving it mild insulin-like (glucose-lowering) effects.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Mecasermin is a prescription biologic; much of what is sold as IGF-1 outside medicine is unverified.',
      },
    ],
    sequence: 'GPETLCGAELVDALQFVCGDRGFYFNKPTGYGSSSRRAPQTGIVDECCFRSCDLRRLEMYCAPLKPAKSA',
    molecularWeight: 7649,
    molecularFormula: 'C331H512N94O101S7',
    cas: '68562-41-4',
    uniprotId: 'P05019',
    fdaApproved: true,
    storage:
      'Mecasermin is stored refrigerated (2–8 °C) and protected from light; it must not be frozen, and reconstituted/in-use solution is used within the label’s limited window.',
    handling:
      'A folded disulfide-bonded protein, sensitive to heat, freeze–thaw, and agitation. Because of its insulin-like activity, hypoglycemia is a specific handling/clinical concern.',
    synthesisNotes:
      'Recombinant IGF-1 is expressed (classically in E. coli), refolded to its native three-disulfide structure, and purified by chromatography. Release testing is protein-grade — peptide mapping, mass spectrometry, correct disulfide pairing, cell-based potency, host-cell-protein and endotoxin limits — not an HPLC purity figure alone.',
  },
  {
    slug: 'igf-1-lr3',
    name: 'IGF-1 LR3',
    aliases: ['Long R3 IGF-1', 'LR3 IGF-1'],
    categories: ['growth-hormone'],
    shortDescription: 'A long-acting modified IGF-1 analog with reduced IGFBP binding and prolonged systemic activity.',
    description:
      'IGF-1 LR3 (Long R3 IGF-1) is an 83-amino-acid analog of IGF-1 with an arginine substitution at position 3 and a 13-residue N-terminal extension. These changes reduce binding to IGF-binding proteins, extending its half-life and potency versus native IGF-1.',
    mechanism: 'IGF-1 receptor agonism with reduced IGFBP binding → prolonged systemic anabolic signaling.',
    researchAreas: ['Muscle hypertrophy', 'Cell proliferation', 'GH/IGF-1 axis'],
    background: [
      'IGF-1 LR3 ("Long R3 IGF-1") is a modified version of insulin-like growth factor 1, engineered for a much longer duration of action. Two changes define it: arginine replaces glutamic acid at position 3, and a 13-amino-acid extension is added to the N-terminus.',
      'Together these reduce the analog’s affinity for IGF-binding proteins — the carriers that normally sequester circulating IGF-1 — so more remains free and active, extending half-life and increasing potency roughly two- to three-fold over native IGF-1 (~9.1 kDa). It is a research compound, widely used in cell culture, and is not FDA-approved; it is also prohibited in sport.',
    ],
    keyResearch: [
      'Reduced IGFBP binding — the R3 substitution lowers affinity for IGF-binding proteins, leaving more peptide free and active.',
      'Prolonged potency — systemic, long-acting anabolic signaling roughly two- to three-fold more potent than native IGF-1.',
      'Cell-culture standard — widely used as a serum-free supplement to promote cell proliferation in bioprocessing.',
      'Compared to MGF — IGF-1 LR3 is systemic and long-acting (hypertrophy), while MGF is a local, transient splice variant (satellite-cell activation).',
      'Preclinical / prohibited in sport — not FDA-approved; WADA-banned.',
    ],
    faqs: [
      {
        q: 'What is IGF-1 LR3?',
        a: 'IGF-1 LR3 (Long R3 IGF-1) is a modified, long-acting analog of IGF-1 with an arginine-3 substitution and an N-terminal extension that reduce IGF-binding-protein binding and extend its activity.',
      },
      {
        q: 'Why does the R3 modification matter?',
        a: 'It lowers the analog’s affinity for IGF-binding proteins, so more remains free and active in circulation — extending half-life and increasing potency versus native IGF-1.',
      },
      {
        q: 'How does it compare to MGF?',
        a: 'IGF-1 LR3 is systemic and long-acting, studied for hypertrophy; MGF is a local, transient IGF-1 splice variant studied for satellite-cell activation. The two are typically sequenced, not combined.',
      },
      {
        q: 'Is IGF-1 LR3 approved?',
        a: 'No. It is a research compound (also common in cell culture), not FDA-approved, and is prohibited in sport. This page is a research and educational reference.',
      },
    ],
    cas: '946870-92-4',
    // 13-residue extension MFPAMPLSSLFVN plus mature IGF-1 with Glu3→Arg.
    sequence:
      'MFPAMPLSSLFVNGPRTLCGAELVDALQFVCGDRGFYFNKPTGYGSSSRRAPQTGIVDECCFRSCDLRRLEMYCAPLKPAKSA',
    // Parent protein IGF-1. LR3 is a synthetic 83-aa analog (13-aa N-terminal
    // extension + Arg3) that is not itself a UniProt entry.
    uniprotId: 'P05019',
    storage:
      'Lyophilized: store frozen and protected from light. Reconstituted: refrigerate at 2–8 °C and minimize freeze–thaw — a folded, disulfide-bonded protein.',
    handling:
      'A disulfide-bonded protein sensitive to heat, agitation, and freeze–thaw. Reconstitute gently (swirl, do not shake).',
  },
  {
    slug: 'igf-1-des',
    name: 'IGF-1 DES',
    aliases: ['DES(1-3)IGF-1', 'des-IGF-1', 'DES(1-3) IGF-1'],
    categories: ['growth-hormone'],
    shortDescription:
      'A truncated IGF-1 missing its first three residues — sharply reduced IGFBP binding and high local potency, but short-acting.',
    description:
      'IGF-1 DES (DES(1-3)IGF-1) is native IGF-1 with the first three N-terminal residues removed — a 67-amino-acid analog. Losing that tripeptide sharply reduces its affinity for the IGF-binding proteins that normally restrain IGF-1, leaving it far more potent locally, though much shorter-acting than the extended LR3 analog.',
    mechanism:
      'IGF-1 receptor agonism with greatly reduced IGFBP binding → potent, short-lived local anabolic signaling.',
    researchAreas: ['Muscle hypertrophy', 'Cell proliferation', 'GH/IGF-1 axis'],
    background: [
      'IGF-1 DES is the shortest of the common IGF-1 variants: insulin-like growth factor 1 with the first three amino acids (Gly-Pro-Glu) clipped from the N-terminus, giving a 67-residue peptide versus 70 for native IGF-1. That small deletion has an outsized effect, because the N-terminal tripeptide is part of what IGF-binding proteins grip. Removing it drops IGFBP affinity dramatically, so the peptide stays free and active rather than being sequestered.',
      'The result is a variant reported as roughly ten-fold more potent than native IGF-1 in some assays, but with a short half-life — the opposite design philosophy to IGF-1 LR3, which is engineered for extended, systemic action. IGF-1 DES is a research compound (~7.4 kDa), widely used in cell culture, not FDA-approved, and prohibited in sport.',
    ],
    keyResearch: [
      'Reduced IGFBP binding — removing the N-terminal Gly-Pro-Glu tripeptide sharply lowers affinity for IGF-binding proteins, leaving more peptide free and active.',
      'High local potency — reported roughly ten-fold more potent than native IGF-1 in some assays, with a short duration of action.',
      'Compared to IGF-1 LR3 — DES is short-acting and locally potent; LR3 is engineered (R3 substitution + N-terminal extension) for prolonged systemic activity.',
      'Cell-culture use — used as a serum supplement where IGFBP-independent activity is wanted.',
      'Preclinical / prohibited in sport — not FDA-approved; WADA-banned.',
    ],
    faqs: [
      {
        q: 'What is IGF-1 DES?',
        a: 'IGF-1 DES (DES(1-3)IGF-1) is a shortened form of IGF-1 missing its first three amino acids, which greatly reduces IGF-binding-protein binding and increases its local potency.',
      },
      {
        q: 'How is it different from IGF-1 LR3?',
        a: 'Both reduce IGFBP binding, but DES does it by truncation and is short-acting and locally potent, whereas LR3 adds modifications for long, systemic action.',
      },
      {
        q: 'Why does removing three amino acids matter so much?',
        a: 'The N-terminal tripeptide is part of what IGF-binding proteins grip; without it the peptide escapes sequestration and stays free and active.',
      },
      {
        q: 'Is IGF-1 DES approved?',
        a: 'No. It is a research compound (also common in cell culture), not FDA-approved, and prohibited in sport. This page is a research and educational reference.',
      },
    ],
    sequence: 'TLCGAELVDALQFVCGDRGFYFNKPTGYGSSSRRAPQTGIVDECCFRSCDLRRLEMYCAPLKPAKSA',
    molecularWeight: 7371.5,
    cas: '112603-35-7',
    storage:
      'Lyophilized: store frozen and protected from light. Reconstituted: refrigerate at 2–8 °C and minimize freeze–thaw — a folded, disulfide-bonded protein.',
    handling:
      'A disulfide-bonded protein sensitive to heat, agitation, and freeze–thaw. Reconstitute gently (swirl, do not shake).',
  },
  {
    slug: 'mgf',
    name: 'MGF (Mechano Growth Factor)',
    aliases: ['Mechano Growth Factor', 'IGF-1Ec', 'IGF-1 Ec'],
    categories: ['growth-hormone'],
    shortDescription: 'A splice variant of IGF-1 expressed after muscle damage; studied for satellite-cell activation.',
    description:
      'MGF is the IGF-1Ec splice variant — produced locally in muscle after mechanical overload or injury. Its distinct C-terminal E-peptide is studied for activating satellite cells, upstream of IGF-1’s hypertrophic role.',
    mechanism: 'Local IGF-1 splice variant; the E-peptide activates muscle satellite (stem) cells, complementing IGF-1-receptor signaling.',
    researchAreas: ['Muscle repair', 'Satellite-cell activation'],
    background: [
      'Mechano growth factor (MGF) is a splice variant of IGF-1, also called IGF-1Ec. A 49-base-pair insert in exon 5 introduces a reading-frame shift, producing a distinct C-terminal peptide (the "E-domain") not found in the main circulating IGF-1 isoform.',
      'MGF is expressed rapidly and locally in muscle after mechanical overload or damage — the experimental basis was established by Geoffrey Goldspink and colleagues (UCL) beginning in the late 1990s. Its proposed role is to begin repair by activating satellite cells before differentiation, complementing the longer-acting hypertrophic signal of IGF-1 itself. It is a research compound, not FDA-approved.',
    ],
    keyResearch: [
      'Satellite-cell activation — the E-peptide is proposed to act upstream, promoting satellite-cell proliferation before differentiation.',
      'Damage-induced expression — produced locally and rapidly after mechanical overload or muscle injury (McKoy, Ashley, Yang et al., 1999).',
      'Splice-variant origin — an exon-5 insert gives IGF-1Ec a distinct C-terminal peptide versus the main IGF-1 isoform.',
      'Compared to IGF-1 LR3 — MGF is local and transient, driving satellite-cell activation; IGF-1 LR3 is systemic and long-acting, driving hypertrophy. The two are sequenced rather than combined.',
      'Preclinical / prohibited in sport — not FDA-approved; WADA-banned.',
    ],
    faqs: [
      {
        q: 'What is MGF?',
        a: 'MGF (mechano growth factor) is a splice variant of IGF-1 (IGF-1Ec) produced locally in muscle after damage. Its distinct E-peptide is studied for activating satellite cells.',
      },
      {
        q: 'How is MGF different from IGF-1?',
        a: 'MGF is a splice variant with a unique C-terminal peptide, expressed locally after mechanical stress. Where standard IGF-1 sustains hypertrophy systemically, MGF is studied for initiating repair by activating satellite cells.',
      },
      {
        q: 'How does MGF compare to IGF-1 LR3?',
        a: 'MGF is local and transient (satellite-cell activation); IGF-1 LR3 is systemic and long-acting (hypertrophy). They are generally studied in sequence rather than together.',
      },
      {
        q: 'Is MGF approved?',
        a: 'No. It is a research compound, not FDA-approved, and is prohibited in sport. This page is a research and educational reference.',
      },
    ],
    sequence: 'YQPPSTNKNTKSQRRKGSTFEERK',
    // C-terminal E-domain peptide of the IGF-1Ec splice isoform (UniProt P05019-4,
    // the exon-5 frameshift tail). Average mass of the unmodified free-acid 24-mer.
    molecularWeight: 2868.2,
    uniprotId: 'P05019',
    storage:
      'Lyophilized: store frozen and protected from light. Reconstituted: refrigerate at 2–8 °C and minimize freeze–thaw.',
    handling:
      'Reconstitute gently and avoid shaking; protect from heat and light. PEGylated forms (PEG-MGF) are handled similarly but differ in half-life.',
  },
  {
    slug: 'cjc-1295-no-dac',
    name: 'CJC-1295 (no DAC)',
    aliases: ['Modified GRF (1-29)', 'Mod GRF 1-29'],
    categories: ['growth-hormone'],
    shortDescription: 'Modified GHRH(1-29) analog with short plasma half-life.',
    description:
      'CJC-1295 without DAC is a 30-amino-acid analog of GHRH(1-29) with four substitutions that improve stability against DPP-4. Half-life ~30 minutes; commonly studied alongside GHRPs for pulsatile GH release.',
    mechanism: 'GHRH receptor agonism on pituitary somatotrophs.',
    researchAreas: ['GH pulsatility', 'Body composition models'],
    background: [
      'CJC-1295 without DAC — also called Modified GRF(1-29) — is a 30-amino-acid analog of the first 29 residues of growth-hormone-releasing hormone (GHRH). Four amino-acid substitutions improve stability against the enzyme DPP-4 while preserving GHRH-receptor activity.',
      'Without the Drug Affinity Complex (DAC), its plasma half-life is short — on the order of 30 minutes — so it produces a brief GH pulse. It is commonly studied alongside a GHRP such as ipamorelin, where the two receptor classes act synergistically. It is not FDA-approved.',
    ],
    keyResearch: [
      'Pulsatile GH release — GHRH-receptor agonism studied for short, physiologic GH pulses.',
      'DPP-4 resistance — substitutions extend stability versus native GHRH(1-29).',
      'GHRP synergy — frequently paired with ghrelin-receptor agonists for amplified release.',
      'Body composition — examined in models for lean-mass and fat endpoints.',
      'Not FDA-approved — research compound.',
    ],
    faqs: [
      {
        q: 'What is CJC-1295 (no DAC)?',
        a: 'It is a stabilized GHRH(1-29) analog (Modified GRF 1-29) studied for short, pulsatile growth-hormone release.',
      },
      {
        q: 'What does "no DAC" mean?',
        a: 'DAC (Drug Affinity Complex) is an albumin-binding addition that greatly extends half-life. Without it, the peptide acts briefly, producing a short GH pulse.',
      },
      {
        q: 'Why is it studied with GHRPs?',
        a: 'GHRH analogs and ghrelin-receptor agonists (GHRPs) act on different receptors; combining them is studied for synergistic GH release.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound, not FDA-approved. This page is a research and educational reference.',
      },
    ],
    sequence: 'YADAIFTQSYRKVLAQLSARKLLQDILSR',
    // Modified GRF(1-29): D-Ala2, Gln8, Ala15, Leu27 vs native GHRH(1-29); C-terminal amide.
    molecularWeight: 3367.9,
    molecularFormula: 'C152H252N44O42',
    // PubChem CID 56841945 — the bare 29-mer amide (no DAC). Auto-enrichment
    // matched the ambiguous name "CJC-1295" to the DAC conjugate (CID 91971820,
    // 3647.2 Da); these inline values pin the correct no-DAC molecule.
    pubchemCid: 56841945,
  },
  {
    slug: 'cjc-1295-with-dac',
    name: 'CJC-1295 (with DAC)',
    aliases: ['CJC-1295 DAC'],
    categories: ['growth-hormone'],
    shortDescription: 'Long-acting GHRH analog with a Drug Affinity Complex for albumin binding.',
    description:
      'Adds a maleimidopropionic acid (DAC) moiety to modified GRF(1-29), enabling covalent binding to serum albumin and extending half-life to roughly 6–8 days.',
    mechanism: 'GHRH receptor agonism with albumin-mediated extended exposure.',
    researchAreas: ['Sustained GH release', 'IGF-1 elevation'],
    background: [
      'CJC-1295 with DAC adds a Drug Affinity Complex — a maleimidopropionic acid group — to Modified GRF(1-29), allowing the peptide to bind covalently to serum albumin. This extends its half-life to roughly 6–8 days, replacing the brief pulse of the no-DAC form with prolonged elevation.',
      'The trade-off studied in the literature is physiologic: sustained GHRH-receptor exposure raises baseline GH and IGF-1 but blunts the natural pulsatility of the GH axis. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Sustained exposure — albumin binding extends half-life to roughly 6–8 days (Teichman et al., 2006, J Clin Endocrinol Metab).',
      'GH / IGF-1 elevation — in early human study a single dose produced dose-dependent ~2–10-fold mean GH elevations and sustained IGF-1 increases lasting about 9–11 days.',
      'Pulsatility trade-off — continuous exposure raises baseline GH and IGF-1 but blunts the body’s natural pulsatile pattern.',
      'Compared to sermorelin / no-DAC — the same GHRH(1-29) backbone, but the DAC converts a minutes-long pulse into multi-day elevation.',
      'Not FDA-approved — research compound.',
    ],
    faqs: [
      {
        q: 'What is CJC-1295 with DAC?',
        a: 'A long-acting GHRH analog whose Drug Affinity Complex binds albumin, extending its half-life to roughly a week for sustained GH and IGF-1 elevation.',
      },
      {
        q: 'How does it differ from the no-DAC version?',
        a: 'The no-DAC form produces a brief GH pulse; the DAC form gives prolonged elevation by binding albumin, at the cost of natural pulsatility.',
      },
      {
        q: 'What is a Drug Affinity Complex?',
        a: 'A chemical group that lets the peptide covalently attach to serum albumin, dramatically slowing its clearance.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    molecularWeight: 3647.2,
    molecularFormula: 'C165H269N47O46',
    // PubChem CID 91971820 — modified GRF(1-29) carrying the maleimidopropionyl
    // Drug Affinity Complex on a Lys residue. The bare no-DAC 29-mer amide is a
    // different molecule (CID 56841945, ~3367.9 Da) — see cjc-1295-no-dac.
    pubchemCid: 91971820,
    // Same 29-residue backbone as the no-DAC peptide. The maleimide is on a lysine.
    sequence: 'YADAIFTQSYRKVLAQLSARKLLQDILSR (DAC on a lysine; not in the charge model)',
  },
  {
    slug: 'ipamorelin',
    name: 'Ipamorelin',
    categories: ['growth-hormone'],
    shortDescription: 'Selective ghrelin receptor agonist (GHRP) with minimal cortisol / prolactin release.',
    description:
      'Ipamorelin is a pentapeptide GHRP that selectively activates the GHS-R1a (ghrelin) receptor, releasing growth hormone with minimal impact on ACTH, cortisol, or prolactin.',
    mechanism: 'Selective GHS-R1a agonism.',
    researchAreas: ['GH secretion studies', 'Pituitary function'],
    background: [
      'Ipamorelin is a pentapeptide growth-hormone-releasing peptide (GHRP) that selectively activates the ghrelin receptor (GHS-R1a) on pituitary somatotrophs. Its defining feature is selectivity: it releases GH with minimal effect on ACTH, cortisol, or prolactin compared with earlier GHRPs.',
      'Because of that clean profile, it is one of the most studied GHRPs in the research literature and is frequently paired with a GHRH analog such as CJC-1295. It is not FDA-approved.',
    ],
    keyResearch: [
      'Selective GH release — characterized as the first GHRP to release GH without meaningfully raising ACTH, cortisol, or prolactin (Raun et al., 1998).',
      'GHRH synergy — commonly studied alongside GHRH analogs (CJC-1295 / sermorelin) for amplified, pulse-preserving release.',
      'Compared to hexarelin — trades raw potency for selectivity: hexarelin releases more GH per dose but recruits cortisol / prolactin and desensitizes the receptor faster.',
      'Lower desensitization — its clean receptor profile is studied as more sustainable over repeated exposure.',
      'Not FDA-approved — research compound.',
    ],
    faqs: [
      {
        q: 'What is ipamorelin?',
        a: 'Ipamorelin is a selective ghrelin-receptor agonist (a GHRP) studied for growth-hormone release with minimal effect on cortisol or prolactin.',
      },
      {
        q: 'How is it different from other GHRPs?',
        a: 'Its selectivity — releasing GH without significantly raising ACTH, cortisol, or prolactin — distinguishes it from earlier, less selective GHRPs.',
      },
      {
        q: 'Why is it paired with CJC-1295?',
        a: 'GHRPs and GHRH analogs act on separate receptors; combining them is studied for synergistic GH release.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    sequence: 'Aib-His-D-2-Nal-D-Phe-Lys-NH2',
    molecularWeight: 711.9,
    cas: '170851-70-4',
  },
  {
    slug: 'tesamorelin',
    name: 'Tesamorelin',
    aliases: ['Egrifta'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription: 'GHRH analog FDA-approved for HIV-associated lipodystrophy.',
    description:
      'Tesamorelin is a stabilized 44-amino-acid GHRH analog approved by the FDA in 2010 for reduction of excess abdominal fat in HIV-infected patients with lipodystrophy.',
    mechanism: 'GHRH receptor agonism → endogenous GH release.',
    researchAreas: ['Visceral adiposity', 'HIV-associated lipodystrophy', 'Cognition'],
    background: [
      'Tesamorelin is a stabilized 44-amino-acid analog of growth-hormone-releasing hormone (GHRH). By stimulating the pituitary to release endogenous GH, it preserves more of the body’s natural feedback than exogenous GH would.',
      'It is FDA-approved (Egrifta, 2010) specifically to reduce excess visceral abdominal fat in people with HIV-associated lipodystrophy. Beyond that indication it has been studied for visceral adiposity more broadly and, in research settings, for effects on cognition.',
    ],
    keyResearch: [
      'Visceral fat reduction — the approved use, lowering excess abdominal fat in HIV-associated lipodystrophy.',
      'GH axis — GHRH-receptor agonism raising endogenous GH and IGF-1.',
      'Cognition — examined in research for effects related to GH signaling.',
      'Hepatic fat — studied as a metabolic endpoint.',
      'FDA-approved (Egrifta) — for a specific HIV-related indication.',
    ],
    faqs: [
      {
        q: 'What is tesamorelin?',
        a: 'Tesamorelin is a GHRH analog FDA-approved (Egrifta) to reduce excess abdominal fat in people with HIV-associated lipodystrophy.',
      },
      {
        q: 'How does it work?',
        a: 'It stimulates the pituitary to release the body’s own growth hormone, rather than supplying GH directly.',
      },
      {
        q: 'What is it approved for?',
        a: 'Reduction of excess visceral abdominal fat in HIV-associated lipodystrophy. Other uses described here are research contexts, not approved indications.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this page is a research and educational reference, not medical advice or a dosing protocol.',
      },
    ],
    molecularWeight: 5135.9,
    cas: '218949-48-5',
    fdaApproved: true,
    // Human GHRH(1-44). The N-terminal trans-3-hexenoyl group is not in the letters.
    sequence:
      'YADAIFTNSYRKVLGQLSARKLLQDIMSRQQGESNQERGARARL (N-hexenoyl; C-terminal amide)',
  },
  {
    slug: 'sermorelin',
    name: 'Sermorelin',
    aliases: ['GRF 1-29', 'Geref'],
    categories: ['growth-hormone'],
    shortDescription: 'Truncated GHRH(1-29) — historically the first GHRH analog approved by the FDA.',
    description:
      'Sermorelin is the first 29 amino acids of endogenous GHRH and was approved by the FDA in 1990 (subsequently discontinued commercially) for diagnostic and pediatric GH deficiency use.',
    mechanism: 'GHRH receptor agonism.',
    researchAreas: ['GH axis evaluation', 'Pediatric GH deficiency (historical)'],
    background: [
      'Sermorelin is the first 29 amino acids of endogenous GHRH — the shortest fragment that retains full GH-releasing activity. As a GHRH-receptor agonist it prompts the pituitary to release the body’s own growth hormone.',
      'It was FDA-approved in 1990 (Geref) for diagnostic evaluation of pituitary GH reserve and for pediatric GH deficiency, but was later discontinued commercially. It remains a widely referenced GHRH analog in research.',
    ],
    keyResearch: [
      'GHRH-receptor agonism — binds GHRHR on pituitary somatotrophs, activating adenylyl cyclase / cAMP to drive endogenous GH synthesis and release.',
      'Physiologic pulsatility — the short half-life is a design feature, producing a discrete GH pulse that preserves somatostatin negative feedback rather than sustained elevation.',
      'GH-axis evaluation — historically used to test pituitary GH reserve; a former approved use in pediatric GH deficiency, since discontinued.',
      'Compared to CJC-1295 — the same GHRH(1-29) backbone; CJC-1295 stabilizes and (with DAC) extends it for multi-day action, trading pulsatility for duration.',
      'Discontinued commercially — referenced today as a research compound.',
    ],
    faqs: [
      {
        q: 'What is sermorelin?',
        a: 'Sermorelin is GHRH(1-29), the shortest active fragment of growth-hormone-releasing hormone, historically approved to assess and treat GH deficiency.',
      },
      {
        q: 'Is sermorelin still FDA-approved?',
        a: 'It was approved in 1990 (Geref) but later discontinued commercially. It is referenced today largely as a research compound.',
      },
      {
        q: 'How does it differ from CJC-1295?',
        a: 'CJC-1295 is a stabilized, longer-acting modification of the same GHRH(1-29) backbone; sermorelin is the unmodified fragment with a short half-life.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this page is a research and educational reference.',
      },
    ],
    sequence: 'YADAIFTNSYRKVLGQLSARKLLQDIMSR',
    molecularWeight: 3358,
    cas: '86168-78-7',
  },
  {
    slug: 'hexarelin',
    name: 'Hexarelin',
    categories: ['growth-hormone'],
    shortDescription: 'Synthetic hexapeptide GHRP with potent GH-releasing activity.',
    description:
      'Hexarelin is a synthetic GHRP-6 analog and a potent GH secretagogue with documented cardioprotective effects in preclinical models, mediated in part via CD36.',
    mechanism: 'GHS-R1a and CD36 agonism.',
    researchAreas: ['GH release', 'Cardioprotection models'],
    background: [
      'Hexarelin is a synthetic hexapeptide in the GHRP family — a close analog of GHRP-6 — and one of the more potent growth-hormone secretagogues studied. It activates the ghrelin receptor (GHS-R1a) on pituitary somatotrophs.',
      'A distinctive research thread is its action at the CD36 receptor, through which preclinical studies report cardioprotective effects independent of GH release. It is not FDA-approved.',
    ],
    keyResearch: [
      'Potent GH release — among the strongest GHRP secretagogues; at equivalent doses releases more GH than GHRP-2, GHRP-6, or ipamorelin.',
      'Cardioprotection — CD36-mediated effects studied in preclinical cardiac models, independent of GH release.',
      'Compared to ipamorelin — more potent but less selective: hexarelin can elevate cortisol and prolactin where ipamorelin does not.',
      'Receptor desensitization — its broader, stronger activation shows greater tolerance / desensitization with sustained exposure.',
      'Not FDA-approved — research compound.',
    ],
    faqs: [
      {
        q: 'What is hexarelin?',
        a: 'Hexarelin is a potent synthetic GHRP (a GHRP-6 analog) studied for growth-hormone release and, separately, cardioprotective effects.',
      },
      {
        q: 'What is the CD36 connection?',
        a: 'Beyond GH release, hexarelin binds the CD36 receptor, through which preclinical studies report cardioprotective activity.',
      },
      {
        q: 'How does it compare with ipamorelin?',
        a: 'Both are GHRPs, but hexarelin is more potent and less selective; ipamorelin is valued for releasing GH with minimal cortisol or prolactin effect.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    sequence: 'His-D-2-MeTrp-Ala-Trp-D-Phe-Lys-NH2',
    cas: '140703-51-1',
  },
  {
    slug: 'ghrp-2',
    name: 'GHRP-2',
    aliases: ['Pralmorelin', 'KP-102', 'GPA-748'],
    categories: ['growth-hormone'],
    shortDescription:
      'Second-generation synthetic GHRP; a potent ghrelin-receptor agonist approved in Japan as a diagnostic for GH deficiency.',
    description:
      'GHRP-2 (pralmorelin) is a synthetic hexapeptide growth-hormone secretagogue that activates the GHS-R1a (ghrelin) receptor on pituitary somatotrophs. More potent than its predecessor GHRP-6, it is one of the very few GHRPs to reach regulatory approval anywhere — used in Japan as a single-injection diagnostic test of pituitary GH reserve.',
    mechanism: 'GHS-R1a (ghrelin receptor) agonism → pulsatile GH release.',
    researchAreas: ['GH secretion studies', 'GH-deficiency diagnostics', 'Pituitary function'],
    background: [
      'GHRP-2 is a second-generation growth-hormone-releasing peptide, developed after GHRP-6 as researchers tuned the original hexapeptide for greater potency. Like the rest of the family it activates the ghrelin receptor (GHS-R1a) on pituitary somatotrophs, driving a discrete pulse of endogenous growth hormone rather than supplying GH directly.',
      'It occupies an unusual place among research GHRPs: it is actually an approved drug in Japan (as pralmorelin), where a single injection is used to test whether the pituitary can release GH — a diagnostic for growth-hormone deficiency. It is not FDA-approved in the United States. Compared with GHRP-6 it releases more GH per dose and provokes noticeably less of GHRP-6’s hallmark hunger, though it is less selective than ipamorelin and can transiently raise cortisol and prolactin.',
    ],
    keyResearch: [
      'Potent GH release — a second-generation GHRP engineered from GHRP-6 for greater potency; releases GH via GHS-R1a with a stronger response per dose.',
      'Approved diagnostic (Japan) — marketed as pralmorelin for a single-injection test of pituitary GH reserve; one of the very few GHRPs approved anywhere.',
      'Less appetite than GHRP-6 — retains ghrelin-receptor agonism but with markedly less of the acute hunger GHRP-6 is known for.',
      'Cortisol / prolactin — less selective than ipamorelin: at higher doses it can transiently raise ACTH, cortisol, and prolactin.',
      'Not FDA-approved — a research compound in the US; commonly studied alongside a GHRH analog (CJC-1295 / sermorelin) for complementary, pulse-preserving release.',
    ],
    faqs: [
      {
        q: 'What is GHRP-2?',
        a: 'GHRP-2 (pralmorelin) is a synthetic hexapeptide that stimulates the pituitary to release growth hormone by activating the ghrelin receptor. In Japan it is an approved diagnostic for GH deficiency.',
      },
      {
        q: 'How is GHRP-2 different from GHRP-6?',
        a: 'GHRP-2 is the more potent, more refined successor: it releases more GH per dose and causes much less of the sharp hunger GHRP-6 is known for.',
      },
      {
        q: 'How does it compare with ipamorelin?',
        a: 'Both are GHRPs, but ipamorelin is prized for releasing GH with minimal cortisol or prolactin; GHRP-2 is more potent yet less selective.',
      },
      {
        q: 'Is GHRP-2 FDA-approved?',
        a: 'No. It is approved in Japan as a diagnostic (pralmorelin) but is not FDA-approved; in the US it is a research compound. This page is a research and educational reference.',
      },
    ],
    sequence: 'D-Ala-D-2-Nal-Ala-Trp-D-Phe-Lys-NH2',
    molecularWeight: 817.99,
    molecularFormula: 'C45H55N9O6',
    cas: '158861-67-7',
    pubchemCid: 6918245,
  },
  {
    slug: 'ghrp-6',
    name: 'GHRP-6',
    aliases: ['Growth Hormone Releasing Peptide-6', 'Growth hormone-releasing hexapeptide', 'GHRP'],
    categories: ['growth-hormone'],
    shortDescription:
      'The original growth-hormone-releasing peptide — the tool compound that led scientists to the ghrelin receptor and, ultimately, to ghrelin itself.',
    description:
      'GHRP-6 is the first-generation growth-hormone-releasing peptide and the historical starting point of the entire GHRP field. A synthetic hexapeptide that activates the GHS-R1a (ghrelin) receptor, it is pivotal beyond its own effects: the hunt for the receptor GHRP-6 bound led to the 1996 cloning of the GH-secretagogue receptor and, in 1999, to the discovery of its natural ligand, ghrelin.',
    mechanism: 'GHS-R1a (ghrelin receptor) agonism → GH release and appetite stimulation.',
    researchAreas: ['GH secretion studies', 'Ghrelin-receptor biology', 'Appetite regulation'],
    background: [
      'GHRP-6 is where the story of this whole class begins. Grown out of Cyril Bowers’ work on enkephalin-derived peptides, it was among the first peptides shown to release growth hormone through a receptor entirely separate from GHRH. That receptor was an orphan — no one knew its natural ligand — and GHRP-6 became the pharmacological probe used to find it.',
      'The payoff was foundational: in 1996 the GH-secretagogue receptor (GHS-R1a) was cloned, and in 1999 its endogenous ligand, the stomach hormone ghrelin, was identified — reframing GHRP-6 in hindsight as a synthetic mimic of a hormone that had not yet been discovered. Pharmacologically, GHRP-6’s other signature is appetite: it is the GHRP most associated with a sharp, ghrelin-like spike in hunger, which itself became a research tool for probing feeding circuits. It is not FDA-approved.',
    ],
    keyResearch: [
      'Discovery tool — the probe compound whose target hunt led to cloning the GH-secretagogue receptor (GHS-R1a, 1996) and identifying ghrelin (1999).',
      'GH release via a non-GHRH pathway — helped establish that a peptide could release GH through a receptor separate from the GHRH receptor.',
      'Appetite stimulation — the GHRP most strongly associated with acute, ghrelin-like hunger; used to study feeding and energy-balance circuits.',
      'Compared to GHRP-2 / ipamorelin — the original and least selective of the family; newer GHRPs were engineered from it for more GH per dose (GHRP-2) or fewer off-target effects (ipamorelin).',
      'Not FDA-approved — a research compound; often studied with a GHRH analog for complementary release.',
    ],
    faqs: [
      {
        q: 'What is GHRP-6?',
        a: 'GHRP-6 is the first growth-hormone-releasing peptide — a synthetic hexapeptide that releases GH by activating the ghrelin receptor, and the compound whose study led to the discovery of that receptor and of ghrelin itself.',
      },
      {
        q: 'Why is GHRP-6 historically important?',
        a: 'It was the pharmacological probe used to identify the GH-secretagogue receptor (cloned 1996) and its natural hormone, ghrelin (1999) — making it foundational to a whole area of endocrinology.',
      },
      {
        q: 'Why does GHRP-6 cause hunger?',
        a: 'It activates the ghrelin receptor, and ghrelin is the body’s hunger signal; GHRP-6 is the GHRP most associated with a sharp increase in appetite.',
      },
      {
        q: 'How does it compare with GHRP-2 and ipamorelin?',
        a: 'GHRP-6 is the original and least selective; GHRP-2 was tuned for more potency and less hunger, and ipamorelin for GH release with minimal cortisol or prolactin.',
      },
      {
        q: 'Is GHRP-6 approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    sequence: 'His-D-Trp-Ala-Trp-D-Phe-Lys-NH2',
    molecularWeight: 873.03,
    molecularFormula: 'C46H56N12O6',
    cas: '87616-84-0',
    pubchemCid: 4345065,
  },
  {
    slug: 'mk-677',
    name: 'MK-677',
    aliases: ['Ibutamoren', 'Ibutamoren mesylate', 'MK-0677', 'L-163,191'],
    categories: ['growth-hormone'],
    shortDescription:
      'An orally active, non-peptide ghrelin-receptor agonist and growth-hormone secretagogue — a small molecule catalogued alongside the GH peptides.',
    description:
      'MK-677 (ibutamoren) is a small molecule — not a peptide — that mimics ghrelin at the GHS-R1a receptor to raise growth hormone and IGF-1. Its defining feature is that it works by mouth and lasts about a day, where the peptide GH secretagogues must be injected — which is why it is almost always catalogued alongside them despite belonging to a different chemical class.',
    mechanism: 'Oral GHS-R1a (ghrelin receptor) agonism → sustained increase in GH and IGF-1.',
    researchAreas: ['GH/IGF-1 axis', 'Body composition', 'Bone density', 'Sleep'],
    background: [
      'MK-677 is the odd one out among growth-hormone secretagogues: chemically it is a non-peptide small molecule (a spiroindoline built for oral activity), yet functionally it does the same job as the GHRP peptides — it activates the ghrelin receptor to release growth hormone. It was developed by Merck in the 1990s in the search for an orally available GH secretagogue, and it succeeded where peptides could not: a single oral dose raises GH and IGF-1 for roughly 24 hours.',
      'That practicality is exactly why it sits in this catalog next to the peptide secretagogues — researchers treat them as interchangeable tools even though MK-677 is not a peptide. It has been studied in humans for body composition, bone density, and sleep, and reached late-stage trials (for example in older adults and for hip-fracture recovery) without gaining approval. It is a research compound, not FDA-approved, and prohibited in sport.',
    ],
    keyResearch: [
      'Oral GH secretagogue — a non-peptide ghrelin-receptor agonist active by mouth, raising GH and IGF-1 for about 24 hours per dose.',
      'Body composition — studied in humans for lean-mass and metabolic effects via sustained GH / IGF-1 elevation.',
      'Bone & sleep — examined for bone-density and slow-wave-sleep effects in clinical research.',
      'Not a peptide — a small molecule catalogued alongside the peptide secretagogues (ipamorelin, GHRP-2 / GHRP-6) for its shared mechanism.',
      'Preclinical / prohibited in sport — reached late-stage trials without approval; WADA-banned; not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is MK-677?',
        a: 'MK-677 (ibutamoren) is an orally active, non-peptide ghrelin-receptor agonist that raises growth hormone and IGF-1 — a small molecule that does the same job as the injectable GHRP peptides.',
      },
      {
        q: 'Is MK-677 a peptide?',
        a: 'No. It is a small molecule, not a peptide, but it is catalogued alongside the peptide GH secretagogues because it shares their ghrelin-receptor mechanism and is used the same way.',
      },
      {
        q: 'How is it different from GHRP-2 or ipamorelin?',
        a: 'It hits the same receptor, but it is orally active and long-lasting (about 24 hours), whereas the GHRP peptides are injected and act in short pulses.',
      },
      {
        q: 'Is MK-677 approved?',
        a: 'No — it reached late-stage trials but was never approved, and it is prohibited in sport. This page is a research and educational reference.',
      },
    ],
    molecularWeight: 528.67,
    molecularFormula: 'C27H36N4O5S',
    cas: '159634-47-6',
    pubchemCid: 178024,
  },
  {
    slug: 'myostatin',
    name: 'Myostatin (GDF-8)',
    aliases: ['GDF-8', 'Growth differentiation factor 8', 'MSTN'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'The body’s brake on muscle growth — a TGF-β-family growth factor whose inhibition is the leading strategy to preserve muscle, including during GLP-1 weight loss.',
    description:
      'Myostatin (GDF-8) is the molecule that limits how much muscle you build. A member of the TGF-β superfamily, it is a negative regulator of skeletal-muscle mass: secreted by muscle itself, it signals muscle to stop growing. That makes myostatin unusual in this catalog — the therapeutic interest is almost entirely in blocking it, not supplying it — and it has become a forward-looking target precisely because the GLP-1 era exposed a problem myostatin inhibition could solve.',
    mechanism:
      'Synthesized as a precursor and processed to a disulfide-linked dimer that signals through the activin type II receptors (ActRIIB) and the Smad2/3 pathway to suppress muscle-fiber growth. Removing or blocking myostatin releases that brake, increasing muscle mass; follistatin is a natural antagonist of this signal.',
    researchAreas: [
      'Muscle growth',
      'Body composition',
      'Sarcopenia',
      'Muscular dystrophy',
      'GLP-1 muscle preservation',
    ],
    background: [
      'Myostatin is best understood by what happens when it is missing. Cattle breeds with loss-of-function mutations — the "double-muscled" Belgian Blue — are dramatically more muscular; so are myostatin-null mice, a strain of "bully whippets," and, in a well-documented 2004 case, a human child with a myostatin mutation born unusually strong. The lesson is consistent across species: myostatin is a brake, and releasing it builds muscle. That is why the drug development around it aims to inhibit the pathway — with antibodies, ligand traps, and receptor blockers — rather than administer the growth factor.',
      'The clinical targets were originally the diseases of muscle loss: muscular dystrophies, sarcopenia (age-related muscle wasting), and cachexia. Results have been mixed — blocking myostatin reliably adds muscle mass, but translating that into durable strength and function has proven harder — which is the honest state of the field.',
      'The forward-looking turn is metabolic. The GLP-1 and dual/triple-agonist drugs produce large weight loss, but a substantial fraction of that loss is lean muscle, not just fat — a growing concern about the *quality* of weight loss as these drugs scale. Myostatin-pathway inhibition is the leading strategy to preserve or build muscle alongside that fat loss, and combinations of incretin agonists with muscle-sparing agents are an active frontier. This is the real "next chapter" beyond first-generation GLP-1 fat loss: not just losing weight, but keeping the muscle.',
      'It is also a doping and hype target — "myostatin blockers" are marketed well ahead of the evidence, and the pathway is banned in sport. As a reference entry, myostatin is the target and the science; specific inhibitor drugs are described as research and investigational, not endorsements.',
    ],
    keyResearch: [
      'Negative regulator of muscle — loss of myostatin (cattle, mice, dogs, a human case) produces dramatic muscle overgrowth.',
      'Inhibition as the therapeutic angle — antibodies, ligand traps, and receptor blockers aim to release the brake, not supply the factor.',
      'Muscle-wasting disease — studied in muscular dystrophy, sarcopenia, and cachexia; mass gains are more reliable than functional gains so far.',
      'GLP-1 muscle preservation — a leading strategy to counter the lean-mass loss that accompanies incretin-driven weight loss (the forward-looking use).',
      'ActRIIB/Smad signaling — myostatin acts through activin receptors; follistatin is its natural antagonist.',
      'Not an approved drug — no myostatin-targeting therapy is broadly approved; agents remain investigational.',
    ],
    faqs: [
      {
        q: 'What is myostatin?',
        a: 'Myostatin (GDF-8) is a TGF-β-family growth factor that limits skeletal-muscle growth — the body’s brake on muscle mass. Most therapeutic interest is in blocking it to increase muscle, not in administering it.',
      },
      {
        q: 'Why is myostatin relevant to GLP-1 weight loss?',
        a: 'GLP-1 and related drugs cause large weight loss that includes significant muscle, not just fat. Inhibiting the myostatin pathway is the leading approach to preserve muscle during that weight loss — a major forward-looking direction.',
      },
      {
        q: 'Do myostatin blockers work?',
        a: 'Blocking myostatin reliably increases muscle mass in studies, but translating that into lasting strength and function has been inconsistent. No myostatin-targeting drug is broadly approved; they remain investigational.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Myostatin-targeting agents are investigational and, as a pathway, are banned in sport.',
      },
    ],
    molecularWeight: 12400,
    uniprotId: 'O14793',
    fdaApproved: false,
    storage:
      'As a research protein, recombinant myostatin/GDF-8 is handled like other growth factors — stored frozen as lyophilized powder, kept cold and protected from repeated freeze–thaw once reconstituted.',
    handling:
      'A disulfide-linked dimeric protein sensitive to heat, repeated freeze–thaw, and agitation, any of which can disrupt the dimer and reduce activity.',
    synthesisNotes:
      'Myostatin is a processed, disulfide-linked dimer of the TGF-β superfamily — not a solid-phase synthetic peptide. Its mature monomer is ~12.4 kDa and the active form is a ~25 kDa dimer; because it is produced and processed in cells (and is studied as a target rather than supplied as a drug), it has no single small-molecule formula. Most therapeutics in this space are antibodies or engineered receptor traps, which are biologic-grade products in their own right.',
  },
  {
    slug: 'follistatin',
    name: 'Follistatin',
    aliases: ['FST', 'FS-288', 'FS-315', 'follistatin-344', 'follistatin-334', 'Follistatin 334', 'FS-334'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'A natural myostatin and activin antagonist — by neutralizing the muscle brake it is one of the most potent pro-muscle factors studied, and a doping and gene-therapy flashpoint.',
    description:
      'Follistatin is the body’s own counterweight to myostatin. It is a secreted glycoprotein that binds and neutralizes TGF-β-superfamily ligands — most importantly myostatin and activin — and by mopping up the signals that restrain muscle, it becomes one of the most powerful pro-muscle factors in the research literature. If myostatin is the brake on muscle growth, follistatin takes the foot off it.',
    mechanism:
      'Binds activin and myostatin with high affinity and sequesters them from their receptors, blocking the ActRIIB/Smad2/3 signaling that suppresses muscle growth. The net effect is disinhibition of muscle-fiber growth, studied as both a protein and a gene-therapy payload.',
    researchAreas: [
      'Muscle growth',
      'Muscular dystrophy',
      'Sarcopenia',
      'Body composition',
      'GLP-1 muscle preservation',
    ],
    background: [
      'Follistatin exists in the body precisely to oppose the activin/myostatin axis, and overexpressing it produces some of the most striking muscle-growth phenotypes in animal research — larger gains than knocking out myostatin alone, because follistatin blocks multiple inhibitory ligands at once. It occurs in several isoforms (the FS-288 and FS-315 forms differ in how tightly they bind to cell surfaces and heparan sulfate), and as a secreted glycoprotein it is a true biologic, not a synthetic peptide.',
      'Most of the serious work on follistatin has been as gene therapy: delivering a follistatin gene (often the FS-344 construct) to muscle has shown durable muscle growth in models and has been explored in early human trials for muscular dystrophies and inclusion-body myositis. That gene-therapy route — rather than injecting the protein — reflects both follistatin’s short half-life and the goal of sustained local expression.',
      'It shares the forward-looking metabolic angle with myostatin: as GLP-1-class drugs drive large weight loss that includes muscle, follistatin-based and myostatin-antagonist approaches are part of the strategy to protect lean mass and improve the *quality* of that weight loss. It is, equally, a doping and hype target — "follistatin" products are marketed far beyond the evidence, and the pathway is banned in sport.',
      'For a reference, follistatin is best framed honestly: a genuinely potent muscle-growth regulator with real promise in muscle-wasting disease and a real frontier role alongside metabolic drugs — but one whose most credible results come from gene therapy in research settings, not from the supplements and injectables sold under its name.',
    ],
    keyResearch: [
      'Potent muscle growth — neutralizing activin and myostatin disinhibits muscle, often exceeding myostatin knockout alone.',
      'Gene therapy — follistatin (FS-344) gene delivery has shown durable muscle growth in models and early human dystrophy/myositis trials.',
      'Muscle-wasting disease — studied across muscular dystrophies, sarcopenia, and cachexia.',
      'GLP-1 muscle preservation — part of the forward-looking strategy to protect lean mass during incretin-driven weight loss.',
      'Multiple isoforms — FS-288 vs FS-315 differ in cell-surface binding and bioavailability.',
      'Doping/hype caution — banned in sport; marketed products run well ahead of the evidence.',
    ],
    faqs: [
      {
        q: 'What is follistatin?',
        a: 'A secreted glycoprotein that binds and neutralizes myostatin and activin, removing the brakes on muscle growth. It is one of the most potent pro-muscle factors in research, studied mainly as a gene therapy.',
      },
      {
        q: 'How is follistatin different from myostatin?',
        a: 'Myostatin restrains muscle growth; follistatin blocks myostatin (and activin), so it does the opposite. Follistatin can exceed the muscle gains of removing myostatin alone because it neutralizes several inhibitory signals.',
      },
      {
        q: 'Does follistatin build muscle in humans?',
        a: 'The most credible results come from follistatin gene therapy in research and early trials, not from injectable proteins or supplements sold as "follistatin," which run ahead of the evidence. No follistatin therapy is broadly approved.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Follistatin-based approaches are investigational and the pathway is banned in sport.',
      },
    ],
    molecularWeight: 34000,
    uniprotId: 'P19883',
    fdaApproved: false,
    storage:
      'Recombinant follistatin is handled as a research glycoprotein — stored frozen as lyophilized powder, kept cold and protected from repeated freeze–thaw after reconstitution.',
    handling:
      'A glycosylated protein sensitive to heat, freeze–thaw, and agitation, which can aggregate it and reduce activity.',
    synthesisNotes:
      'Follistatin is a secreted glycoprotein (isoforms ~31–38 kDa with glycosylation), produced recombinantly in eukaryotic cells rather than by solid-phase synthesis; its mass varies with isoform and glycosylation, so it has no single molecular formula. Much of the credible therapeutic work uses follistatin gene delivery, characterized as a gene-therapy product, with the expressed protein verified by glycoprotein-grade analytics.',
  },
  {
    slug: 'apitegromab',
    unlisted: true, // hidden from catalog browse (antibody, SMA-focused); kept in data/sitemap/search
    name: 'Apitegromab',
    aliases: ['SRK-015'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'A monoclonal antibody that selectively blocks pro/latent myostatin — the muscle brake — studied to preserve lean mass during GLP-1 weight loss.',
    description:
      'Apitegromab is a fully human monoclonal antibody (Scholar Rock) and the first of the anti-myostatin biologics in this catalog. Where myostatin is the growth factor that brakes muscle and follistatin is the body’s natural antagonist, apitegromab is an engineered antagonist: an antibody that binds the inactive precursor forms of myostatin (pro- and latent myostatin) and prevents their activation. Its selectivity for those precursors — rather than mature myostatin or the related GDF11/activins — is its defining design feature.',
    mechanism:
      'Binds pro-myostatin and latent myostatin, blocking the proteolytic activation that releases mature, active myostatin. Lowering active myostatin disinhibits muscle growth via the ActRIIB/Smad pathway.',
    researchAreas: ['Spinal muscular atrophy', 'Muscle preservation', 'GLP-1 muscle preservation', 'Body composition'],
    background: [
      'Apitegromab’s lead program is in spinal muscular atrophy (SMA), where it is added on top of SMN-targeted therapy to build motor-relevant muscle. After a September 2025 Complete Response Letter tied to a routine inspection at a third-party (Novo Nordisk) manufacturing facility — not to the drug’s efficacy or safety — Scholar Rock resubmitted, and the FDA approved it on September 11, 2026 as Isembyld for SMA in patients 2 years and older already receiving an SMN2-targeted treatment.',
      'The same mechanism drives its forward-looking metabolic use. In the Phase 2 EMBRAZE trial (published in Nature Medicine, 2026), tirzepatide alone lost about 30% of its weight as lean mass; adding apitegromab preserved an additional 1.9 kg (~4.2 lb), or 54.9% of the lean mass that would otherwise have been lost, and was generally well tolerated — its precursor-selectivity framed as a potential tolerability advantage over broader myostatin/activin blockers. As a biologic it sits a full step beyond the protein hormones elsewhere in this catalog: an antibody (~150 kDa), produced in mammalian cells, designed to deplete a specific target. It is included here as the antibody arm of the myostatin axis that myostatin and follistatin introduce.',
    ],
    keyResearch: [
      'Precursor-selective — binds pro/latent myostatin rather than mature myostatin or GDF11/activins, the basis of its selectivity claim.',
      'GLP-1 muscle preservation — Phase 2 EMBRAZE (Nature Medicine, 2026): preserved 54.9% (~1.9 kg) of the lean mass otherwise lost when added to tirzepatide.',
      'SMA — FDA-approved September 2026 (Isembyld) as an add-on to SMN2-targeted treatment, after a 2025 facility-related Complete Response Letter.',
      'Antibody biologic — a ~150 kDa monoclonal antibody, the far end of the biologic spectrum from synthetic peptides.',
      'Approved for SMA only — every obesity and muscle-preservation use remains investigational.',
    ],
    faqs: [
      {
        q: 'What is apitegromab?',
        a: 'A monoclonal antibody that selectively blocks the precursor forms of myostatin, the growth factor that limits muscle. It is studied in spinal muscular atrophy and, in combination with GLP-1/GIP drugs, to preserve muscle during weight loss.',
      },
      {
        q: 'How is it different from blocking mature myostatin?',
        a: 'Apitegromab targets pro- and latent (inactive) myostatin before it is activated, rather than the mature protein — a selectivity intended to avoid hitting related factors and improve tolerability.',
      },
      {
        q: 'How much muscle did apitegromab preserve in the obesity trial?',
        a: 'In the Phase 2 EMBRAZE trial (Nature Medicine, 2026), participants on tirzepatide alone lost about 30% of their weight as lean mass. Adding apitegromab preserved an additional 1.9 kg (~4.2 lb) — 54.9% of the lean mass that would otherwise have been lost — and was generally well tolerated.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Apitegromab is FDA-approved only for spinal muscular atrophy (Isembyld, September 2026); its obesity and muscle-preservation uses are investigational.',
      },
    ],
    molecularWeight: 150000,
    fdaApproved: true,
    storage:
      'Monoclonal antibodies are stored refrigerated (2–8 °C), protected from light and freezing, and never shaken. Investigational handling follows the trial protocol.',
    handling:
      'A large folded, glycosylated antibody — sensitive to freezing, heat, and agitation, which can aggregate it. Aggregation is an immunogenicity concern.',
    synthesisNotes:
      'Apitegromab is a recombinant monoclonal antibody (~150 kDa) produced in mammalian cell culture — the most complex biologic class in this catalog, far removed from solid-phase peptide synthesis. Characterization is antibody-grade: glycan and charge-variant profiling, identity by mass spectrometry, and target-binding/cell-based potency, with host-cell-protein and endotoxin limits.',
  },
  {
    slug: 'trevogrumab',
    unlisted: true, // antibody; kept off catalog browse
    name: 'Trevogrumab',
    aliases: ['REGN1033'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'An anti-myostatin antibody (Regeneron) now studied in obesity combinations to cut lean-mass loss and deepen fat loss alongside semaglutide.',
    description:
      'Trevogrumab is a monoclonal antibody from Regeneron that neutralizes mature myostatin. After an earlier life in sarcopenia research, it has re-emerged squarely in the GLP-1 era: as a muscle-sparing add-on to incretin weight-loss drugs, and as one leg of a triple combination designed to maximize fat loss while protecting muscle.',
    mechanism:
      'Binds and neutralizes mature myostatin (GDF-8), removing its brake on muscle growth via the ActRIIB/Smad pathway. Used to offset the lean-mass loss that accompanies large GLP-1-driven weight loss.',
    researchAreas: ['Obesity', 'Muscle preservation', 'GLP-1 muscle preservation', 'Body composition'],
    background: [
      'Trevogrumab is the clearest worked example of the muscle-preservation thesis. Interim results from the Phase 2 COURAGE trial — presented at EASD in 2026 — found that roughly 35% of the weight lost on semaglutide alone was lean mass, and that adding trevogrumab preserved an estimated 50–80% of that otherwise-lost lean tissue while shifting more of the loss onto fat. The triple combination of semaglutide + trevogrumab + garetosmab (an anti-activin-A antibody) went furthest, preserving about 80.9% of the lean mass semaglutide alone would have cost — the most favorable body-composition profile of the arms — though the triplet came with a substantially higher rate of tolerability-driven discontinuations, the honest trade-off in the data.',
      'It is a monoclonal antibody (~150 kDa) and an investigational agent. Its inclusion rounds out the myostatin axis with a mature-myostatin neutralizer, complementing apitegromab’s precursor-selective approach.',
    ],
    keyResearch: [
      'GLP-1 muscle preservation — Phase 2 COURAGE: ~35% of semaglutide weight loss was lean mass; adding trevogrumab preserved an estimated 50–80% of it while deepening fat loss.',
      'Triple combination — semaglutide + trevogrumab + garetosmab gave the best body-composition profile (~80.9% of otherwise-lost lean mass preserved), but with more tolerability-driven discontinuations.',
      'Mature-myostatin neutralizer — binds active myostatin, complementing precursor-selective antibodies.',
      'Sarcopenia origins — earlier studied for age-related muscle loss before the obesity pivot.',
      'Investigational — not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is trevogrumab?',
        a: 'A Regeneron monoclonal antibody that neutralizes myostatin, studied as a muscle-sparing add-on to GLP-1 weight-loss drugs and in a triple combination with semaglutide and garetosmab.',
      },
      {
        q: 'What does adding it to semaglutide do?',
        a: 'In the Phase 2 COURAGE trial, about 35% of semaglutide-alone weight loss was lean mass; adding trevogrumab preserved an estimated 50–80% of that lean tissue while shifting more of the loss onto fat — the core "quality of weight loss" idea.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Trevogrumab is an investigational antibody, not an approved drug.',
      },
    ],
    molecularWeight: 150000,
    fdaApproved: false,
    storage:
      'Stored refrigerated (2–8 °C), protected from light and freezing, not shaken; investigational handling per trial protocol.',
    handling:
      'A large glycosylated antibody sensitive to freezing, heat, and agitation, which can cause aggregation.',
    synthesisNotes:
      'Trevogrumab is a recombinant monoclonal antibody (~150 kDa) made in mammalian cell culture, characterized with antibody-grade analytics (glycan/charge-variant profiling, mass spectrometry, binding/potency bioassay) — not a synthetic peptide.',
  },
  {
    slug: 'emugrobart',
    unlisted: true, // hidden from catalog browse (antibody, indications discontinued); kept in data/sitemap/search
    name: 'Emugrobart',
    aliases: ['GYM-329', 'RG6237', 'RG-70240'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'A "sweeping" anti-myostatin antibody (Roche/Chugai) that not only blocks but actively clears myostatin — a cautionary case after its rare-disease trials failed.',
    description:
      'Emugrobart is a humanized IgG1 monoclonal antibody developed by Chugai and Roche, and it is the most mechanistically distinctive entry on the myostatin axis. Beyond binding pro- and latent myostatin to block their activation, it uses a "sweeping antibody" design: pH-dependent binding that ferries captured myostatin into cells for degradation and then releases it, recycling the antibody to capture more. The intent is not just to block myostatin but to actively lower its levels.',
    mechanism:
      'Binds pro/latent myostatin to prevent activation, and via pH-dependent (recycling/sweeping) engineering accelerates clearance of bound myostatin — reducing the circulating pool rather than only neutralizing it in place.',
    researchAreas: ['Spinal muscular atrophy', 'FSHD', 'Obesity', 'Muscle preservation'],
    background: [
      'Emugrobart is also the catalog’s clearest honest-evidence cautionary tale. Its lead muscular-disease programs failed: in March 2026, Roche/Genentech discontinued development in spinal muscular atrophy (SMA) and facioscapulohumeral muscular dystrophy (FSHD) after the MANATEE trial showed no consistent benefit over risdiplam monotherapy. Notably, the company stated that the scientific rationale in obesity remained, and the Phase 2 obesity program was set to continue.',
      'That split — a failed rare-disease readout but a continuing metabolic program — is exactly the kind of nuance a credible reference should carry, against the marketing that treats every "myostatin antibody" as a guaranteed muscle-builder. Emugrobart is an investigational antibody (~150 kDa); its sweeping-clearance design is its scientific signature.',
    ],
    keyResearch: [
      'Sweeping/recycling design — pH-dependent binding actively clears myostatin rather than only blocking it.',
      'MANATEE failure — discontinued in SMA and FSHD (March 2026) after no consistent benefit over risdiplam.',
      'Obesity program continued — the metabolic rationale was retained even as rare-disease use was dropped.',
      'Pro/latent myostatin target — binds the inactive precursor forms.',
      'Investigational — not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is emugrobart?',
        a: 'A Roche/Chugai anti-myostatin antibody (GYM-329) with a "sweeping" design that actively clears myostatin. It was studied in muscular diseases and obesity.',
      },
      {
        q: 'What happened in its trials?',
        a: 'Its spinal muscular atrophy and FSHD programs were discontinued in March 2026 after the MANATEE trial showed no consistent benefit over standard therapy; the obesity program was reported to be continuing.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Emugrobart is an investigational antibody, not an approved drug.',
      },
    ],
    molecularWeight: 150000,
    fdaApproved: false,
    storage:
      'Stored refrigerated (2–8 °C), protected from light and freezing, not shaken; investigational handling per trial protocol.',
    handling:
      'A large glycosylated antibody sensitive to freezing, heat, and agitation, which can cause aggregation.',
    synthesisNotes:
      'Emugrobart is a humanized IgG1 monoclonal antibody (~150 kDa) produced in mammalian cell culture, engineered for pH-dependent recycling. Characterization is antibody-grade (glycan/charge-variant profiling, mass spectrometry, binding/potency bioassay) — not a synthetic peptide.',
  },
  {
    slug: 'garetosmab',
    unlisted: true, // antibody; kept off catalog browse
    name: 'Garetosmab',
    aliases: ['REGN2477', 'Pasatru', 'garetosmab-grts'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'An anti-activin-A antibody (Regeneron) — the first drug on the whole activin/myostatin axis to reach FDA approval (as Pasatru, for the rare bone disease FOP), and the activin-A leg of obesity muscle-preservation combinations.',
    description:
      'Garetosmab is a monoclonal antibody from Regeneron that neutralizes activin A — a TGF-β-superfamily ligand that, like myostatin, signals through the activin type II receptors. Blocking activin A widens the axis beyond myostatin alone, and garetosmab plays two roles in this catalog: in August 2026 it became the first agent on the entire activin/ActRII axis to win FDA approval (as Pasatru, for fibrodysplasia ossificans progressiva), and it is the third leg of the triple obesity combination.',
    mechanism:
      'Binds and neutralizes activin A, blocking its signaling through ActRII. In bone disease this prevents activin-A-driven abnormal ossification; in the metabolic setting, adding activin-A blockade to myostatin blockade and incretin therapy further shifts body composition toward fat loss with preserved muscle.',
    researchAreas: ['Fibrodysplasia ossificans progressiva', 'Obesity', 'Body composition', 'Muscle preservation'],
    background: [
      'Garetosmab’s lead indication is fibrodysplasia ossificans progressiva (FOP) — an ultra-rare disease in which soft tissue turns to bone, driven by activin A. Its Phase 3 OPTIMA trial was positive (roughly 90–94% reduction in new heterotopic bone lesions), and on August 19, 2026 the FDA approved it as Pasatru (garetosmab-grts) — the first and only approved FOP therapy shown to reduce both new bone lesions and flare-ups, and the first drug of the activin/myostatin axis to reach the market at all.',
      'That approval is for a rare bone disease, not for obesity; its metabolic use remains investigational. In that setting garetosmab is the activin-A arm of the semaglutide + trevogrumab + garetosmab triple combination, which produced the best body-composition profile in the Phase 2 COURAGE trial — preserving roughly 80% of the lean mass that semaglutide alone would have cost, though the triplet carried more tolerability-driven discontinuations. As an anti-activin-A antibody (~150 kDa), it illustrates that the "myostatin axis" is really a broader activin/ActRII network with multiple blockable nodes.',
    ],
    keyResearch: [
      'FOP — positive Phase 3 OPTIMA (~90–94% reduction in new abnormal bone lesions); the lead indication.',
      'FDA-approved — cleared as Pasatru (garetosmab-grts) on Aug 19, 2026 for FOP; the first agent on the activin/myostatin axis to reach approval.',
      'Anti-activin A — widens muscle/fat modulation beyond myostatin by blocking a related ActRII ligand.',
      'Triple combination — the activin-A leg of semaglutide + trevogrumab + garetosmab; the COURAGE triplet preserved ~80% of otherwise-lost lean mass.',
      'Investigational in obesity — the FOP approval does not cover metabolic or muscle-preservation use.',
    ],
    faqs: [
      {
        q: 'What is garetosmab?',
        a: 'A Regeneron monoclonal antibody that neutralizes activin A. It is FDA-approved as Pasatru (garetosmab-grts) for the rare bone disease FOP, and it is also studied as a component of an obesity triple-combination aimed at preserving muscle.',
      },
      {
        q: 'Is garetosmab FDA-approved?',
        a: 'Yes — for fibrodysplasia ossificans progressiva (FOP). The FDA approved it as Pasatru on August 19, 2026, making it the first drug of the activin/myostatin axis to reach the market. Its use in obesity or muscle preservation is investigational and not approved.',
      },
      {
        q: 'Why does an FOP drug appear alongside obesity compounds?',
        a: 'Activin A signals through the same ActRII receptors as myostatin. Blocking it both prevents abnormal bone formation in FOP and, combined with myostatin blockade and a GLP-1 drug, shifts weight loss toward fat while sparing muscle.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Garetosmab is FDA-approved for FOP only; its obesity and muscle-preservation uses are investigational.',
      },
    ],
    molecularWeight: 150000,
    fdaApproved: true,
    storage:
      'Stored refrigerated (2–8 °C), protected from light and freezing, not shaken; investigational handling per trial protocol.',
    handling:
      'A large glycosylated antibody sensitive to freezing, heat, and agitation, which can cause aggregation.',
    synthesisNotes:
      'Garetosmab is a recombinant monoclonal antibody (~150 kDa) produced in mammalian cell culture, characterized with antibody-grade analytics (glycan/charge-variant profiling, mass spectrometry, binding/potency bioassay) — not a synthetic peptide.',
  },
  {
    slug: 'bimagrumab',
    unlisted: true, // hidden from catalog browse (antibody, obesity trial terminated); kept in data/sitemap/search
    name: 'Bimagrumab',
    aliases: ['BYM338'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'An antibody that blocks the activin type II receptor itself — shutting off myostatin AND activin signaling at once; famous for adding muscle while cutting fat.',
    description:
      'Bimagrumab is a fully human monoclonal antibody that blocks the activin type II receptors (ActRIIA/ActRIIB) — the receptor every ligand on this axis must use. By acting at the receptor rather than on a single ligand, it shuts down myostatin and activin signaling simultaneously, which is why it produces the axis’s most striking body-composition effect: in trials it has both reduced fat and increased lean mass, an unusual combination for a weight-affecting drug.',
    mechanism:
      'Binds ActRIIA/ActRIIB and prevents their natural ligands (myostatin, activins, and related factors) from signaling. Blocking the shared receptor disinhibits muscle growth broadly while reducing fat mass.',
    researchAreas: ['Obesity', 'Type 2 diabetes', 'Muscle wasting', 'Body composition'],
    background: [
      'Bimagrumab’s history maps the whole field. It was developed (as BYM338, Novartis) for muscle-wasting conditions — sporadic inclusion body myositis (where its pivotal trial failed), sarcopenia, and COPD-related wasting — before a notable Phase 2 in type 2 diabetes showed it cut fat mass substantially while adding lean mass. That fat-down/muscle-up profile made it a centerpiece of the obesity muscle-preservation thesis: Versanis advanced it, and Eli Lilly acquired Versanis for roughly $2 billion in 2023 to pair it with tirzepatide.',
      'The honest update is that the path has not been smooth. Phase 2 data (2025) were striking: bimagrumab + semaglutide reached ~22.1% weight loss with about 92.8% of it from fat, versus ~15.7% weight loss and 71.8% fat for semaglutide alone, and bimagrumab monotherapy produced ~10.8% weight loss essentially entirely from fat. Yet in September 2025 Lilly terminated its Phase 2b study of bimagrumab + tirzepatide in type 2 diabetes, citing portfolio prioritization rather than a safety signal, while a separate Phase 2 in non-diabetic obesity continued toward a 2026 readout. As the receptor-level blocker of the axis, bimagrumab is the broadest-acting and the most-watched — and a reminder that even the most mechanistically compelling agent has to clear real trials. It is investigational for these uses.',
    ],
    keyResearch: [
      'Receptor-level blockade — targets ActRIIA/B, blocking myostatin and activin signaling together (broadest mechanism on the axis).',
      'Fat down, muscle up — bimagrumab monotherapy produced ~10.8% weight loss essentially all from fat; combined with semaglutide, ~22.1% weight loss with ~92.8% from fat (vs 71.8% for semaglutide alone).',
      'Commercial bet and setback — Lilly acquired Versanis (~$2B, 2023) but in Sept 2025 terminated its bimagrumab + tirzepatide Phase 2b in type 2 diabetes; a non-diabetic obesity study continued.',
      'Muscle-wasting origins — earlier developed for inclusion body myositis (pivotal trial failed), sarcopenia, and COPD.',
      'Investigational — not FDA-approved for obesity or muscle preservation.',
    ],
    faqs: [
      {
        q: 'What is bimagrumab?',
        a: 'A monoclonal antibody that blocks the activin type II receptor, shutting off both myostatin and activin signaling. It is notable for reducing fat while increasing muscle mass, and has been studied in obesity and type 2 diabetes.',
      },
      {
        q: 'How is it different from the myostatin antibodies?',
        a: 'The myostatin antibodies neutralize a ligand; bimagrumab blocks the shared receptor those ligands use, so it acts more broadly across the whole activin/myostatin axis.',
      },
      {
        q: 'Is bimagrumab approved for obesity?',
        a: 'No. Despite encouraging body-composition data and a major acquisition, it remains investigational, and at least one mid-stage obesity combination study was terminated.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Bimagrumab is an investigational antibody, not an approved drug.',
      },
    ],
    molecularWeight: 150000,
    fdaApproved: false,
    storage:
      'Stored refrigerated (2–8 °C), protected from light and freezing, not shaken; investigational handling per trial protocol.',
    handling:
      'A large glycosylated antibody sensitive to freezing, heat, and agitation, which can cause aggregation.',
    synthesisNotes:
      'Bimagrumab is a fully human recombinant monoclonal antibody (~150 kDa) produced in mammalian cell culture, characterized with antibody-grade analytics (glycan/charge-variant profiling, mass spectrometry, receptor-binding/cell-based potency) — not a synthetic peptide.',
  },
  {
    slug: 'mots-c',
    name: 'MOTS-c',
    categories: ['mitochondrial', 'longevity', 'metabolic'],
    shortDescription: 'Mitochondrially-encoded peptide with reported insulin-sensitizing activity.',
    description:
      'MOTS-c is a 16-amino-acid peptide encoded within the mitochondrial 12S rRNA region. Preclinical studies report improved insulin sensitivity, AMPK activation, and exercise capacity.',
    mechanism: 'AMPK activation; modulation of folate / methionine cycle.',
    researchAreas: ['Metabolic disease', 'Exercise physiology', 'Aging biology'],
    background: [
      'MOTS-c is a mitochondria-derived peptide: a 16-amino-acid sequence encoded within the mitochondrial 12S rRNA gene rather than the nuclear genome. It is one of a small family of peptides that the mitochondrion itself produces as signaling molecules.',
      'Preclinical research reports that MOTS-c activates the cellular energy sensor AMPK and influences the folate–methionine cycle, with downstream effects on insulin sensitivity and exercise capacity. Its expression declines with age, fueling interest in metabolic and aging research.',
    ],
    keyResearch: [
      'AMPK activation — studied as a regulator of cellular energy metabolism.',
      'Insulin sensitivity — reported improvements in metabolic models.',
      'Exercise physiology — examined for exercise capacity and metabolic flexibility.',
      'Aging biology — expression declines with age, a focus of longevity research.',
      'Preclinical — not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is MOTS-c?',
        a: 'MOTS-c is a mitochondria-derived peptide encoded in mitochondrial DNA, studied for effects on energy metabolism, insulin sensitivity, and exercise capacity.',
      },
      {
        q: 'What does "mitochondria-derived" mean?',
        a: 'Unlike most peptides, which are encoded by the nuclear genome, MOTS-c is encoded within the mitochondrial genome and acts as a signaling molecule.',
      },
      {
        q: 'What is it studied for?',
        a: 'Research focuses on AMPK activation, insulin sensitivity, exercise physiology, and aging biology, largely in preclinical models.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    sequence: 'MRWQEMGYIFYPRKLR',
    molecularWeight: 2174.6,
  },
  {
    slug: 'humanin',
    name: 'Humanin',
    aliases: ['HN', 'MT-RNR2 peptide'],
    categories: ['mitochondrial', 'longevity'],
    shortDescription:
      'A 24-amino-acid mitochondrial-derived peptide with cytoprotective, anti-apoptotic activity — a companion to MOTS-c on the mitochondrial-signaling frontier.',
    description:
      'Humanin was the first mitochondrial-derived peptide discovered — a 24-amino-acid peptide encoded not in the nuclear genome but within the mitochondrial 16S ribosomal RNA gene. It is cytoprotective and anti-apoptotic: it was originally identified for protecting neurons against Alzheimer’s-related toxicity, and it has since been tied to metabolic regulation and longevity, with higher levels associated with healthy aging.',
    mechanism:
      'Cytoprotective, anti-apoptotic signaling — binds and antagonizes the pro-apoptotic protein BAX and signals through a cell-surface receptor complex (CNTFR / WSX-1 / gp130); also interacts with IGFBP-3.',
    researchAreas: ['Aging biology', 'Neuroprotection', 'Metabolic regulation', 'Cytoprotection'],
    background: [
      'Humanin rewrote a small piece of the rulebook when it was found in 2001: a bioactive peptide encoded inside the mitochondrial genome, in the 16S ribosomal RNA region, rather than by nuclear DNA. It was discovered in the search for factors that protect neurons in Alzheimer’s disease — hence the name — and it turned out to be a broadly cytoprotective, anti-apoptotic signal that helps cells survive stress.',
      'It is now recognized as the founding member of the mitochondrial-derived peptides (MDPs), the same family as MOTS-c catalogued just above, and part of the larger idea that mitochondria actively signal to the rest of the body. Beyond neuroprotection, humanin has been linked to insulin sensitivity, cardiovascular protection, and longevity — circulating levels decline with age and tend to be higher in long-lived individuals. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'First mitochondrial-derived peptide — encoded within the mitochondrial 16S rRNA gene (MT-RNR2); discovered in 2001 in Alzheimer’s research.',
      'Cytoprotective / anti-apoptotic — antagonizes the pro-apoptotic protein BAX and signals via a CNTFR / WSX-1 / gp130 receptor complex.',
      'Longevity association — circulating levels decline with age and are higher in some long-lived individuals; studied in aging biology.',
      'Metabolic effects — linked to improved insulin sensitivity and cardiovascular protection in preclinical work.',
      'Companion to MOTS-c — both are mitochondrial-derived signaling peptides; not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Humanin?',
        a: 'Humanin is a 24-amino-acid mitochondrial-derived peptide with cytoprotective, anti-apoptotic activity, first discovered for protecting neurons in Alzheimer’s research.',
      },
      {
        q: 'What does "mitochondrial-derived" mean?',
        a: 'Unlike most peptides, humanin is encoded within the mitochondrial genome (the 16S rRNA region), not by nuclear DNA — it was the first such peptide identified.',
      },
      {
        q: 'How does it relate to MOTS-c?',
        a: 'Both are mitochondrial-derived peptides (MDPs). Humanin is the cytoprotective, anti-apoptotic member; MOTS-c is studied more for metabolism and AMPK activation.',
      },
      {
        q: 'Is Humanin approved?',
        a: 'No — it is a research compound, not FDA-approved. This page is a research and educational reference.',
      },
    ],
    sequence: 'MAPRGFSCLLLLTSEIDLPVKRRA',
    molecularWeight: 2687.2,
    molecularFormula: 'C119H204N34O32S2',
    cas: '330936-69-1',
    pubchemCid: 16131438,
  },
  {
    slug: 'ss-31',
    name: 'SS-31',
    aliases: ['Elamipretide', 'Bendavia'],
    categories: ['mitochondrial', 'longevity'],
    shortDescription: 'Mitochondria-targeted cardiolipin-binding tetrapeptide.',
    description:
      'SS-31 (elamipretide) is a synthetic tetrapeptide that concentrates in the inner mitochondrial membrane and binds cardiolipin, stabilizing electron transport chain organization in clinical trials for primary mitochondrial myopathy and Barth syndrome.',
    mechanism: 'Cardiolipin binding; preservation of cristae architecture and ETC efficiency.',
    researchAreas: ['Mitochondrial myopathy', 'Barth syndrome', 'Heart failure'],
    background: [
      'SS-31 (elamipretide, formerly Bendavia) is a synthetic tetrapeptide engineered to concentrate in the inner mitochondrial membrane, where it binds the phospholipid cardiolipin. Cardiolipin is essential to the organization of the electron-transport chain, and stabilizing it is the peptide’s proposed mechanism.',
      'Unlike many catalogued peptides, SS-31 has advanced through clinical trials — for primary mitochondrial myopathy, Barth syndrome, and heart failure — and in September 2025 the FDA granted elamipretide (Forzinity) accelerated approval to improve muscle strength in Barth syndrome. Its other indications remain investigational. It is among the most clinically studied mitochondria-targeted compounds.',
    ],
    keyResearch: [
      'Cardiolipin binding — concentrates in the inner mitochondrial membrane to stabilize cristae.',
      'ETC efficiency — studied for preserved electron-transport-chain function.',
      'Mitochondrial myopathy & Barth syndrome — clinical-trial contexts.',
      'Heart failure — examined for cardiac energetics.',
      'FDA accelerated approval (2025, Forzinity) for Barth syndrome only; other uses investigational.',
    ],
    faqs: [
      {
        q: 'What is SS-31?',
        a: 'SS-31 (elamipretide) is a mitochondria-targeted tetrapeptide that binds cardiolipin to stabilize the inner mitochondrial membrane, studied in mitochondrial disease and heart failure.',
      },
      {
        q: 'What is elamipretide?',
        a: 'Elamipretide is the development name for SS-31; both refer to the same cardiolipin-binding peptide.',
      },
      {
        q: 'What is it studied for?',
        a: 'Clinical research contexts include primary mitochondrial myopathy, Barth syndrome, and heart failure.',
      },
      {
        q: 'Is it approved?',
        a: 'Yes, for one use: in September 2025 the FDA granted elamipretide (Forzinity) accelerated approval to improve muscle strength in Barth syndrome in patients weighing at least 30 kg, with continued approval tied to a confirmatory trial. Its other uses, including primary mitochondrial myopathy and heart failure, remain investigational. This page is a research and educational reference.',
      },
    ],
    sequence: 'D-Arg-Dmt-Lys-Phe-NH2',
    cas: '736992-21-5',
    fdaApproved: true,
  },
  {
    slug: 'epitalon',
    name: 'Epitalon',
    aliases: ['Epithalon', 'Epithalone', 'AEDG peptide'],
    categories: ['longevity', 'bioregulator'],
    shortDescription:
      'Synthetic pineal tetrapeptide (Ala-Glu-Asp-Gly) studied in cell and animal models for telomerase activity, circadian gene expression, and rodent lifespan endpoints. Research use only.',
    description:
      'Epitalon (also spelled epithalon) is the synthetic tetrapeptide Ala-Glu-Asp-Gly, designed from the amino-acid composition of epithalamin, a bovine pineal polypeptide extract. Work from the St. Petersburg bioregulator school reports telomerase induction in human cells, melatonin and circadian effects, and shifts in maximum lifespan in mice. A 2025 cell-line study outside that group reported telomere lengthening in culture; there are still no large independent human trials, and Epitalon is not FDA-approved.',
    mechanism:
      'Reported induction of the telomerase catalytic subunit (hTERT) and telomere elongation in normal somatic cells; proposed pineal-axis effects: increased melatonin synthesis in rat pinealocyte culture (PMID 22816096) and circadian gene-expression changes in a preclinical pineal-aging model (PMID 33280326). In some cancer cell lines, telomere lengthening has been attributed to alternative lengthening of telomeres (ALT) rather than telomerase.',
    researchAreas: ['Aging biology', 'Telomere biology', 'Circadian biology', 'Pineal function', 'Peptide bioregulators'],
    background: [
      'Epitalon is a four-residue peptide, Ala-Glu-Asp-Gly (390.35 Da, C14H22N4O9), with no disulfides, D-amino acids, or other modifications. Vladimir Khavinson’s group at the St. Petersburg Institute of Bioregulation and Gerontology designed it from the amino-acid composition of epithalamin, the natural pineal polypeptide fraction sold in that tradition as Endoluten. Epithalamin is a tissue extract; Epitalon is the defined synthetic sequence meant to stand in for it. In the bioregulator hypothesis these short peptides are proposed to reach the nucleus and influence gene expression, rather than acting as classical receptor ligands. That hypothesis is still debated, and almost all of the original lifespan and clinical literature comes from one research tradition.',
      'The citation that carries the telomerase claim is Khavinson, Bondarev, and Butyugov (Bulletin of Experimental Biology and Medicine, 2003, PMID 12937682). Added to telomerase-negative human fetal fibroblasts, Epithalon was reported to induce the catalytic subunit, restore enzymatic telomerase activity, and lengthen mean telomeres from 180 to 240 arbitrary units — about 33%. The paper infers that a cell population’s replicative life could be extended; it does not itself show cells carried past the Hayflick limit. Rodent work from the same circle is more modest than the popular summary. In female Swiss-derived SHR mice dosed from three months of age (Anisimov et al., Biogerontology 2003, PMID 14501183), mean lifespan was unchanged, while maximum lifespan rose 12.3% and the lifespan of the last 10% of survivors rose 13.3%; leukemia incidence fell and total spontaneous tumor incidence did not. An earlier CBA-mouse study (Anisimov et al., Mechanisms of Ageing and Development 2001, PMID 11163623) reported a 5.3% increase in mean survival. A Drosophila study from the same group (PMID 11087911) reported longer adult lifespan. None of these animal results has been repeated by a laboratory independent of that tradition.',
      'The first quantitative telomere study from outside that circle is Al-Dulaimi, Thomas, Matta, and Roberts (Biogerontology 2025, PMID 40908429; Brunel University London). In culture, normal epithelial and fibroblast lines lengthened telomeres with upregulation of hTERT and telomerase activity, while two breast-cancer lines lengthened telomeres through alternative lengthening of telomeres (ALT). A correction later replaced the figures (PMID 41240216). The experiment is in vitro, two-dimensional culture only, and the ALT finding in cancer lines is a reason for caution, not a safety claim. Circadian work in the originating literature reports changes in circadian-rhythm gene expression in a model of accelerated pineal aging (Ivko, Linkova et al., Adv Gerontol 2020, PMID 33280326); a separate paper from the same group reports gene-expression and protein-synthesis effects during neurogenesis in cell culture (Khavinson et al., Molecules 2020, PMID 32019204). Both are preclinical. The melatonin claim traces to the same group: in rat pinealocyte culture, Epithalon raised AANAT and pCREB synthesis and melatonin in the culture medium (Khavinson et al., Bull Exp Biol Med 2012, PMID 22816096). A Russian-language report from the originating group describes higher night-time melatonin in aged monkeys and older people given Epitalon or the parent extract (Korkushko et al., Adv Gerontol 2007, PMID 17969590). That report is uncontrolled and pools the extract with the tetrapeptide, so it is not read here as clinical evidence of a melatonin effect. There is no large, multi-center human trial. Epitalon is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Telomerase in somatic cells — Epithalon induced the catalytic subunit, telomerase activity, and ~33% longer mean telomeres in human fetal fibroblasts (Khavinson, Bondarev & Butyugov, Bull Exp Biol Med 2003, PMID 12937682).',
      'Independent cell-line follow-up — normal human lines lengthened telomeres via hTERT; breast-cancer lines did so via ALT (Al-Dulaimi et al., Biogerontology 2025, PMID 40908429; figures corrected in PMID 41240216). In vitro only.',
      'Mouse lifespan — in SHR mice, mean lifespan was unchanged; maximum lifespan rose 12.3% and the last decile 13.3%, with less leukemia and no change in total tumor incidence (Anisimov et al., Biogerontology 2003, PMID 14501183).',
      'Parent extract — the pineal polypeptide epithalamin, not the tetrapeptide, was reported to raise mean lifespan 11–31% in flies, mice, and rats (Anisimov, Mylnikov & Khavinson, Mech Ageing Dev 1998, PMID 9701766). Endoluten is that extract’s catalog counterpart.',
      'Evidence quality — lifespan data remain single-tradition. The 2025 cell study is the main independent replication, and it is in culture. No large human RCTs. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Epitalon?',
        a: 'Epitalon (epithalon) is the synthetic tetrapeptide Ala-Glu-Asp-Gly, designed from the amino-acid composition of epithalamin, a bovine pineal extract. It is the defined counterpart of the natural pineal bioregulator Endoluten.',
      },
      {
        q: 'Does Epitalon lengthen telomeres?',
        a: 'A 2003 study from the originating group reported telomerase activity and about 33% longer mean telomeres in human fetal fibroblasts (PMID 12937682). A 2025 study from another laboratory reported telomere lengthening in normal human cell lines via hTERT, and in breast-cancer lines via alternative lengthening of telomeres (PMID 40908429; a figure correction is PMID 41240216). Both are cell-culture results. They have not been confirmed in large human trials.',
      },
      {
        q: 'Did Epitalon extend lifespan in animals?',
        a: 'In the main SHR-mouse study (PMID 14501183), mean lifespan did not change. Maximum lifespan rose about 12% and the oldest tenth of the cohort lived about 13% longer. A separate CBA-mouse study reported a 5.3% rise in mean survival (PMID 11163623). These experiments come from one research tradition and have not been independently repeated.',
      },
      {
        q: 'How is Epitalon different from Endoluten?',
        a: 'Endoluten is a polypeptide fraction extracted from pineal tissue and has no single sequence. Epitalon is one synthetic four-amino-acid peptide modeled on that extract, so it can be made and assayed as a defined molecule.',
      },
      {
        q: 'Is Epitalon approved?',
        a: 'No. It is a research compound and is not FDA-approved. This page is a research and educational reference, not medical advice.',
      },
    ],
    sequence: 'AEDG',
    molecularWeight: 390.35,
    molecularFormula: 'C14H22N4O9',
    cas: '307297-39-8',
  },
  {
    slug: 'endoluten',
    unlisted: true, // undefined pineal extract; Epitalon is the listed peptide
    name: 'Endoluten',
    aliases: ['A-3 pineal peptide', 'pineal peptide complex'],
    categories: ['longevity', 'bioregulator'],
    shortDescription:
      'The natural pineal peptide bioregulator — the animal-derived counterpart to synthetic Epitalon, marketed for aging and telomere support.',
    description:
      'Endoluten is a natural peptide complex extracted from the pineal gland, part of the Russian Cytomax line of tissue bioregulators. It is the animal-derived original that the synthetic tetrapeptide Epitalon was modeled on: where Epitalon is a single defined four-amino-acid sequence, Endoluten is a polypeptide fraction of the whole pineal extract. It is marketed within the Khavinson bioregulator tradition for aging, circadian, and telomere-related endpoints, on an evidence base concentrated in that research lineage.',
    mechanism:
      'Proposed pineal-axis and gene-regulatory (bioregulator) activity — the same tradition that reports telomerase and melatonin effects for its synthetic analog Epitalon.',
    researchAreas: ['Aging biology', 'Pineal function', 'Circadian biology', 'Peptide bioregulators'],
    background: [
      'Endoluten sits at the origin of the pineal-peptide story in this catalog. The Khavinson school of Russian gerontology began with natural peptide extracts of specific organs — the Cytomax bioregulators — and the pineal extract, sold as Endoluten, is among the most prominent, promoted for its proposed effects on aging and the body’s central clock. Its defining relationship is with Epitalon: Epitalon (Ala-Glu-Asp-Gly) is the synthetic short peptide distilled from this extract, so Endoluten is the natural, less-defined parent and Epitalon the reproducible synthetic descendant.',
      'As a tissue extract it has no single molecular formula or sequence — it is a standardized polypeptide fraction, like Thymalin. The claims made for it (telomerase activation, melatonin regulation, lifespan endpoints) come from the same concentrated research tradition that surrounds Epitalon, with limited independent Western replication. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Natural pineal bioregulator — a polypeptide extract of the pineal gland in the Cytomax line; the source material behind synthetic Epitalon.',
      'Aging & telomere claims — promoted within the Khavinson tradition for telomerase and lifespan endpoints, mirroring the Epitalon literature.',
      'Circadian / melatonin — proposed pineal-axis effects on the body’s central clock.',
      'A tissue extract — a standardized polypeptide fraction with no single formula or sequence, like Thymalin.',
      'Evidence quality — concentrated in one research lineage with limited independent replication; not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Endoluten?',
        a: 'Endoluten is a natural peptide complex extracted from the pineal gland, part of the Russian Cytomax bioregulator line, marketed for aging, circadian, and telomere-related endpoints.',
      },
      {
        q: 'How is it related to Epitalon?',
        a: 'Epitalon is the synthetic four-amino-acid peptide (Ala-Glu-Asp-Gly) modeled on this pineal extract; Endoluten is the natural, less-defined parent material.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), like Thymalin, so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Endoluten approved?',
        a: 'No — it is a research compound, not FDA-approved, and its evidence base is concentrated in one research tradition. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'foxo4-dri',
    name: 'FOXO4-DRI',
    aliases: ['Proxofim', 'FOXO4 D-Retro-Inverso peptide'],
    categories: ['longevity'],
    shortDescription:
      'A senolytic D-retro-inverso peptide that selectively triggers apoptosis in senescent cells by disrupting the FOXO4–p53 interaction.',
    description:
      'FOXO4-DRI is one of the most cited experimental senolytics — peptides designed to clear senescent ("zombie") cells that accumulate with age. It works by disrupting the interaction between the transcription factor FOXO4 and the tumor-suppressor p53, a partnership that senescent cells rely on to avoid self-destruction. Breaking it pushes p53 out of the nucleus and drives those cells into apoptosis, while sparing normal cells. It is built as a D-retro-inverso peptide — the sequence reversed and made from D-amino acids — to resist breakdown in the body.',
    mechanism:
      'Disrupts the FOXO4–p53 interaction in senescent cells, causing p53 nuclear exclusion and cell-intrinsic apoptosis (a senolytic effect); the D-retro-inverso design confers protease resistance.',
    researchAreas: ['Senescence / senolytics', 'Aging biology', 'Tissue regeneration'],
    background: [
      'FOXO4-DRI came out of a 2017 Cell paper from Peter de Keizer’s group (Baar et al., Erasmus MC) that gave the young field of senolytics one of its most striking results. Senescent cells — damaged cells that stop dividing but refuse to die, secreting inflammatory signals — build up with age and drive tissue decline. The insight was that many of them survive by using the protein FOXO4 to keep p53, the cell’s own suicide switch, sequestered and inactive.',
      'FOXO4-DRI is a decoy that occupies FOXO4’s binding site, freeing p53 to trigger apoptosis specifically in cells that depend on that leash. In aged and progeroid mice, the peptide reportedly restored fitness, fur density, and kidney function. To survive as a drug it is synthesized as a D-retro-inverso peptide — the amino-acid order reversed and every residue a mirror-image D-form — which keeps its shape and binding while making it highly resistant to proteases. It is an early-stage research compound (sometimes labeled Proxofim), not FDA-approved, with essentially no human safety data.',
    ],
    keyResearch: [
      'Senolytic mechanism — disrupts the FOXO4–p53 interaction so p53 is excluded from the nucleus, selectively driving senescent cells into apoptosis (Baar et al., Cell 2017).',
      'Preclinical rejuvenation — reported restoration of fitness, fur density, and renal function in aged and progeroid mice.',
      'D-retro-inverso design — reversed sequence built from D-amino acids for protease resistance and a long functional half-life.',
      'Selectivity — targets cells dependent on the FOXO4–p53 leash while sparing normal cells.',
      'Early-stage — not FDA-approved; human safety essentially uncharacterized.',
    ],
    faqs: [
      {
        q: 'What is FOXO4-DRI?',
        a: 'FOXO4-DRI is a senolytic peptide that selectively kills senescent cells by disrupting the FOXO4–p53 interaction, freeing p53 to trigger those cells’ apoptosis.',
      },
      {
        q: 'What does "D-retro-inverso" mean?',
        a: 'The peptide’s sequence is reversed and built from D-amino acids (mirror-image residues), which preserves its binding shape while making it highly resistant to protease breakdown.',
      },
      {
        q: 'What is a senolytic?',
        a: 'A compound that selectively removes senescent ("zombie") cells — damaged cells that stop dividing but resist death and secrete inflammatory signals associated with aging.',
      },
      {
        q: 'Is FOXO4-DRI approved?',
        a: 'No — it is an early-stage research compound with essentially no human data, not FDA-approved. This page is a research and educational reference.',
      },
    ],
    molecularWeight: 5358.15,
    molecularFormula: 'C228H388N86O64',
    cas: '2460055-10-9',
    pubchemCid: 167312269,
  },
  {
    slug: 'thymalin',
    name: 'Thymalin',
    aliases: ['Thymulin (distinct)', 'Thymus polypeptide fraction'],
    categories: ['immune', 'bioregulator'],
    shortDescription: 'Thymus-derived polypeptide complex — the founding tissue bioregulator (Cytomax), studied in the Russian literature for immune and aging endpoints. Research use only.',
    description:
      'Thymalin is a polypeptide fraction extracted from calf thymus, developed by the St. Petersburg school of bioregulation as one of the original "Cytomax" tissue bioregulators. Russian clinical work from the originating group reports changes in immune indices in older people; that literature has not been independently replicated.',
    mechanism: 'Proposed tissue-specific immune regulation; the originating group reports shifts in immune indices, and a 2023 cell study links its KE and EW dipeptide components to immune-related gene expression (PMID 37686182). Mechanism not established.',
    researchAreas: ['Immune modulation', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Thymalin is a peptide complex isolated from the thymus, introduced in the 1970s–80s as the prototype of the Cytomax class — animal-tissue peptide extracts intended to act as "bioregulators" of the organ they were drawn from. It is the historical anchor of the short-peptide bioregulator program later associated with Vladimir Khavinson.',
      'Unlike the defined short peptides that followed (Epitalon, Vesugen, Pinealon), Thymalin is a heterogeneous polypeptide fraction rather than a single synthetic sequence. Reported research framed it as restoring age- or stress-depleted thymic function. The evidence base is concentrated in Russian-language clinical literature with limited independent Western replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Immune indices — in a 266-person cohort of older people followed for 6–8 years, the originating group reported improved immune, cardiovascular and endocrine indices against a control group (Khavinson & Morozov, Neuro Endocrinol Lett 2003, PMID 14523363). The abstract does not describe randomization or blinding.',
      'Mortality endpoints — the same cohort reported 2.0–2.1-fold lower mortality with Thymalin and 2.5-fold lower with Thymalin plus the pineal extract epithalamin, versus control (PMID 14523363; Russian-language version PMID 12577695). These are the originating group’s own figures and have not been independently replicated.',
      'Class context — Thymalin (a tissue extract) is the conceptual parent of the later synthetic Cytogen short peptides such as Vilon (Lys-Glu), a defined dipeptide studied for the same thymic axis.',
      'Component dipeptides — the KE and EW dipeptides in the Thymalin preparation were studied for effects on immune-related gene expression and protein synthesis in cell models (Linkova et al., Int J Mol Sci 2023, PMID 37686182). Preclinical.',
      'Evidence quality — predominantly single-tradition, older, and not described as blinded or randomized; treat findings as preliminary.',
    ],
    faqs: [
      {
        q: 'What is Thymalin?',
        a: 'Thymalin is a polypeptide fraction extracted from thymus tissue, studied in Russia as an immune-restoring "bioregulator" and regarded as the founding compound of the tissue-bioregulator class.',
      },
      {
        q: 'How is it different from the short peptide bioregulators?',
        a: 'Thymalin is a tissue extract (a mix of polypeptides), whereas later bioregulators like Epitalon, Vesugen, and Pinealon are single, defined synthetic short peptides modeled on these extracts.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'The clinical literature is concentrated in a single research tradition with limited independent replication, so findings should be treated as preliminary. This page is a research and educational reference.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound and is not FDA-approved.',
      },
    ],
    cas: '86402-19-7',
  },
  {
    slug: 'thymogen',
    name: 'Thymogen',
    aliases: ['Glutamyl-Tryptophan', 'Glu-Trp dipeptide', 'Bestim'],
    categories: ['immune', 'bioregulator'],
    shortDescription:
      'A synthetic thymic dipeptide (Glu-Trp) immunomodulator — the minimal active fragment distilled from thymus peptides.',
    description:
      'Thymogen is a synthetic dipeptide, glutamyl-tryptophan (Glu-Trp), developed in the Russian bioregulator tradition as a minimal, defined immunomodulator. It is essentially the shortest active core distilled from thymic peptide preparations like Thymalin — a two-amino-acid sequence studied for restoring and balancing immune function. It has been used in Russia, given intranasally or by injection, as an immunostimulant during infection and recovery.',
    mechanism:
      'Immunomodulatory (bioregulator) activity — proposed to normalize T-cell and broader immune-cell function, in the same thymic-peptide tradition as Thymalin and thymosin α-1.',
    researchAreas: ['Immune modulation', 'Infection recovery', 'Peptide bioregulators'],
    background: [
      'Thymogen is the dipeptide endpoint of a long reductionist thread in Russian peptide research: starting from whole thymus extracts (Thymalin), then isolating ever-shorter active fragments, investigators arrived at glutamyl-tryptophan — just two residues — as a sequence that still carried immunomodulatory activity. That makes it a companion to the other thymic peptides in this catalog: Thymalin (the extract) and thymosin α-1 (a 28-residue thymic peptide), with Thymogen as the minimal synthetic core.',
      'It has been used clinically in Russia as an immunostimulant — given intranasally or by injection to support immune function during infections and convalescence — though, like the rest of the bioregulator tradition, its evidence base is concentrated there with limited independent Western trials. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Minimal thymic peptide — glutamyl-tryptophan (Glu-Trp), the shortest active immunomodulatory core distilled from thymic peptide preparations.',
      'Immune modulation — studied for normalizing T-cell and immune-cell function, in the thymic-peptide tradition of Thymalin and thymosin α-1.',
      'Clinical use (Russia) — used as an intranasal or injectable immunostimulant for infection and recovery support.',
      'A defined dipeptide — unlike the Thymalin extract, a single two-residue synthetic sequence.',
      'Evidence quality — concentrated in one research tradition; not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Thymogen?',
        a: 'Thymogen is a synthetic dipeptide (glutamyl-tryptophan) immunomodulator — the minimal active core distilled from thymic peptides, studied for balancing immune function.',
      },
      {
        q: 'How does it relate to Thymalin?',
        a: 'Thymalin is the whole thymus peptide extract; Thymogen is the shortest active synthetic fragment (two amino acids) derived from that tradition.',
      },
      {
        q: 'What is it used for?',
        a: 'It has been used in Russia as an intranasal or injectable immunostimulant during infections and recovery; its evidence base is concentrated in that research tradition.',
      },
      {
        q: 'Is Thymogen approved?',
        a: 'No — it is a research compound, not FDA-approved. This page is a research and educational reference.',
      },
    ],
    sequence: 'Glu-Trp',
    pubchemCid: 100094,
    molecularWeight: 333.34,
    molecularFormula: 'C16H19N3O5',
  },
  {
    slug: 'vilon',
    name: 'Vilon',
    aliases: ['Lys-Glu', 'KE dipeptide'],
    categories: ['immune', 'bioregulator', 'longevity'],
    shortDescription: 'Synthetic Lys-Glu dipeptide — the defined short-peptide successor to Thymalin, studied in cell and mouse models for chromatin and lifespan endpoints. Research use only.',
    description:
      'Vilon is a synthetic dipeptide (Lys-Glu) developed as a defined-sequence "Cytogen" successor to the thymic extract Thymalin. Russian research studied it as a tissue bioregulator of immune function and an aging-axis peptide.',
    mechanism: 'Proposed direct gene-regulatory binding (short peptide–DNA interaction) modulating immune-related gene expression.',
    researchAreas: ['Immune modulation', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Vilon is one of the simplest members of the Khavinson short-peptide bioregulator class — a two–amino-acid sequence (Lys-Glu) intended to reproduce, in a defined synthetic form, the immune-regulating activity attributed to the thymic extract Thymalin.',
      'The class hypothesis is that such short peptides penetrate the cell and bind specific promoter regions of DNA, modulating transcription in a tissue-selective way. Reported studies examined chromatin activation in cultured cells and lifespan in mice. As with the rest of the class, the literature is concentrated in one research tradition and lacks large independent trials; it is not FDA-approved.',
    ],
    keyResearch: [
      'Chromatin — in cultured lymphocytes from people aged 75–88, Vilon decondensed facultative heterochromatin and nucleolus-organizer regions but, unlike Epitalon, not pericentromeric structural heterochromatin (Lezhava et al., Georgian Med News 2006, PMID 16705247). In vitro; proposed as the basis of the gene-regulatory hypothesis.',
      'Mouse lifespan — in female CBA mice given Vilon from six months of age, the originating group reported longer lifespan and fewer spontaneous tumors, with no effect on estrous function or free-radical markers (Khavinson et al., Bull Exp Biol Med 2000, PMID 11140587; see also PMID 10944717). Not independently replicated.',
      'Evidence quality — single-tradition, mostly preclinical; findings are preliminary.',
    ],
    faqs: [
      {
        q: 'What is Vilon?',
        a: 'Vilon is a synthetic Lys-Glu dipeptide studied in Russia as a defined-sequence immune and aging bioregulator — the short-peptide successor to the thymic extract Thymalin.',
      },
      {
        q: 'How is it thought to work?',
        a: 'The class hypothesis is that the short peptide enters the cell and binds specific DNA promoter regions, modulating gene expression in a tissue-selective way. This mechanism is proposed, not firmly established.',
      },
      {
        q: 'Is the evidence strong?',
        a: 'No — it is concentrated in a single research tradition and is largely preclinical, so findings are preliminary. This page is a research and educational reference.',
      },
    ],
    sequence: 'KE',
    molecularFormula: 'C11H21N3O5',
    pubchemCid: 7010502,
    molecularWeight: 275.3,
  },
  {
    slug: 'vesugen',
    name: 'Vesugen',
    aliases: ['Lys-Glu-Asp', 'KED tripeptide'],
    categories: ['bioregulator', 'longevity'],
    shortDescription: 'Synthetic Lys-Glu-Asp tripeptide studied in cell models as a vascular-axis bioregulator. Research use only.',
    description:
      'Vesugen is a synthetic tripeptide (Lys-Glu-Asp) in the Khavinson short-peptide bioregulator series, studied for tissue-specific effects on the vascular wall and endothelium.',
    mechanism: 'Proposed gene-regulatory modulation of vascular/endothelial gene expression.',
    researchAreas: ['Vascular biology', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Vesugen (Lys-Glu-Asp) is the vascular-targeted member of the defined short-peptide bioregulator family. Each peptide in the series is associated with a specific tissue; Vesugen is framed around the blood-vessel wall and endothelial function.',
      'Reported research examined endothelial proliferation markers in cell culture and docking models, consistent with the class hypothesis of tissue-selective transcriptional modulation. Evidence is concentrated in the originating research tradition, independent replication is limited, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Endothelial proliferation — Vesugen raised the age-reduced proliferation marker Ki-67 in vascular endothelial and tissue-specific cell cultures from young and old animals, and docked to the MKI67 gene promoter in silico (Khavinson et al., Adv Gerontol 2014, PMID 25051766). Preclinical.',
      'Atherosclerosis models — the same group reviews proposed molecular mechanisms of KED in atherosclerosis and restenosis models (Kozlov et al., Adv Gerontol 2016, PMID 28539025; Khavinson et al., Bull Exp Biol Med 2014, PMID 25408528). Preclinical.',
      'Class mechanism — proposed short peptide–DNA interaction driving tissue-selective gene expression, the shared hypothesis across the Vesugen/Pinealon/Cardiogen series.',
      'Evidence quality — single-tradition and largely preclinical; treat as preliminary.',
    ],
    faqs: [
      {
        q: 'What is Vesugen?',
        a: 'Vesugen is a synthetic Lys-Glu-Asp tripeptide studied as a vascular-axis bioregulator in the Khavinson short-peptide series.',
      },
      {
        q: 'What tissue is it associated with?',
        a: 'The blood-vessel wall and endothelium — each bioregulator in the series is framed around a specific target tissue.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'It is concentrated in a single research tradition and is largely preclinical, so findings are preliminary. This page is a research and educational reference.',
      },
    ],
    sequence: 'KED',
    molecularFormula: 'C15H26N4O8',
    pubchemCid: 87571363,
    molecularWeight: 390.4,
  },
  {
    slug: 'pinealon',
    name: 'Pinealon',
    aliases: ['Glu-Asp-Arg', 'EDR tripeptide'],
    categories: ['cognitive', 'bioregulator'],
    shortDescription: 'Synthetic Glu-Asp-Arg tripeptide studied in cell and rodent models as a brain/CNS bioregulator. Research use only.',
    description:
      'Pinealon is a synthetic tripeptide (Glu-Asp-Arg) in the Khavinson short-peptide bioregulator series, studied for neuroprotective and CNS-directed effects.',
    mechanism: 'Proposed gene-regulatory modulation of neuronal gene expression; reported antioxidant / anti-apoptotic effects in neural models.',
    researchAreas: ['Cognition', 'Neuroprotection', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Pinealon (Glu-Asp-Arg) is the brain-directed member of the defined short-peptide bioregulator family. It is studied in the same gene-regulatory framework as Epitalon, but framed around neuronal tissue rather than the pineal/aging axis.',
      'Reported research examined protection of neurons against hypoxic and oxidative stress and effects on cognition in animal models. As with the rest of the class, the data originate largely from one research tradition, independent replication is limited, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Oxidative stress — in cell culture, Pinealon lowered free-radical levels and raised cell viability (Khavinson et al., Rejuvenation Res 2011, PMID 21978084). In rats, it was reported to protect offspring from prenatal hyperhomocysteinemia (Arutjunyan et al., Int J Clin Exp Med 2012, PMID 22567179).',
      'Behavior in aged rats — behavioral and neurochemical endpoints were studied in 18-month-old rats under hypoxia and hypothermia (Mendzheritsky et al., Adv Gerontol 2015, PMID 28509493). No human cognition data are cited.',
      'Class mechanism — proposed short peptide–DNA interaction modulating neuronal gene expression, examined for EDR in a gene-expression study framed around Alzheimer’s disease models (Khavinson et al., Molecules 2020, PMID 33396470). Proposed, not established.',
      'Evidence quality — single-tradition and largely preclinical; preliminary.',
    ],
    faqs: [
      {
        q: 'What is Pinealon?',
        a: 'Pinealon is a synthetic Glu-Asp-Arg tripeptide studied as a brain/CNS bioregulator in the Khavinson short-peptide series.',
      },
      {
        q: 'What is it studied for?',
        a: 'Oxidative-stress and hypoxia endpoints in cell and rodent models, and behavior in aged rats. There are no cited human data.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'It is concentrated in a single research tradition and is largely preclinical, so findings are preliminary. This page is a research and educational reference.',
      },
    ],
    sequence: 'EDR',
    molecularFormula: 'C15H26N6O8',
    pubchemCid: 10273502,
    molecularWeight: 418.4,
  },
  {
    slug: 'bronchogen',
    name: 'Bronchogen',
    aliases: ['Ala-Asp-Glu-Leu', 'ADEL tetrapeptide'],
    categories: ['immune', 'bioregulator'],
    shortDescription: 'Synthetic Ala-Asp-Glu-Leu tetrapeptide studied as a respiratory-tissue bioregulator.',
    description:
      'Bronchogen is a synthetic tetrapeptide (Ala-Asp-Glu-Leu) in the Khavinson short-peptide bioregulator series, studied for effects on bronchial and respiratory-tract tissue.',
    mechanism: 'Proposed gene-regulatory modulation of bronchial epithelial gene expression.',
    researchAreas: ['Respiratory biology', 'Immune modulation', 'Peptide bioregulators'],
    background: [
      'Bronchogen (Ala-Asp-Glu-Leu) is the respiratory-directed member of the defined short-peptide bioregulator family, studied in the context of chronic bronchopulmonary conditions in the originating research tradition.',
      'Reported work examined bronchial epithelial markers and inflammatory indices in respiratory models, consistent with the class hypothesis of tissue-selective transcriptional modulation. Evidence is concentrated in one research tradition with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Respiratory focus — studied for effects on bronchial epithelium and inflammatory markers in models of chronic respiratory disease.',
      'Class mechanism — proposed short peptide–DNA interaction driving tissue-selective gene expression.',
      'Evidence quality — single-tradition and largely preclinical; preliminary.',
    ],
    faqs: [
      {
        q: 'What is Bronchogen?',
        a: 'Bronchogen is a synthetic Ala-Asp-Glu-Leu tetrapeptide studied as a respiratory-tissue bioregulator in the Khavinson short-peptide series.',
      },
      {
        q: 'What tissue is it associated with?',
        a: 'The bronchi and respiratory-tract epithelium — each bioregulator in the series is framed around a specific target tissue.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'It is concentrated in a single research tradition and is largely preclinical, so findings are preliminary. This page is a research and educational reference.',
      },
    ],
    sequence: 'ADEL',
    molecularFormula: 'C18H30N4O9',
    pubchemCid: 11690869,
    molecularWeight: 446.5,
  },
  {
    slug: 'cardiogen',
    name: 'Cardiogen',
    aliases: ['Ala-Glu-Asp-Arg', 'AEDR tetrapeptide'],
    categories: ['bioregulator', 'healing-repair'],
    shortDescription: 'Synthetic Ala-Glu-Asp-Arg tetrapeptide studied as a cardiac-tissue bioregulator.',
    description:
      'Cardiogen is a synthetic tetrapeptide (Ala-Glu-Asp-Arg) in the Khavinson short-peptide bioregulator series, studied for effects on myocardial tissue.',
    mechanism: 'Proposed gene-regulatory modulation of myocardial gene expression.',
    researchAreas: ['Cardiac repair', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Cardiogen (Ala-Glu-Asp-Arg) is the heart-directed member of the defined short-peptide bioregulator family, studied in the context of age-related myocardial decline in the originating research tradition.',
      'Reported research examined cardiomyocyte markers and recovery endpoints in cardiac models, consistent with the class hypothesis of tissue-selective transcriptional modulation. Evidence is concentrated in one research tradition with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Cardiac focus — studied for effects on myocardial tissue and recovery markers in preclinical cardiac models.',
      'Class mechanism — proposed short peptide–DNA interaction driving tissue-selective gene expression.',
      'Evidence quality — single-tradition and largely preclinical; preliminary.',
    ],
    faqs: [
      {
        q: 'What is Cardiogen?',
        a: 'Cardiogen is a synthetic Ala-Glu-Asp-Arg tetrapeptide studied as a cardiac-tissue bioregulator in the Khavinson short-peptide series.',
      },
      {
        q: 'What tissue is it associated with?',
        a: 'The myocardium (heart muscle) — each bioregulator in the series is framed around a specific target tissue.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'It is concentrated in a single research tradition and is largely preclinical, so findings are preliminary. This page is a research and educational reference.',
      },
    ],
    sequence: 'AEDR',
    molecularWeight: 489.5,
  },
  {
    slug: 'pancragen',
    name: 'Pancragen',
    aliases: ['Lys-Glu-Asp-Trp', 'KEDW tetrapeptide', 'Pancragen'],
    categories: ['bioregulator', 'metabolic'],
    shortDescription: 'Synthetic Lys-Glu-Asp-Trp tetrapeptide studied as a pancreas-tissue bioregulator.',
    description:
      'Pancragen is a synthetic tetrapeptide (Lys-Glu-Asp-Trp) in the Khavinson short-peptide bioregulator series, studied for effects on pancreatic tissue and carbohydrate metabolism.',
    mechanism: 'Proposed gene-regulatory modulation of pancreatic gene expression.',
    researchAreas: ['Metabolic', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Pancragen (Lys-Glu-Asp-Trp) is the pancreas-directed member of the defined short-peptide bioregulator family, studied in the context of age-related metabolic and pancreatic decline in the originating research tradition.',
      'Reported research examined markers of pancreatic function and carbohydrate metabolism in models, consistent with the class hypothesis of tissue-selective transcriptional modulation. Evidence is concentrated in one research tradition with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Pancreatic / metabolic focus — studied for effects on pancreatic tissue markers and carbohydrate-metabolism endpoints in preclinical models.',
      'Class mechanism — proposed short peptide–DNA interaction driving tissue-selective gene expression.',
      'Evidence quality — single-tradition and largely preclinical; preliminary.',
    ],
    faqs: [
      {
        q: 'What is Pancragen?',
        a: 'Pancragen is a synthetic Lys-Glu-Asp-Trp tetrapeptide studied as a pancreas-tissue bioregulator in the Khavinson short-peptide series.',
      },
      {
        q: 'What tissue is it associated with?',
        a: 'The pancreas — each bioregulator in the series is framed around a specific target tissue.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'It is concentrated in a single research tradition and is largely preclinical, so findings are preliminary. This page is a research and educational reference.',
      },
    ],
    sequence: 'KEDW',
    molecularWeight: 576.6,
  },
  {
    slug: 'testagen',
    name: 'Testagen',
    aliases: ['Lys-Glu-Asp-Gly', 'KEDG tetrapeptide'],
    categories: ['reproductive', 'bioregulator'],
    shortDescription: 'Synthetic Lys-Glu-Asp-Gly tetrapeptide studied as a testis / reproductive-tissue bioregulator.',
    description:
      'Testagen is a synthetic tetrapeptide (Lys-Glu-Asp-Gly) in the Khavinson short-peptide bioregulator series, directed at reproductive (testicular) tissue and studied for effects on male reproductive and hormonal markers.',
    mechanism: 'Proposed gene-regulatory modulation of gene expression in reproductive tissue.',
    researchAreas: ['Reproductive function', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Testagen (Lys-Glu-Asp-Gly) is the reproductive-tissue member of the defined short-peptide bioregulator family — the synthetic, single-sequence counterpart to older testis extracts, framed around age-related decline in male reproductive function within the originating research tradition.',
      'Reported research examined markers of testicular and reproductive function in models, consistent with the class hypothesis of tissue-selective transcriptional modulation. As with the rest of the series, the evidence is concentrated in one research tradition with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Reproductive focus — studied for effects on testicular and reproductive-tissue markers in preclinical models.',
      'Class mechanism — proposed short peptide–DNA interaction driving tissue-selective gene expression.',
      'A defined tetrapeptide — the synthetic single-sequence counterpart to older testis extracts.',
      'Evidence quality — single-tradition and largely preclinical; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Testagen?',
        a: 'Testagen is a synthetic Lys-Glu-Asp-Gly tetrapeptide studied as a testis / reproductive-tissue bioregulator in the Khavinson short-peptide series.',
      },
      {
        q: 'What tissue is it associated with?',
        a: 'Reproductive (testicular) tissue — each bioregulator in the series is framed around a specific target tissue.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'It is concentrated in a single research tradition and is largely preclinical, so findings are preliminary. This page is a research and educational reference.',
      },
    ],
    sequence: 'KEDG',
    molecularWeight: 447.4,
    molecularFormula: 'C17H29N5O9',
  },
  {
    slug: 'prostamax',
    name: 'Prostamax',
    aliases: ['Lys-Glu-Asp-Pro', 'KEDP tetrapeptide'],
    categories: ['reproductive', 'bioregulator'],
    shortDescription:
      'Synthetic Lys-Glu-Asp-Pro tetrapeptide studied as a prostate-tissue bioregulator — the defined-sequence successor to older prostate extracts.',
    description:
      'Prostamax is a synthetic tetrapeptide (Lys-Glu-Asp-Pro) in the Khavinson short-peptide bioregulator series, directed at prostate tissue. It was conceived as the defined single-sequence successor to older bovine prostate extracts (such as Prostatilen), studied for prostate inflammation and age-related remodeling.',
    mechanism: 'Proposed gene-regulatory modulation of prostate gene expression.',
    researchAreas: ['Prostate health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Prostamax (Lys-Glu-Asp-Pro) is the prostate-directed member of the defined short-peptide bioregulator family. Where the earlier generation used bovine prostate extracts (Prostatilen, Vitaprost), Prostamax is the synthetic, single-sequence peptide meant to reproduce that tissue-selective effect in a defined molecule.',
      'Reported research — largely Khavinson-school animal and cell-culture work — describes reduced prostate inflammation and slowed pathological remodeling in rat prostatitis models. There are no Western randomized trials of the synthetic peptide and no independent replication outside the originating institute, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Prostate focus — studied for reduced prostate inflammation and slowed pathological remodeling in preclinical prostatitis models.',
      'Successor to extracts — the defined-sequence synthetic counterpart to older bovine prostate extracts (Prostatilen, Vitaprost).',
      'Class mechanism — proposed short peptide–DNA interaction driving tissue-selective gene expression.',
      'Evidence quality — single-tradition and largely preclinical; no independent replication. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Prostamax?',
        a: 'Prostamax is a synthetic Lys-Glu-Asp-Pro tetrapeptide studied as a prostate-tissue bioregulator in the Khavinson short-peptide series.',
      },
      {
        q: 'How does it relate to older prostate extracts?',
        a: 'It is the defined single-sequence synthetic successor to bovine prostate extracts like Prostatilen and Vitaprost, meant to reproduce their tissue-selective effect in a defined molecule.',
      },
      {
        q: 'How strong is the evidence?',
        a: 'It is concentrated in one research tradition and largely preclinical, with no independent replication. This page is a research and educational reference.',
      },
    ],
    sequence: 'KEDP',
    pubchemCid: 9848296,
    molecularWeight: 487.5,
    molecularFormula: 'C20H33N5O9',
  },
  {
    slug: 'vladonix',
    name: 'Vladonix',
    aliases: ['A-6 thymus peptide', 'thymus peptide complex'],
    categories: ['immune', 'bioregulator'],
    shortDescription:
      'A natural thymus peptide complex (Cytomax A-6) — the extract-based counterpart to Thymalin, marketed for immune support and aging.',
    description:
      'Vladonix is a natural peptide complex extracted from thymus tissue (peptide complex A-6), part of the Russian Cytomax / Revilab line of tissue bioregulators. It is an extract-based immune bioregulator in the same lineage as Thymalin, marketed within the Khavinson tradition for immune restoration and healthy aging.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of thymic / immune-cell gene expression, in the thymic-peptide tradition of Thymalin and Thymogen.',
    researchAreas: ['Immune modulation', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Vladonix is the thymus-directed natural bioregulator of the Cytomax / Revilab line — the extract that sits alongside the thymic peptides already catalogued: Thymalin (the classic thymus extract) and Thymogen (the minimal Glu-Trp dipeptide). It featured in the long-running Khavinson observational work on immune-function markers with aging.',
      'As a tissue extract it is a standardized polypeptide fraction, not a single defined molecule, so it has no molecular formula or sequence. Its claims — immune restoration and aging-related endpoints — come from the same concentrated research tradition as the rest of the series, with limited independent replication. It is a research compound / supplement and is not FDA-approved.',
    ],
    keyResearch: [
      'Thymus bioregulator — a natural thymic peptide extract (complex A-6) in the immune-support lineage of Thymalin.',
      'Immune / aging focus — associated with the Khavinson observational work on immune markers with age.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Vladonix?',
        a: 'Vladonix is a natural thymus peptide complex (Cytomax A-6) marketed for immune support and healthy aging, the extract-based counterpart to Thymalin.',
      },
      {
        q: 'How does it relate to Thymalin and Thymogen?',
        a: 'All three are thymic peptides: Thymalin and Vladonix are thymus extracts, while Thymogen is the minimal synthetic dipeptide (Glu-Trp) distilled from that tradition.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Vladonix approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved, with evidence concentrated in one research tradition. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'ventfort',
    name: 'Ventfort',
    aliases: ['A-3 vessel peptide', 'vascular peptide complex'],
    categories: ['bioregulator'],
    shortDescription:
      'A natural blood-vessel peptide complex (Cytomax A-3) — the extract-based counterpart to Vesugen, targeting vascular tissue.',
    description:
      'Ventfort is a natural peptide complex extracted from vascular (blood-vessel) tissue (peptide complex A-3), part of the Russian Cytomax / Revilab bioregulator line. It is the extract-based vascular counterpart to the synthetic tripeptide Vesugen (Lys-Glu-Asp), marketed within the Khavinson tradition for endothelial and vascular support.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of vascular / endothelial gene expression, in the same lineage as the synthetic vessel peptide Vesugen.',
    researchAreas: ['Vascular health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Ventfort is the vessel-directed natural bioregulator of the Cytomax / Revilab line. It pairs with Vesugen, the synthetic Lys-Glu-Asp tripeptide already in this catalog: Ventfort is the natural vascular extract, Vesugen the defined synthetic short peptide modeled on the same tissue. In Khavinson protocols it is treated as a foundational entry because vascular function underlies every organ.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its vascular claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Vascular bioregulator — a natural vessel peptide extract (complex A-3), the extract counterpart to synthetic Vesugen.',
      'Endothelial / vascular focus — marketed for vessel elasticity and endothelial support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Ventfort?',
        a: 'Ventfort is a natural blood-vessel peptide complex (Cytomax A-3), marketed for vascular and endothelial support — the extract-based counterpart to the synthetic peptide Vesugen.',
      },
      {
        q: 'How does it relate to Vesugen?',
        a: 'Ventfort is the natural vascular extract; Vesugen is the defined synthetic tripeptide (Lys-Glu-Asp) modeled on the same tissue.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Ventfort approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'chelohart',
    name: 'Chelohart',
    aliases: ['A-14 heart peptide', 'cardiac peptide complex'],
    categories: ['bioregulator'],
    shortDescription:
      'A natural heart-muscle peptide complex (Cytomax A-14) — the extract-based counterpart to Cardiogen, targeting cardiac tissue.',
    description:
      'Chelohart is a natural peptide complex extracted from cardiac muscle (peptide complex A-14, from the heart of young calves or pigs), part of the Russian Cytomax / Revilab bioregulator line. It is the extract-based cardiac counterpart to the synthetic tetrapeptide Cardiogen (Ala-Glu-Asp-Arg), marketed within the Khavinson tradition for heart-muscle support.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of cardiomyocyte gene expression, in the same lineage as the synthetic heart peptide Cardiogen.',
    researchAreas: ['Cardiac health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Chelohart is the heart-directed natural bioregulator of the Cytomax / Revilab line, extracted from cardiac muscle tissue. It pairs with Cardiogen, the synthetic Ala-Glu-Asp-Arg tetrapeptide already catalogued: Chelohart is the natural cardiac extract, Cardiogen the defined synthetic short peptide modeled on the same tissue.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its claims — supporting contractile function and cellular repair in cardiac tissue — come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Cardiac bioregulator — a natural heart-muscle peptide extract (complex A-14), the extract counterpart to synthetic Cardiogen.',
      'Cardiomyocyte focus — marketed for contractile function and cellular repair in heart tissue within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Chelohart?',
        a: 'Chelohart is a natural heart-muscle peptide complex (Cytomax A-14), marketed for cardiac support — the extract-based counterpart to the synthetic peptide Cardiogen.',
      },
      {
        q: 'How does it relate to Cardiogen?',
        a: 'Chelohart is the natural cardiac extract; Cardiogen is the defined synthetic tetrapeptide (Ala-Glu-Asp-Arg) modeled on the same tissue.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Chelohart approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'cerluten',
    name: 'Cerluten',
    aliases: ['A-1 brain peptide', 'neuronal peptide complex'],
    categories: ['cognitive', 'bioregulator'],
    shortDescription:
      'A natural brain / CNS peptide complex (Cytomax A-1) — the extract-based counterpart to Pinealon, targeting neuronal tissue.',
    description:
      'Cerluten is a natural peptide complex extracted from cerebral-cortex and neuronal tissue (peptide complex A-1), part of the Russian Cytomax / Revilab bioregulator line. It is the extract-based neuronal counterpart to the synthetic tripeptide Pinealon (Glu-Asp-Arg), marketed within the Khavinson tradition for central-nervous-system and cognitive support.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of neuronal gene expression, in the same lineage as the synthetic brain peptide Pinealon.',
    researchAreas: ['Cognition', 'Neuroprotection', 'Peptide bioregulators'],
    background: [
      'Cerluten is the brain-directed natural bioregulator of the Cytomax / Revilab line, extracted from neuronal tissue. It pairs with Pinealon, the synthetic Glu-Asp-Arg tripeptide already catalogued: Cerluten is the natural neuronal extract, Pinealon the defined synthetic short peptide modeled on the same tissue.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its neurological claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Neuronal bioregulator — a natural brain peptide extract (complex A-1), the extract counterpart to synthetic Pinealon.',
      'CNS / cognition focus — marketed for neuronal recovery and cognitive support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Cerluten?',
        a: 'Cerluten is a natural brain / CNS peptide complex (Cytomax A-1), marketed for neuronal and cognitive support — the extract-based counterpart to the synthetic peptide Pinealon.',
      },
      {
        q: 'How does it relate to Pinealon?',
        a: 'Cerluten is the natural neuronal extract; Pinealon is the defined synthetic tripeptide (Glu-Asp-Arg) modeled on the same tissue.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Cerluten approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'suprefort',
    name: 'Suprefort',
    aliases: ['A-7 pancreas peptide', 'pancreatic peptide complex'],
    categories: ['bioregulator', 'metabolic'],
    shortDescription:
      'A natural pancreas peptide complex (Cytomax A-7) — the extract-based counterpart to Pancragen, targeting pancreatic tissue.',
    description:
      'Suprefort is a natural peptide complex extracted from pancreatic tissue (peptide complex A-7), part of the Russian Cytomax / Revilab bioregulator line. It is the extract-based pancreatic counterpart to the synthetic peptide Pancragen, marketed within the Khavinson tradition for carbohydrate-metabolism and pancreatic support.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of pancreatic gene expression, in the same lineage as the synthetic pancreas peptide Pancragen.',
    researchAreas: ['Carbohydrate metabolism', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Suprefort is the pancreas-directed natural bioregulator of the Cytomax / Revilab line. It pairs with Pancragen, the synthetic pancreatic short peptide already catalogued: Suprefort is the natural pancreatic extract, Pancragen the defined synthetic peptide modeled on the same tissue.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its metabolic claims — supporting carbohydrate metabolism and pancreatic function — come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Pancreatic bioregulator — a natural pancreas peptide extract (complex A-7), the extract counterpart to synthetic Pancragen.',
      'Metabolic focus — marketed for carbohydrate metabolism and pancreatic support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Suprefort?',
        a: 'Suprefort is a natural pancreas peptide complex (Cytomax A-7), marketed for metabolic and pancreatic support — the extract-based counterpart to the synthetic peptide Pancragen.',
      },
      {
        q: 'How does it relate to Pancragen?',
        a: 'Suprefort is the natural pancreatic extract; Pancragen is the defined synthetic peptide modeled on the same tissue.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Suprefort approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'taxorest',
    name: 'Taxorest',
    aliases: ['A-17 bronchi peptide', 'respiratory peptide complex'],
    categories: ['immune', 'bioregulator'],
    shortDescription:
      'A natural bronchial peptide complex (Cytomax A-17) — the extract-based counterpart to Bronchogen, targeting respiratory tissue.',
    description:
      'Taxorest is a natural peptide complex extracted from bronchial tissue (peptide complex A-17), part of the Russian Cytomax / Revilab bioregulator line. It is the extract-based respiratory counterpart to the synthetic tetrapeptide Bronchogen (Ala-Glu-Asp-Pro), marketed within the Khavinson tradition for bronchial and respiratory support.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of bronchial-epithelium gene expression, in the same lineage as the synthetic bronchi peptide Bronchogen.',
    researchAreas: ['Respiratory health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Taxorest is the bronchi-directed natural bioregulator of the Cytomax / Revilab line. It pairs with Bronchogen, the synthetic Ala-Glu-Asp-Pro tetrapeptide already catalogued: Taxorest is the natural bronchial extract, Bronchogen the defined synthetic short peptide modeled on the same tissue.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its respiratory claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Respiratory bioregulator — a natural bronchial peptide extract (complex A-17), the extract counterpart to synthetic Bronchogen.',
      'Bronchial focus — marketed for respiratory-tract support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Taxorest?',
        a: 'Taxorest is a natural bronchial peptide complex (Cytomax A-17), marketed for respiratory support — the extract-based counterpart to the synthetic peptide Bronchogen.',
      },
      {
        q: 'How does it relate to Bronchogen?',
        a: 'Taxorest is the natural bronchial extract; Bronchogen is the defined synthetic tetrapeptide (Ala-Glu-Asp-Pro) modeled on the same tissue.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Taxorest approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'testoluten',
    name: 'Testoluten',
    aliases: ['A-12 testis peptide', 'testicular peptide complex'],
    categories: ['reproductive', 'bioregulator'],
    shortDescription:
      'A natural testis peptide complex (Cytomax A-12) — the extract-based counterpart to Testagen, targeting testicular tissue.',
    description:
      'Testoluten is a natural peptide complex extracted from testicular tissue (peptide complex A-12), part of the Russian Cytomax / Revilab bioregulator line. It is the extract-based testicular counterpart to the synthetic peptide Testagen, marketed within the Khavinson tradition for male reproductive support.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of testicular gene expression, in the same lineage as the synthetic testis peptide Testagen.',
    researchAreas: ['Male reproductive health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Testoluten is the testis-directed natural bioregulator of the Cytomax / Revilab line. It pairs with Testagen, the synthetic testicular short peptide already catalogued: Testoluten is the natural testicular extract, Testagen the defined synthetic peptide modeled on the same tissue.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its reproductive claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Testicular bioregulator — a natural testis peptide extract (complex A-12), the extract counterpart to synthetic Testagen.',
      'Male-reproductive focus — marketed for testicular-function support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Testoluten?',
        a: 'Testoluten is a natural testis peptide complex (Cytomax A-12), marketed for male reproductive support — the extract-based counterpart to the synthetic peptide Testagen.',
      },
      {
        q: 'How does it relate to Testagen?',
        a: 'Testoluten is the natural testicular extract; Testagen is the defined synthetic peptide modeled on the same tissue.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Testoluten approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'cartalax',
    name: 'Cartalax',
    aliases: ['Kartalax', 'Ala-Glu-Asp', 'AED peptide', 'T-31', 'H-Ala-Glu-Asp-OH'],
    categories: ['bioregulator', 'healing-repair'],
    shortDescription:
      'Synthetic cartilage tripeptide (Ala-Glu-Asp) — the defined Cytogen counterpart of the Sigumir cartilage extract, studied only in cell culture.',
    description:
      'Cartalax (also spelled Kartalax; laboratory code T-31) is the synthetic tripeptide Ala-Glu-Asp (AED), 333.29 Da. The St. Petersburg bioregulator school presents it as the defined short peptide distilled from a cartilage polypeptide extract. Indexed experiments are in vitro, come from that institute, and have not been independently replicated. There is no registered human trial, and Cartalax is not FDA-approved.',
    mechanism:
      'Proposed short-peptide gene regulation in chondrogenic cells. In culture, the originating group reports higher SOX9, aggrecan, type II collagen, and COMP, and a shift in senescence-associated markers. No receptor, no measured nuclear uptake, and no plasma-stability data have been published for AED.',
    researchAreas: ['Cartilage biology', 'Aging biology', 'Connective tissue', 'Peptide bioregulators'],
    background: [
      'Cartalax is three L-amino acids, Ala-Glu-Asp (C12H19N3O8, PubChem CID 87815447, CAS 85806-95-7), with no disulfide, D-amino acid, or other modification. Vladimir Khavinson’s group at the St. Petersburg Institute of Bioregulation and Gerontology assigned it the laboratory code T-31 and the trade name Cartalax, and framed it as the synthetic stand-in for a polypeptide complex isolated from cartilage. Sigumir, already in this catalog, is that extract tradition (Cytomax complex A-4): a mixture with no single sequence. Cartalax is one molecule that can be synthesized and assayed. The bioregulator hypothesis says peptides this short enter the nucleus and bind DNA. For AED that step is unmeasured. An unmodified tripeptide is expected to be cleaved by plasma peptidases within minutes, and no pharmacokinetic study of Cartalax has been published.',
      'The cartilage-facing papers are two 2023 reports from the same circle. In replicatively aging human mesenchymal stem cells, AED at 200 ng/mL in the medium increased gene expression and protein synthesis of SOX9, aggrecan, type II collagen, and COMP; the parent cartilage polypeptide complex produced a similar marker pattern at 2,000 ng/mL (Myakisheva, Linkova, Diatlova, Polyakova, and Ryzhak, Advances in Gerontology 2023, PMID 37782646). In chondrocytes described as developing an aging-associated secretory phenotype, AED was reported to normalize p16, p21, p53, TNF-α, IL-1α, and Sirt1 (Myakisheva et al., Adv Gerontol 2023, PMID 37356100). Both endpoints are culture markers. Neither paper measured matrix repair, a joint, or a person. A separate Russian-language cell-count experiment from the same authors, outside PubMed, reported more chondrocytes at 200 ng/mL and did not measure cartilage-matrix genes.',
      'Older indexed work tests AED in other tissues, and several of those papers do not credit AED with the effect. In aging human thymocytes, the geroprotective result was reported for AB-9, not for T-31 (Lin’kova et al. 2011, PMID 22238759). In rat kidney cells, AED and the tripeptide EDL were both reported to raise proliferation and lower p16, p21, and p53 (Khavinson et al. 2014, PMID 25946838); a later cisplatin-injury paper attributed the renal effect to EDL. In rat skin fibroblasts, AED and Epitalon (AEDG) suppressed caspase-dependent apoptosis, and every short peptide in that comparison inhibited MMP-9 (Lin’kova et al. 2016, PMID 27259496). In human periodontal-ligament stem cells, the neuronal-marker increases were credited to KED and to a four-peptide mix, not to AED (Caputi et al. 2019, PMID 30791821). In a human bone-marrow mesenchymal line, AED at nanomolar concentrations was associated with higher NF-κB expression; the TERT difference in that paper was between aging models, not a peptide effect (Ashapkin et al. 2020, PMID 32399807). The group’s own English-language review of peptides and chondrogenic differentiation names nine candidates and does not include AED (Linkova et al. 2023, PMID 37176122).',
      'Animal and human data are thinner still. In ovariectomized rats, a model of bone loss, both T-31 and a cartilage extract limited the fall in bone mineral density, and the extract was the more effective of the two (Povorozniuk, Khavinson, et al., Adv Gerontol 2007, PMID 18306703). The endpoint is bone, not articular cartilage. The only human figures in circulation are in Russian patent RU2299741 (2007): knee-osteoarthritis patients given intramuscular AED, with less pain and better mobility described in a subset of cases, a saline comparison that is incompletely reported, and no radiographic change. That is a patent example, not a peer-reviewed trial, and it is not registered on ClinicalTrials.gov. A ClinicalTrials.gov query for Cartalax and Ala-Glu-Asp does not return an interventional study of this peptide. No laboratory outside the originating institute has published a replication.',
      'Research-use vendors sell Cartalax widely as a 20 mg lyophilized vial, usually labeled research use only, often with an HPLC certificate claiming roughly 99% purity. That commercial footprint is larger than the evidence. A recurring labeling error prints the sequence as the tetrapeptide Ala-Glu-Asp-Leu. That four-residue sequence is the one the trade literature attaches to Bronchogen, the respiratory bioregulator (this catalog records Bronchogen as Ala-Asp-Glu-Leu). PubChem’s synonym list for CID 87815447 also includes the string “H-Asp-Glu-Asp-OH”; the IUPAC name on that record is L-alanyl-L-glutamyl-L-aspartic acid, so the sequence is AED. Another CAS sometimes pasted onto vendor pages, 205640-90-0, is orexin A, a 33-residue neuropeptide, not this tripeptide. Cartalax is a research compound. It is not approved by the FDA, the EMA, or a comparable regulator, and nothing on this page is a dosing or treatment recommendation.',
    ],
    keyResearch: [
      'Chondrogenic markers in culture — AED at 200 ng/mL raised SOX9, aggrecan, type II collagen, and COMP in aging human mesenchymal stem cells; the cartilage polypeptide complex needed 2,000 ng/mL for a similar pattern (Myakisheva et al., Adv Gerontol 2023, PMID 37782646).',
      'Senescence markers in chondrocytes — AED was reported to normalize p16, p21, p53, TNF-α, IL-1α, and Sirt1 (Myakisheva et al. 2023, PMID 37356100). Cell culture only.',
      'Null or reassigned results — thymocyte geroprotection was AB-9, not T-31 (PMID 22238759); periodontal neuronal markers were KED and a peptide mix (PMID 30791821); a TERT change in bone-marrow MSCs was the aging model, not AED (PMID 32399807).',
      'Parent extract — Sigumir is the cartilage/bone polypeptide fraction. Linkova et al. 2023 (PMID 37176122) review chondrogenic peptides and do not list AED. The extract, not the tripeptide, is what that school has described as further along in Russian osteoarthritis work.',
      'Human record — no ClinicalTrials.gov registration. The 2007 patent RU2299741 describes symptom changes in knee osteoarthritis and is not a peer-reviewed trial. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Cartalax?',
        a: 'Cartalax (Kartalax, T-31) is the synthetic tripeptide Ala-Glu-Asp, 333.29 Da (C12H19N3O8, PubChem CID 87815447, CAS 85806-95-7). It is the defined short peptide the Khavinson school pairs with a cartilage extract. Sigumir is that extract in this catalog.',
      },
      {
        q: 'Is Cartalax the same as Ala-Glu-Asp-Leu?',
        a: 'No. Cartalax is the tripeptide Ala-Glu-Asp (AED). Ala-Glu-Asp-Leu is a tetrapeptide vendors usually attach to Bronchogen. Pages that print AEDL on a Cartalax vial are naming a different sequence.',
      },
      {
        q: 'Does it repair cartilage?',
        a: 'The published cartilage work measures gene and protein markers in cultured human mesenchymal stem cells (PMID 37782646) and senescence-associated markers in cultured chondrocytes (PMID 37356100). Those are not repaired joints, and no laboratory outside the originating institute has repeated them. There is no registered human trial.',
      },
      {
        q: 'How widely is it sold?',
        a: 'Research-use shops in the US and UK commonly list it as a 20 mg lyophilized vial, labeled for laboratory use only. That supply is widespread relative to the evidence, which remains preclinical and single-tradition. It is not an approved drug.',
      },
      {
        q: 'How is Cartalax different from Sigumir?',
        a: 'Sigumir is a polypeptide fraction extracted from cartilage and bone, with no single sequence. Cartalax is one synthetic tripeptide proposed as a defined component of that tradition, so identity and purity can be specified. Findings for the extract do not transfer to the tripeptide.',
      },
      {
        q: 'Is Cartalax approved?',
        a: 'No. It is a research compound and is not FDA-approved. This page is a research and educational reference, not medical advice.',
      },
    ],
    sequence: 'AED',
    molecularWeight: 333.29,
    molecularFormula: 'C12H19N3O8',
    cas: '85806-95-7',
    pubchemCid: 87815447,
    storage:
      'Lyophilized powder, frozen (about −20 °C), dry, and protected from light. The two acidic side chains make the free peptide hygroscopic; warm it to room temperature before opening so moisture does not condense on the solid.',
    handling:
      'Routine solid-phase tripeptide. Identity is the practical risk: confirm Ala-Glu-Asp by mass (monoisotopic mass 333.12 Da) rather than accepting a label that reads Ala-Glu-Asp-Leu or cites CAS 205640-90-0, which is orexin A. No disulfide or oxidation-prone residue.',
  },
  {
    slug: 'sigumir',
    name: 'Sigumir',
    aliases: ['A-4 cartilage peptide', 'cartilage / bone peptide complex'],
    categories: ['bioregulator', 'healing-repair'],
    shortDescription:
      'A natural cartilage and bone peptide complex (Cytomax A-4) from the Khavinson bioregulator line, marketed for joint and connective-tissue support.',
    description:
      'Sigumir is a natural peptide complex extracted from cartilage and bone tissue (peptide complex A-4), part of the Russian Cytomax / Revilab bioregulator line. It is marketed within the Khavinson tradition for joint, cartilage, and connective-tissue support. Cartalax (Ala-Glu-Asp) is the defined synthetic tripeptide that tradition pairs with this extract.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of chondrocyte / osteoblast gene expression, in the Cytomax extract tradition.',
    researchAreas: ['Joint & cartilage health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Sigumir is the cartilage- and bone-directed natural bioregulator of the Cytomax / Revilab line, extracted from connective tissue. Cartalax (Ala-Glu-Asp, T-31) is the defined synthetic tripeptide that school later assigned to this tissue. The extract and the tripeptide are different materials: results reported for one do not establish the other.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its joint and connective-tissue claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Connective-tissue bioregulator — a natural cartilage and bone peptide extract (complex A-4).',
      'Joint / cartilage focus — marketed for chondrocyte and osteoblast support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Sigumir?',
        a: 'Sigumir is a natural cartilage and bone peptide complex (Cytomax A-4), marketed for joint and connective-tissue support within the Khavinson bioregulator tradition.',
      },
      {
        q: 'Does it have a synthetic counterpart?',
        a: 'Cartalax (Ala-Glu-Asp) is the defined synthetic tripeptide the same research tradition pairs with cartilage. Sigumir itself remains a tissue extract. The two are catalogued separately because a polypeptide fraction and a single tripeptide are not the same substance.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Sigumir approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'gotratix',
    name: 'Gotratix',
    aliases: ['A-11 muscle peptide', 'skeletal-muscle peptide complex'],
    categories: ['bioregulator', 'healing-repair'],
    shortDescription:
      'A natural skeletal-muscle peptide complex (Cytomax A-11) from the Khavinson bioregulator line, marketed for muscle-tissue support.',
    description:
      'Gotratix is a natural peptide complex extracted from skeletal-muscle tissue (peptide complex A-11), part of the Russian Cytomax / Revilab bioregulator line. It is marketed within the Khavinson tradition for muscle-tissue recovery and support, with no defined synthetic short-peptide counterpart in the catalog.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of myocyte gene expression, in the Cytomax extract tradition.',
    researchAreas: ['Muscle tissue support', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Gotratix is the skeletal-muscle-directed natural bioregulator of the Cytomax / Revilab line, extracted from muscle tissue. It has no defined synthetic Cytogen counterpart in this catalog — the extract is the only form marketed within the tradition. It sits conceptually alongside the muscle-preservation axis, though it is a bioregulator preparation rather than a myostatin- or activin-targeted agent.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its muscle claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Muscle bioregulator — a natural skeletal-muscle peptide extract (complex A-11).',
      'Myocyte focus — marketed for muscle-tissue recovery and support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Gotratix?',
        a: 'Gotratix is a natural skeletal-muscle peptide complex (Cytomax A-11), marketed for muscle-tissue support within the Khavinson bioregulator tradition.',
      },
      {
        q: 'Is it related to the myostatin / activin muscle peptides?',
        a: 'Not directly — Gotratix is a bioregulator tissue extract, a different mechanism class from the myostatin- and activin-targeted agents on the muscle-preservation axis.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Gotratix approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'svetinorm',
    name: 'Svetinorm',
    aliases: ['A-2 liver peptide', 'hepatic peptide complex'],
    categories: ['bioregulator', 'longevity'],
    shortDescription:
      'A natural liver peptide complex (Cytomax A-2) from the Khavinson bioregulator line, marketed for hepatic support.',
    description:
      'Svetinorm is a natural peptide complex extracted from liver tissue (peptide complex A-2), part of the Russian Cytomax / Revilab bioregulator line. It is marketed within the Khavinson tradition for hepatic and detoxification support, with no defined synthetic short-peptide counterpart in the catalog.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of hepatocyte gene expression, in the Cytomax extract tradition.',
    researchAreas: ['Hepatic health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Svetinorm is the liver-directed natural bioregulator of the Cytomax / Revilab line, extracted from hepatic tissue. It has no defined synthetic Cytogen counterpart in this catalog — the extract is the only form marketed within the tradition.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its hepatic claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Hepatic bioregulator — a natural liver peptide extract (complex A-2).',
      'Hepatocyte focus — marketed for liver-function and detoxification support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Svetinorm?',
        a: 'Svetinorm is a natural liver peptide complex (Cytomax A-2), marketed for hepatic support within the Khavinson bioregulator tradition.',
      },
      {
        q: 'Does it have a synthetic counterpart?',
        a: 'No — Svetinorm has no defined synthetic Cytogen peptide in this catalog; the tissue extract is the only marketed form.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Svetinorm approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'visoluten',
    name: 'Visoluten',
    aliases: ['A-5 retina peptide', 'retinal peptide complex'],
    categories: ['bioregulator', 'longevity'],
    shortDescription:
      'A natural retina peptide complex (Cytomax A-5) from the Khavinson bioregulator line, marketed for eye and retinal support.',
    description:
      'Visoluten is a natural peptide complex extracted from retinal tissue (peptide complex A-5), part of the Russian Cytomax / Revilab bioregulator line. It is marketed within the Khavinson tradition for eye and retinal support, with no defined synthetic short-peptide counterpart in the catalog.',
    mechanism:
      'Proposed tissue-selective (bioregulator) modulation of retinal-cell gene expression, in the Cytomax extract tradition.',
    researchAreas: ['Eye & retinal health', 'Aging biology', 'Peptide bioregulators'],
    background: [
      'Visoluten is the retina-directed natural bioregulator of the Cytomax / Revilab line, extracted from retinal tissue. It has no defined synthetic Cytogen counterpart in this catalog — the extract is the only form marketed within the tradition.',
      'As a tissue extract it is a standardized polypeptide fraction with no single molecular formula or sequence. Its retinal claims come from the same concentrated research tradition as the rest of the series, with limited independent replication, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Retinal bioregulator — a natural retina peptide extract (complex A-5).',
      'Ophthalmic focus — marketed for retinal-cell and eye support within Khavinson protocols.',
      'A tissue extract — a polypeptide fraction with no single formula or sequence.',
      'Evidence quality — concentrated in one research tradition; preliminary. Not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Visoluten?',
        a: 'Visoluten is a natural retina peptide complex (Cytomax A-5), marketed for eye and retinal support within the Khavinson bioregulator tradition.',
      },
      {
        q: 'Does it have a synthetic counterpart?',
        a: 'No — Visoluten has no defined synthetic Cytogen peptide in this catalog; the tissue extract is the only marketed form.',
      },
      {
        q: 'Does it have a molecular formula?',
        a: 'No — it is a tissue extract (a polypeptide fraction), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Visoluten approved?',
        a: 'No — it is a research compound / supplement, not FDA-approved. This page is a research and educational reference.',
      },
    ],
  },
  {
    slug: 'semax',
    name: 'Semax',
    categories: ['cognitive'],
    shortDescription: 'Russian synthetic ACTH(4-10) analog studied for nootropic and neuroprotective effects.',
    description:
      'Semax is a heptapeptide analog of ACTH(4-10) developed in Russia, used clinically there for stroke and cognitive disorders. Preclinical studies report BDNF / NGF upregulation.',
    mechanism: 'BDNF / NGF induction; melanocortin signaling without HPA activation.',
    researchAreas: ['Ischemic stroke recovery', 'Cognition', 'Neuroprotection'],
    background: [
      'Semax is a synthetic heptapeptide based on a fragment of adrenocorticotropic hormone, ACTH(4-10), modified for stability. It was developed in Russia, where it is used clinically for stroke and cognitive disorders.',
      'Unlike full ACTH, Semax does not activate the stress (HPA) axis; instead, preclinical research focuses on its reported induction of neurotrophic factors such as BDNF and NGF. Outside Russia it is not FDA-approved and the controlled-trial base is limited.',
    ],
    keyResearch: [
      'Neurotrophic signaling — researchers measured changes in BDNF and TrkB expression in the rat hippocampus (PMID 16996037).',
      'Monoamine signaling — a rodent study examined changes in dopamine and serotonin systems after exposure to Semax (PMID 16362768).',
      'Stroke rehabilitation — researchers tracked motor performance, daily activities and plasma BDNF during recovery after ischemic stroke (PMID 29798983).',
      'Compared to Selank — the studies cited here address stroke rehabilitation for Semax and anxiety symptoms for Selank. They did not compare the two peptides directly.',
    ],
    faqs: [
      {
        q: 'What is Semax?',
        a: 'Semax is a synthetic ACTH(4-10) analog studied for nootropic and neuroprotective effects, used clinically in Russia for stroke and cognitive disorders.',
      },
      {
        q: 'How does it work?',
        a: 'Research points to induction of neurotrophic factors (BDNF, NGF) and melanocortin signaling, without activating the stress axis.',
      },
      {
        q: 'Is Semax FDA-approved?',
        a: 'No — it is approved and used in Russia but is a research compound elsewhere. This page is a research and educational reference.',
      },
      {
        q: 'What is it studied for?',
        a: 'Ischemic stroke recovery, cognition, and neuroprotection, with most controlled data from Russian clinical use.',
      },
    ],
    sequence: 'MEHFPGP',
    cas: '80714-61-0',
  },
  {
    slug: 'selank',
    name: 'Selank',
    categories: ['cognitive'],
    shortDescription: 'Synthetic heptapeptide analog of tuftsin investigated as an anxiolytic.',
    description:
      'Selank is a synthetic analog of the immunomodulatory peptide tuftsin, developed in Russia. Reported activity includes anxiolytic effects without sedation or dependence in clinical and preclinical work.',
    mechanism: 'Modulation of GABAergic and serotonergic systems; enkephalinase inhibition.',
    researchAreas: ['Generalized anxiety', 'Cognitive performance'],
    background: [
      'Selank is a synthetic heptapeptide based on tuftsin, an immunomodulatory peptide fragment. Like Semax, it was developed in Russia, where it is used clinically as an anxiolytic.',
      'Research interest centers on achieving anxiolytic and mild cognitive effects without the sedation, dependence, or withdrawal associated with benzodiazepines. Proposed mechanisms include modulation of GABAergic and serotonergic signaling and inhibition of enkephalin breakdown. It is not FDA-approved.',
    ],
    keyResearch: [
      'Anxiety symptoms — a clinical study compared phenazepam alone with phenazepam plus Selank. It did not test Selank alone or establish freedom from dependence (PMID 26356395).',
      'GABA signaling — researchers measured changes in the expression of genes involved in GABA signaling in rats. The proposed receptor mechanism remains uncertain (PMID 26924987).',
      'Enkephalin metabolism — researchers investigated inhibition of enzymes that break down enkephalins as a possible mechanism for effects on anxiety (PMID 11550013).',
      'Compared to Semax — research on anxiety symptoms addresses a different question from the Semax studies of recovery after stroke.',
    ],
    faqs: [
      {
        q: 'What is Selank?',
        a: 'Selank is a synthetic tuftsin analog studied as an anxiolytic, used clinically in Russia, with reported calming effects without sedation or dependence.',
      },
      {
        q: 'How does it differ from benzodiazepines?',
        a: 'Research interest is in anxiolytic effects without the sedation, tolerance, and withdrawal characteristic of benzodiazepines, via different proposed mechanisms.',
      },
      {
        q: 'Is Selank approved?',
        a: 'It is approved and used in Russia but is a research compound elsewhere; it is not FDA-approved. This page is a research and educational reference.',
      },
      {
        q: 'What is it studied for?',
        a: 'Generalized anxiety and cognitive performance.',
      },
    ],
    sequence: 'TKPRPGP',
    cas: '129954-34-3',
  },
  {
    slug: 'dsip',
    name: 'DSIP',
    aliases: ['Delta Sleep-Inducing Peptide'],
    categories: ['cognitive'],
    shortDescription: 'Nonapeptide first isolated in 1977 in a search for a sleep factor; its link to sleep remains weakly documented. Research use only.',
    description:
      'DSIP is a nine-amino-acid neuropeptide first isolated from rabbit cerebral venous blood. It was proposed as a sleep-promoting factor, but no gene, precursor protein or receptor has been identified, and the sleep hypothesis remains weak (PMID 16539679).',
    mechanism: 'Mechanism remains incompletely characterized; likely multimodal CNS modulation.',
    researchAreas: ['Sleep biology', 'Stress physiology'],
    background: [
      'DSIP (Delta Sleep-Inducing Peptide) is a nine-amino-acid peptide characterized in 1977 by the Schoenenberger–Monnier group in Basel from the cerebral venous blood of rabbits in induced sleep (Schoenenberger et al., PNAS 1977, PMID 265572). Its name reflects the early observation that it promoted slow-wave (delta) EEG activity.',
      'A 2006 review concludes that the DSIP–sleep link was never further characterized, partly because no DSIP gene, protein or receptor was isolated, and that in its authors’ rodent and rabbit work some synthetic analogues, not DSIP itself, promoted slow-wave sleep (Kovalzon & Strekalova, J Neurochem 2006, PMID 16539679). Human data are small and old: a 1987 double-blind, placebo-controlled study in 14 adults with chronic insomnia reported better sleep over seven nights (Schneider-Helmert, Eur Neurol 1987, PMID 3622582), and it has not been replicated at scale. In July 2026 the FDA Pharmacy Compounding Advisory Committee voted 7–6 against adding DSIP (as emideltide) to the 503A bulks list. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Isolation — characterized in 1977 from rabbit cerebral venous blood as a candidate delta-sleep factor (PMID 265572).',
      'Sleep — one small double-blind, placebo-controlled study in 14 adults with chronic insomnia (PMID 3622582); not replicated at scale.',
      'Weak sleep-factor hypothesis — no gene, precursor or receptor identified, and some analogues, not DSIP itself, promoted slow-wave sleep in animal work (PMID 16539679).',
      'Other reported effects — a 1986 review covers non-sleep effects and a possible, unestablished adrenergic mechanism (Graf & Kastin, Peptides 1986, PMID 3550726).',
      'Regulatory — DSIP (emideltide) is not among the six peptides in the final HHS enforcement policy of December 2026. DSIP has no FDA approval.',
    ],
    faqs: [
      {
        q: 'What is DSIP?',
        a: 'DSIP (Delta Sleep-Inducing Peptide) is a naturally occurring neuropeptide first isolated for its sleep-promoting properties, studied in sleep and stress research.',
      },
      {
        q: 'How does DSIP work?',
        a: 'Its mechanism is not established. No receptor has been identified, and a 2006 review describes the sleep-factor hypothesis as poorly documented (PMID 16539679).',
      },
      {
        q: 'What is it studied for?',
        a: 'Mainly slow-wave sleep, in animal work and one small 1987 human study (PMID 3622582). The evidence is old and limited.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    sequence: 'WAGGDASGE',
    molecularWeight: 848.8,
    cas: '62568-57-4',
  },
  {
    slug: 'cerebrolysin',
    name: 'Cerebrolysin',
    aliases: ['FPF-1070', 'porcine brain-derived peptide preparation'],
    categories: ['cognitive'],
    shortDescription:
      'A porcine-brain-derived mixture of neuropeptides and free amino acids with neurotrophic activity — approved for stroke and dementia outside the US.',
    description:
      'Cerebrolysin is not a single molecule but a standardized mixture — low-molecular-weight neuropeptides (about 15%) and free amino acids (about 85%) produced by enzymatic breakdown of purified pig-brain proteins. Its small peptide fraction is able to cross the blood–brain barrier, where it is studied for mimicking the brain’s own neurotrophic factors. It is one of the most widely used injectable nootropics in the world, approved in dozens of countries for stroke, traumatic brain injury, and dementia — though not by the FDA.',
    mechanism:
      'Neurotrophic and neuroprotective activity attributed to peptide fragments that mimic endogenous neurotrophic factors (BDNF, NGF, GDNF, CNTF), supporting neuronal survival, neuroplasticity, and synaptogenesis.',
    researchAreas: ['Stroke recovery', 'Traumatic brain injury', 'Vascular dementia', 'Alzheimer’s disease', 'Neuroprotection'],
    background: [
      'Cerebrolysin belongs to a small group of entries in this catalog that are not single peptides at all but defined biological mixtures — like the glycoprotein hormones, it cannot be captured by one molecular formula. It is manufactured by EVER Pharma (originally EBEWE, Austria) from purified porcine brain proteins broken down by controlled enzymatic hydrolysis, yielding a reproducible blend of short neuropeptides and free amino acids standardized by peptide-nitrogen content rather than by a sequence.',
      'The rationale is neurotrophic mimicry: the low-molecular-weight peptide fraction is small enough to cross the blood–brain barrier and is proposed to reproduce, in part, the actions of the brain’s own growth factors — BDNF, NGF, GDNF and others — that support neuron survival and synapse formation. It has one of the largest clinical literatures of any nootropic, spanning ischemic stroke, traumatic brain injury, vascular dementia, and Alzheimer’s disease, and is approved in roughly 44 countries across Europe and Asia. It is not FDA-approved in the United States, where it is imported and used off-label.',
    ],
    keyResearch: [
      'Neuronal survival — researchers studied the effects of this porcine brain-derived mixture on cultured neurons from chicken embryos (PMID 11145001).',
      'Ischemic stroke — a meta-analysis of randomized trials found insufficient evidence to support routine use for functional recovery after acute ischemic stroke (PMID 28458521).',
      'Traumatic brain injury — a systematic review examined outcomes in patients recovering from traumatic brain injury (PMID 36979317).',
      'Vascular dementia — a Cochrane review found the evidence too weak to draw firm conclusions about cognitive benefits (PMID 31710397).',
    ],
    faqs: [
      {
        q: 'What is Cerebrolysin?',
        a: 'Cerebrolysin is a standardized mixture of small neuropeptides and free amino acids made from purified porcine brain proteins, studied for neurotrophic and neuroprotective effects in stroke, brain injury, and dementia.',
      },
      {
        q: 'Is it a single peptide?',
        a: 'No — it is a defined biological mixture (about 15% low-molecular-weight peptides and 85% free amino acids), so it has no single sequence or molecular formula.',
      },
      {
        q: 'Is Cerebrolysin FDA-approved?',
        a: 'No. It is approved in roughly 44 countries across Europe and Asia for stroke, traumatic brain injury, and dementia, but it is not FDA-approved in the United States. This page is a research and educational reference.',
      },
      {
        q: 'How is it thought to work?',
        a: 'Its small peptides can cross the blood–brain barrier and are proposed to mimic the brain’s own neurotrophic factors (BDNF, NGF, GDNF), supporting neuron survival and synapse formation.',
      },
    ],
    synthesisNotes:
      'Cerebrolysin is not synthesized but manufactured from purified porcine brain protein by controlled enzymatic hydrolysis, then standardized — its potency is defined by peptide-nitrogen content and a consistent low-molecular-weight profile, not by a single sequence or purity number. Because it is a biological mixture, quality rests on batch-to-batch reproducibility, species-source control, and freedom from larger proteins, closer to a biologic than to a synthetic peptide.',
  },
  {
    slug: 'dihexa',
    name: 'Dihexa',
    aliases: ['PNB-0408', 'N-hexanoic-Tyr-Ile-(6) aminohexanoic amide'],
    categories: ['cognitive'],
    shortDescription:
      'An orally active angiotensin IV–derived peptidomimetic reported as an extraordinarily potent synaptogenic (synapse-forming) compound.',
    description:
      'Dihexa is a small peptidomimetic derived from angiotensin IV, developed to promote the formation of new synapses. It works through the hepatocyte growth factor (HGF) / c-Met system rather than a classic neurotransmitter pathway, and it was reported in preclinical work to be orders of magnitude more potent than BDNF at driving synaptogenesis — which is why it draws intense interest as a cognitive research compound despite very limited human data.',
    mechanism:
      'Proposed potentiation of hepatocyte growth factor (HGF) signaling at its receptor c-Met, promoting synaptogenesis; derived from the angiotensin IV / AT4 system.',
    researchAreas: ['Cognition', 'Synaptogenesis', 'Neurodegeneration'],
    background: [
      'Dihexa came out of work by Joseph Harding and colleagues at Washington State University on angiotensin IV, a fragment of the blood-pressure hormone angiotensin that unexpectedly turned out to support learning and memory. The team engineered a stabilized, orally active, blood–brain-barrier-penetrant derivative — Dihexa — designed to keep the pro-cognitive activity while surviving in the body long enough to matter.',
      'Its headline claim is potency: in preclinical assays Dihexa was reported to promote new synapse formation at concentrations far below those needed by brain-derived neurotrophic factor (BDNF), acting by enhancing signaling of hepatocyte growth factor (HGF) through its receptor c-Met. That mechanism and potency make it a compelling research tool for neurodegeneration, but the same properties — a small molecule that powerfully drives cell signaling — mean its safety is essentially uncharacterized in humans. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Synaptogenesis — reported in preclinical work to promote new synapse formation with very high potency (orders of magnitude beyond BDNF in the original assays).',
      'HGF / c-Met mechanism — proposed to work by potentiating hepatocyte growth factor signaling at the c-Met receptor.',
      'Angiotensin IV origin — engineered from the pro-cognitive AT4-system peptide angiotensin IV for oral activity and brain penetration.',
      'Neurodegeneration research — studied as a candidate for cognitive-decline models; human data are very limited.',
      'Not FDA-approved — an early-stage research compound with an uncharacterized human safety profile.',
    ],
    faqs: [
      {
        q: 'What is Dihexa?',
        a: 'Dihexa is an orally active peptidomimetic derived from angiotensin IV, studied as a highly potent promoter of new synapse formation via the HGF / c-Met pathway.',
      },
      {
        q: 'Why is it considered so potent?',
        a: 'In the original preclinical assays it promoted synaptogenesis at concentrations orders of magnitude lower than BDNF, a benchmark neurotrophic factor.',
      },
      {
        q: 'How does it work?',
        a: 'It is proposed to enhance hepatocyte growth factor (HGF) signaling through the c-Met receptor, rather than acting on a classic neurotransmitter system.',
      },
      {
        q: 'Is Dihexa safe or approved?',
        a: 'No — it is an early-stage research compound, not FDA-approved, and its safety in humans is essentially uncharacterized. This page is a research and educational reference.',
      },
    ],
    molecularWeight: 504.7,
    molecularFormula: 'C27H44N4O5',
    cas: '1401708-83-5',
    pubchemCid: 129010512,
  },
  {
    slug: 'melanotan-2',
    name: 'Melanotan II',
    aliases: ['MT-2', 'MT-II'],
    categories: ['cosmetic', 'reproductive'],
    shortDescription: 'Synthetic cyclic analog of α-MSH; non-selective melanocortin receptor agonist.',
    description:
      'Melanotan II is a cyclic heptapeptide α-MSH analog developed at the University of Arizona. Acts as a non-selective agonist across MC1R, MC3R, MC4R, and MC5R — pigmentation and sexual-response effects have both been documented.',
    mechanism: 'Non-selective melanocortin receptor (MC1-5R) agonism.',
    researchAreas: ['Pigmentation biology', 'Sexual dysfunction', 'Photoprotection'],
    background: [
      'Melanotan II is a synthetic cyclic analog of α-melanocyte-stimulating hormone (α-MSH), developed at the University of Arizona. It is a non-selective agonist across the melanocortin receptors MC1R through MC5R.',
      'Through MC1R it stimulates melanin production (pigmentation); through MC4R it influences central sexual-response pathways. Both effects are documented in research, but its non-selectivity also drives side effects, and it is not FDA-approved.',
    ],
    keyResearch: [
      'Pigmentation — MC1R agonism stimulates eumelanin production via Gs-coupled cAMP signaling.',
      'Central sexual response — MC4R activation drives arousal effects; the same MC4R activity also produces the nausea, flushing, and spontaneous erections documented in human studies.',
      'Compared to Melanotan I (afamelanotide) — MT-II is a truncated, non-selective MC1–5R agonist, whereas afamelanotide is highly MC1R-selective and FDA-approved (Scenesse) for photoprotection in erythropoietic protoporphyria.',
      'Relationship to PT-141 — PT-141 (bremelanotide) is a metabolite refined toward MC4R / sexual response and away from pigmentation.',
      'Not FDA-approved — its non-selectivity drives off-target effects; research compound.',
    ],
    faqs: [
      {
        q: 'What is Melanotan II?',
        a: 'Melanotan II is a synthetic, non-selective melanocortin-receptor agonist (an α-MSH analog) studied for pigmentation and sexual-response effects.',
      },
      {
        q: 'How is it related to PT-141?',
        a: 'PT-141 (bremelanotide) is a melanocortin agonist with preferential MC4R activity studied for sexual function; Melanotan II is non-selective and also drives pigmentation.',
      },
      {
        q: 'Is it approved?',
        a: 'No — Melanotan II is not FDA-approved. This page is a research and educational reference, not a usage recommendation.',
      },
      {
        q: 'What receptors does it act on?',
        a: 'It activates melanocortin receptors MC1R through MC5R without selectivity.',
      },
    ],
    cas: '121062-08-6',
    // Ac-Nle-cyclo(Asp-His-D-Phe-Arg-Trp-Lys)-NH2. Nle scored as Leu.
    sequence: 'LDHFRWK (Nle as Leu; lactam Asp–Lys; N-acetyl, C-amide)',
  },
  {
    slug: 'melanotan-1',
    name: 'Afamelanotide',
    aliases: ['Melanotan I', 'Melanotan-1', 'MT-I', 'MT-1', 'CUV1647', 'Scenesse'],
    categories: ['cosmetic'],
    shortDescription:
      'MC1R-selective α-MSH analog; FDA-approved (Scenesse) for photoprotection in erythropoietic protoporphyria.',
    description:
      'Afamelanotide (Melanotan I) is a 13-amino-acid linear analog of α-melanocyte-stimulating hormone (α-MSH), highly selective for the melanocortin-1 receptor (MC1R). It is FDA-approved as Scenesse — delivered as a controlled-release subcutaneous implant — to increase pain-free light exposure in adults with a history of phototoxic reactions from erythropoietic protoporphyria (EPP).',
    mechanism:
      'MC1R-selective melanocortin agonism, driving eumelanin synthesis (photoprotection) via Gs-coupled cAMP signaling.',
    researchAreas: ['Photoprotection', 'Pigmentation biology'],
    background: [
      'Afamelanotide is the [Nle4, D-Phe7] analog of α-MSH — substitutions that confer metabolic stability and high MC1R selectivity (roughly three orders of magnitude lower affinity for MC3R/MC4R than for MC1R).',
      'Unlike the non-selective Melanotan II, afamelanotide’s MC1R selectivity keeps its action largely confined to pigmentation/photoprotection, which is what allowed it to reach approval. It is administered as a controlled-release subcutaneous implant (Scenesse) rather than by injection.',
    ],
    keyResearch: [
      'FDA-approved as Scenesse (2019) for photoprotection in erythropoietic protoporphyria (EPP) — the first approved treatment for the condition.',
      'MC1R-selective — ~1000-fold lower affinity for MC3R/MC4R, so it drives eumelanin production without the MC4R-mediated sexual-response and nausea effects of non-selective analogs.',
      'Studied beyond EPP in solar urticaria, nonsegmental vitiligo (with narrow-band UVB), and xeroderma pigmentosum.',
      'Compared to Melanotan II — afamelanotide is linear, MC1R-selective, and approved; Melanotan II is cyclic, non-selective (MC1–5R), and unapproved.',
    ],
    faqs: [
      {
        q: 'What is afamelanotide?',
        a: 'Afamelanotide (Melanotan I) is an MC1R-selective α-MSH analog, FDA-approved as Scenesse for photoprotection in erythropoietic protoporphyria.',
      },
      {
        q: 'How is it different from Melanotan II?',
        a: 'Afamelanotide is MC1R-selective and FDA-approved; Melanotan II is non-selective across MC1–5R (including the MC4R activity that drives side effects) and is not approved.',
      },
      {
        q: 'How is it administered?',
        a: 'As a controlled-release subcutaneous implant (Scenesse), not a self-administered injection.',
      },
    ],
    molecularFormula: 'C78H111N21O19',
    molecularWeight: 1646.8,
    pubchemCid: 16197727,
    fdaApproved: true,
    // Ac-Ser-Tyr-Ser-Nle-Glu-His-D-Phe-Arg-Trp-Gly-Lys-Pro-Val-NH2.
    // Nle scored as Met (neutral).
    sequence: 'SYSMEHFRWGKPV (Nle4 as Met; N-acetyl, C-amide)',
  },
  {
    slug: 'pt-141',
    name: 'PT-141',
    aliases: ['Bremelanotide', 'Vyleesi'],
    categories: ['reproductive'],
    shortDescription: 'Melanocortin-4 receptor agonist FDA-approved for HSDD in premenopausal women.',
    description:
      'Bremelanotide (PT-141) is a cyclic heptapeptide melanocortin agonist with preferential activity at MC4R. Approved by the FDA in 2019 for hypoactive sexual desire disorder in premenopausal women.',
    mechanism: 'MC4R-preferential melanocortin agonism in CNS sexual-response circuits.',
    researchAreas: ['HSDD', 'CNS sexual response', 'Ischemia models'],
    background: [
      'PT-141 (bremelanotide) is a cyclic heptapeptide melanocortin agonist with preferential activity at the MC4R receptor. It is a metabolite of Melanotan II, refined away from pigmentation toward central sexual-response pathways.',
      'Unlike vascular treatments for sexual dysfunction, PT-141 acts in the central nervous system on the circuits that govern desire and arousal. It is FDA-approved (Vyleesi, 2019) for hypoactive sexual desire disorder (HSDD) in premenopausal women.',
    ],
    keyResearch: [
      'Central arousal mechanism — a cyclic α-MSH analog acting on melanocortin MC3R / MC4R in the hypothalamus to drive sexual desire independent of the reproductive hormone axis (Molinoff / Diamond et al., 2003).',
      'HSDD — FDA-approved (Vyleesi, 2019) for hypoactive sexual desire disorder in premenopausal women.',
      'Distinct from vascular agents — acts on central desire circuits rather than on blood flow.',
      'Compared to kisspeptin — PT-141 produces acute central arousal via melanocortin receptors, while kisspeptin acts upstream on the GnRH hormone axis; they address different research questions.',
      'FDA-approved (Vyleesi) — for a specific indication.',
    ],
    faqs: [
      {
        q: 'What is PT-141?',
        a: 'PT-141 (bremelanotide) is a melanocortin MC4R agonist FDA-approved (Vyleesi) for hypoactive sexual desire disorder in premenopausal women.',
      },
      {
        q: 'How does it differ from erectile-dysfunction medications?',
        a: 'Those act on blood flow; PT-141 acts centrally, on the brain circuits that govern sexual desire and arousal.',
      },
      {
        q: 'How is it related to Melanotan II?',
        a: 'PT-141 is a metabolite of Melanotan II, refined toward MC4R and sexual-response activity and away from pigmentation.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this page is a research and educational reference, not medical advice.',
      },
    ],
    cas: '189691-06-3',
    fdaApproved: true,
    // Ac-Nle-cyclo(Asp-His-D-Phe-Arg-Trp-Lys)-OH. Nle scored as Leu.
    sequence: 'LDHFRWK (Nle as Leu; lactam Asp–Lys; N-acetyl)',
  },
  {
    slug: 'kisspeptin-10',
    name: 'Kisspeptin-10',
    categories: ['reproductive'],
    shortDescription: 'C-terminal decapeptide fragment of kisspeptin; potent GnRH secretagogue.',
    description:
      'Kisspeptin-10 (KP-10) is the minimum bioactive fragment of kisspeptin, encoded by KISS1. Administration stimulates hypothalamic GnRH release and downstream LH / FSH secretion.',
    mechanism: 'KISS1R (GPR54) agonism on hypothalamic GnRH neurons.',
    researchAreas: ['Reproductive endocrinology', 'Hypothalamic amenorrhea', 'Puberty'],
    background: [
      'Kisspeptin-10 is the shortest fully active fragment of kisspeptin, the neuropeptide encoded by the KISS1 gene that sits at the top of the reproductive hormone cascade. It signals through the KISS1R (GPR54) receptor on hypothalamic GnRH neurons.',
      'By stimulating GnRH release, kisspeptin drives downstream secretion of LH and FSH — making it a research tool for probing and potentially restoring reproductive-axis function. It is investigational and not FDA-approved.',
    ],
    keyResearch: [
      'GnRH stimulation — KISS1R (GPR54) agonism on hypothalamic GnRH neurons increases GnRH pulsatility and downstream LH / FSH and sex-steroid secretion.',
      'Reproductive-axis probe — studied for restoring signaling in hypothalamic amenorrhea and as a physiologic trigger of LH / FSH in fertility research.',
      'Puberty & limbic effects — a key regulator of pubertal onset; KISS1R is also expressed in limbic areas, enabling direct central sexual-motivation effects.',
      'Compared to PT-141 — kisspeptin acts upstream on the hormonal axis (GnRH → LH / FSH), where PT-141 produces acute central arousal via melanocortin receptors.',
      'Investigational — not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Kisspeptin-10?',
        a: 'Kisspeptin-10 is the active fragment of kisspeptin, a neuropeptide that triggers GnRH release at the top of the reproductive hormone axis.',
      },
      {
        q: 'What is the HPG-axis connection?',
        a: 'Kisspeptin is the upstream regulator of the hypothalamic-pituitary-gonadal axis, stimulating GnRH and downstream LH and FSH.',
      },
      {
        q: 'What is it studied for?',
        a: 'Reproductive endocrinology, hypothalamic amenorrhea, puberty, and fertility research.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is investigational. This page is a research and educational reference.',
      },
    ],
    sequence: 'YNWNSFGLRF-NH2',
  },
  {
    slug: 'gonadorelin',
    name: 'Gonadorelin',
    aliases: [
      'GnRH',
      'LHRH',
      'Gonadoliberin',
      'Luteinizing hormone-releasing hormone',
      'Factrel',
      'Lutrepulse',
    ],
    categories: ['reproductive', 'peptide-hormone'],
    shortDescription:
      'Synthetic GnRH — the native decapeptide at the top of the pituitary-gonadal axis; pulsatile dosing switches the axis on, continuous dosing shuts it down.',
    description:
      'Gonadorelin is synthetic gonadotropin-releasing hormone (GnRH), the ten-amino-acid hypothalamic hormone that governs reproduction. Delivered to the pituitary it triggers release of LH and FSH — but only when given in pulses: the receptor’s defining quirk is that continuous exposure desensitizes it and suppresses the very hormones a pulse would release, the paradox that underlies both fertility and hormone-suppression medicine.',
    mechanism:
      'GnRH-receptor agonism on pituitary gonadotrophs. Pulsatile stimulation drives LH / FSH secretion; continuous stimulation desensitizes the receptor and suppresses the gonadotropins.',
    researchAreas: ['Reproductive endocrinology', 'HPG-axis function', 'Fertility', 'Hypogonadism'],
    background: [
      'Gonadorelin is the manufactured form of GnRH, the master hormone of reproduction. Isolated and sequenced in 1971 — work that earned Andrew Schally a share of the 1977 Nobel Prize — it sits one step below kisspeptin in the hypothalamic-pituitary-gonadal (HPG) axis and one step above LH and FSH. Its ten residues are the switch that turns the whole reproductive cascade on.',
      'What makes GnRH biology remarkable is its dependence on rhythm. The pituitary responds to pulses, not to a steady signal: given in a pulsatile pattern gonadorelin stimulates LH and FSH and can reawaken a dormant axis, but given continuously it does the opposite — the receptor downregulates and gonadotropins fall. That single paradox splits its uses in two. Pulsatile gonadorelin was FDA-approved (Lutrepulse, via a programmable pump) for infertility from hypothalamic amenorrhea, and a version (Factrel) served as a diagnostic of pituitary function; both were later discontinued in the US. The same continuous-suppression principle is why long-acting GnRH analogs such as leuprolide are used to shut the axis down.',
      'In practice gonadorelin draws attention as the axis-signaling counterpart to hormones this catalog already covers: it acts upstream of hCG — which mimics LH at the gonad — and downstream of kisspeptin, which triggers GnRH release in the first place. Its native half-life, measured in minutes, is precisely why the pulsatile-versus-continuous distinction matters so much.',
    ],
    keyResearch: [
      'Native GnRH decapeptide — the manufactured form of the hypothalamic hormone that controls LH and FSH; sequenced in 1971 (Schally, Nobel 1977).',
      'Pulsatile vs continuous — the defining paradox: pulses stimulate the gonadotropins, continuous exposure desensitizes the receptor and suppresses them.',
      'Approved uses (historical) — pulsatile Lutrepulse for hypothalamic-amenorrhea infertility and Factrel as a pituitary-function diagnostic; both discontinued in the US.',
      'Axis position — acts downstream of kisspeptin (which releases GnRH) and upstream of hCG (which mimics LH at the gonad).',
      'Short half-life — a native peptide cleared within minutes, which is why delivery pattern, not just dose, determines the effect.',
    ],
    faqs: [
      {
        q: 'What is gonadorelin?',
        a: 'Gonadorelin is synthetic GnRH — the natural ten-amino-acid hypothalamic hormone that tells the pituitary to release LH and FSH, the hormones that drive the gonads.',
      },
      {
        q: 'Why does pulsatile versus continuous dosing matter?',
        a: 'The GnRH receptor responds to rhythm: pulses stimulate LH and FSH, while continuous exposure desensitizes the receptor and suppresses them — the basis for both fertility and hormone-suppression uses.',
      },
      {
        q: 'How does gonadorelin relate to hCG and kisspeptin?',
        a: 'It sits between them on the reproductive axis: kisspeptin triggers GnRH (gonadorelin) release, gonadorelin drives LH and FSH, and hCG acts further down by mimicking LH directly at the gonad.',
      },
      {
        q: 'Is gonadorelin FDA-approved?',
        a: 'It was historically approved in the US (Lutrepulse for infertility; Factrel as a diagnostic) but both were discontinued. This page is a research and educational reference, not medical advice.',
      },
    ],
    sequence: 'pGlu-His-Trp-Ser-Tyr-Gly-Leu-Arg-Pro-Gly-NH2',
    molecularWeight: 1182.31,
    molecularFormula: 'C55H75N17O13',
    cas: '33515-09-2',
    pubchemCid: 638793,
  },
  {
    slug: 'leuprolide',
    unlisted: true, // kept off catalog browse; monograph, search, and API stay
    name: 'Leuprolide',
    aliases: ['Leuprorelin', 'Lupron', 'Eligard', 'Leuprolide acetate'],
    categories: ['reproductive', 'peptide-hormone'],
    fdaApproved: true,
    shortDescription:
      'The long-acting GnRH agonist — a nonapeptide that first flares, then shuts the reproductive axis down; the workhorse of hormone-suppression medicine.',
    description:
      'Leuprolide (Lupron) is a synthetic GnRH agonist and the most widely used member of its class. Two changes to the native decapeptide — a D-leucine at position 6 and a C-terminal ethylamide replacing the terminal glycinamide — make it far more potent and degradation-resistant than gonadorelin. Given continuously as depot injections or implants, it exploits GnRH’s central paradox: sustained receptor stimulation first causes a transient hormone flare, then desensitizes the pituitary and suppresses LH, FSH, and the downstream sex steroids.',
    mechanism:
      'GnRH-receptor agonism. Continuous (non-pulsatile) exposure downregulates the receptor after an initial flare, suppressing LH / FSH and the gonadal steroids they drive.',
    researchAreas: ['Prostate cancer', 'Endometriosis', 'Central precocious puberty', 'Fertility (IVF)', 'Gender-affirming care'],
    background: [
      'Leuprolide is the drug that made GnRH’s paradox therapeutically useful. Native GnRH must be pulsed to stimulate the pituitary; delivered continuously it does the opposite, and leuprolide is engineered to deliver exactly that steady, high-affinity signal. A D-leucine at position 6 blocks the enzymatic cleavage that clears native GnRH in minutes, and the C-terminal ethylamide raises receptor affinity — together extending its action from minutes to weeks or months in depot form.',
      'The result is controlled, reversible chemical castration. After a brief initial flare of LH and testosterone (or estrogen), the pituitary receptor desensitizes and sex-steroid output collapses. That single effect underlies a broad set of uses: advanced prostate cancer, endometriosis and uterine fibroids, central precocious puberty, IVF protocols, and gender-affirming hormone suppression.',
      'Leuprolide is the long-acting counterpart to gonadorelin already in this catalog: the native hormone shows the axis can be switched on or off by rhythm, while leuprolide is the manufactured, degradation-resistant analog built to hold it off. It is delivered almost entirely as sustained-release depots and implants, since its purpose depends on continuous exposure.',
    ],
    keyResearch: [
      'GnRH-agonist workhorse — a D-Leu6, C-terminal-ethylamide nonapeptide analog of GnRH, far more potent and stable than the native hormone.',
      'Flare-then-suppress — continuous exposure causes a transient hormone flare, then desensitizes the pituitary and suppresses LH, FSH, and sex steroids.',
      'Broad approved uses — prostate cancer, endometriosis, uterine fibroids, central precocious puberty, IVF, and gender-affirming care.',
      'Depot delivery — formulated as long-acting injections and implants because the therapeutic effect requires sustained, non-pulsatile signaling.',
      'Contrast with gonadorelin — same receptor, opposite intent: gonadorelin (pulsatile) switches the axis on; leuprolide (continuous) shuts it down.',
    ],
    faqs: [
      {
        q: 'What is leuprolide?',
        a: 'Leuprolide (Lupron, Eligard) is a synthetic, long-acting GnRH agonist used to suppress the reproductive hormone axis — a nonapeptide analog of GnRH with a D-leucine and a C-terminal ethylamide.',
      },
      {
        q: 'Why does it suppress hormones if it is an agonist?',
        a: 'Because the GnRH receptor responds to rhythm. Continuous stimulation, after a brief initial flare, desensitizes the receptor, so LH, FSH, and sex steroids fall — the opposite of the pulsatile signal that stimulates them.',
      },
      {
        q: 'How is it different from gonadorelin?',
        a: 'Gonadorelin is native GnRH, cleared in minutes and used in pulses to stimulate the axis. Leuprolide is a degradation-resistant analog given continuously (as depots) to shut it down.',
      },
      {
        q: 'Is leuprolide FDA-approved?',
        a: 'Yes — it is approved for several conditions including prostate cancer, endometriosis, and central precocious puberty. This page is a research and educational reference, not medical advice.',
      },
    ],
    sequence: 'pGlu-His-Trp-Ser-Tyr-D-Leu-Leu-Arg-Pro-NHEt',
    molecularWeight: 1209.4,
    molecularFormula: 'C59H84N16O12',
    cas: '53714-56-0',
    pubchemCid: 657181,
    uniprotId: 'P01148', // parent hormone GnRH (GNRH1); leuprolide is the D-Leu6 / C-terminal-ethylamide analog
  },
  {
    slug: 'triptorelin',
    name: 'Triptorelin',
    aliases: ['Trelstar', 'Decapeptyl', 'Triptorelin pamoate'],
    categories: ['reproductive', 'peptide-hormone'],
    fdaApproved: true,
    shortDescription:
      'A GnRH-agonist decapeptide — the single D-tryptophan swap that turns native GnRH into a long-acting, axis-suppressing drug.',
    description:
      'Triptorelin (Trelstar, Decapeptyl) is a synthetic GnRH agonist that differs from the native decapeptide by one change: a D-tryptophan at position 6. That single substitution resists the enzymatic cleavage that clears native GnRH within minutes, giving a potent, long-acting agonist. Like others in its class it first flares, then desensitizes the pituitary — suppressing LH, FSH, and the sex steroids downstream — and is delivered as sustained-release depots for prostate cancer, endometriosis, and central precocious puberty.',
    mechanism:
      'GnRH-receptor agonism. After an initial gonadotropin flare, continuous exposure desensitizes the receptor and suppresses LH / FSH and gonadal steroid production.',
    researchAreas: ['Prostate cancer', 'Endometriosis', 'Central precocious puberty', 'Fertility (IVF)'],
    background: [
      'Triptorelin is the minimalist member of the GnRH-agonist class: where leuprolide makes two modifications to native GnRH, triptorelin makes one — replacing the glycine at position 6 with D-tryptophan. Native GnRH is cleaved at the Gly6–Leu7 bond within minutes; the D-amino acid at that position blocks the cleavage, converting a fleeting hormone into a depot drug that acts for weeks to months.',
      'Functionally it behaves like the rest of its class. Continuous exposure produces a brief flare of LH and sex steroids, then downregulates the pituitary GnRH receptor and drives gonadotropins — and testosterone or estrogen — to castrate levels. It is used for advanced prostate cancer, endometriosis, and central precocious puberty, delivered almost entirely as long-acting pamoate depots.',
      'Alongside gonadorelin (native GnRH) and leuprolide (the two-substitution analog), triptorelin rounds out the axis-suppression story this catalog tells: the same receptor, reached by progressively more stabilized analogs, each trading the native hormone’s pulsatile subtlety for durable, continuous suppression.',
    ],
    keyResearch: [
      'Single-substitution GnRH agonist — native GnRH with Gly6 → D-Trp, blocking the enzymatic cleavage that clears the native hormone.',
      'Flare-then-suppress — like the class, an initial gonadotropin flare gives way to receptor desensitization and sustained suppression of LH, FSH, and sex steroids.',
      'Approved uses — advanced prostate cancer, endometriosis, and central precocious puberty; also used in assisted-reproduction protocols.',
      'Depot delivery — formulated as long-acting pamoate injections because continuous exposure is what produces suppression.',
      'Class context — the one-change analog beside leuprolide (two changes) and gonadorelin (native GnRH).',
    ],
    faqs: [
      {
        q: 'What is triptorelin?',
        a: 'Triptorelin (Trelstar, Decapeptyl) is a long-acting GnRH agonist — native GnRH with a single D-tryptophan substitution at position 6 — used to suppress the reproductive hormone axis.',
      },
      {
        q: 'How does it differ from leuprolide?',
        a: 'Both are GnRH agonists that suppress the axis by continuous stimulation. Triptorelin makes a single change to native GnRH (D-Trp6); leuprolide makes two (D-Leu6 plus a C-terminal ethylamide).',
      },
      {
        q: 'What is it used for?',
        a: 'Advanced prostate cancer, endometriosis, and central precocious puberty, plus assisted-reproduction protocols — delivered as long-acting depot injections.',
      },
      {
        q: 'Is triptorelin FDA-approved?',
        a: 'Yes — it is approved in the US (Trelstar) and widely elsewhere (Decapeptyl). This page is a research and educational reference, not medical advice.',
      },
    ],
    sequence: 'pGlu-His-Trp-Ser-Tyr-D-Trp-Leu-Arg-Pro-Gly-NH2',
    molecularWeight: 1311.4,
    molecularFormula: 'C64H82N18O13',
    cas: '57773-63-4',
    pubchemCid: 25074470,
    uniprotId: 'P01148', // parent hormone GnRH (GNRH1); triptorelin is the D-Trp6 analog
  },
  {
    slug: 'hcg',
    name: 'HCG',
    aliases: [
      'Human chorionic gonadotropin',
      'Choriogonadotropin alfa',
      'Ovidrel',
      'Pregnyl',
      'Novarel',
    ],
    categories: ['reproductive'],
    shortDescription:
      'A heterodimeric glycoprotein hormone — two different glycosylated subunits — that mimics the LH surge; the pregnancy hormone, also the subject of a debunked diet.',
    description:
      'Human chorionic gonadotropin is the most structurally complex hormone in this catalog. It is not a single chain but a non-covalent heterodimer of two different subunits — a 92-amino-acid alpha subunit (shared with LH, FSH, and TSH) and a 145-amino-acid beta subunit that is specific to hCG — each heavily decorated with sugar chains. That glycosylation is not decoration: it is essential to the hormone’s long circulating half-life and biological activity, and it makes hCG a true glycoprotein biologic, roughly 36–40 kDa, that cannot be captured as a simple amino-acid formula.',
    mechanism:
      'Acts as an agonist at the LH/CG receptor, reproducing the luteinizing-hormone signal: in women it triggers ovulation and sustains the corpus luteum’s progesterone; in men it stimulates Leydig-cell testosterone production. Its long half-life, conferred by glycosylation, lets a single dose mimic the natural LH surge.',
    researchAreas: ['Ovulation induction', 'Assisted reproduction', 'Male hypogonadism', 'Fertility preservation'],
    background: [
      'hCG’s biology is defined by its architecture. The alpha subunit is common to the whole glycoprotein-hormone family (LH, FSH, TSH); specificity comes entirely from the beta subunit and the way the two fold together. Because the subunits are made and then assembled — and because the sugar chains are added by the producing cell — hCG is a genuine glycoprotein: recombinant versions (choriogonadotropin alfa) are made in mammalian (CHO) cells precisely so that human-like glycosylation can occur, while older products are purified from the urine of pregnant women. This is biology that bacterial synthesis cannot reproduce.',
      'In medicine it is well established: it triggers ovulation in assisted reproduction, supports early-pregnancy progesterone, and is used in male hypogonadism and to preserve testicular function and fertility — including alongside testosterone therapy, where it keeps the testes signaled. It is also, famously, the hormone that pregnancy tests detect.',
      'The drama is the HCG diet. In the 1950s a British physician, Albert Simeons, claimed hCG injections plus a 500-calorie diet caused targeted fat loss. The diet was repeatedly debunked — the weight loss comes from near-starvation, not the hormone — yet it resurfaces continually, and the FDA has explicitly warned that over-the-counter "homeopathic" hCG weight-loss products are illegal and ineffective. A second, quieter misunderstanding surrounds its use in performance and TRT communities. Both make hCG a clean example of a legitimate, well-characterized hormone whose public reputation is dominated by uses it was never validated for.',
    ],
    keyResearch: [
      'Ovulation induction & ART — the approved use, supplying the LH-like trigger for egg release and luteal support.',
      'Male hypogonadism — stimulates endogenous testosterone via the LH/CG receptor; used to maintain testicular function.',
      'Glycoprotein structure — a heterodimer whose shared alpha + specific beta subunits and glycosylation define its activity and half-life.',
      'The HCG diet — repeatedly debunked; the FDA warns OTC homeopathic hCG weight-loss products are illegal and ineffective.',
      'Pregnancy detection — the hormone measured by home and clinical pregnancy tests.',
    ],
    faqs: [
      {
        q: 'What is HCG?',
        a: 'Human chorionic gonadotropin — a glycoprotein hormone made of two different glycosylated subunits that mimics luteinizing hormone. It triggers ovulation, supports early pregnancy, and stimulates testosterone in men. It is also the hormone pregnancy tests detect.',
      },
      {
        q: 'Why is HCG a glycoprotein rather than a simple peptide?',
        a: 'It is a two-subunit protein heavily modified with sugar chains that are essential to its half-life and activity. Recombinant hCG is made in mammalian cells so that human-like glycosylation can occur — something bacterial peptide synthesis cannot do.',
      },
      {
        q: 'Does the HCG diet work?',
        a: 'No. The HCG diet has been repeatedly debunked — any weight loss comes from the extreme calorie restriction, not the hormone — and the FDA has warned that OTC homeopathic hCG weight-loss products are illegal and ineffective.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. hCG is a prescription hormone with specific approved indications.',
      },
    ],
    molecularWeight: 36700,
    cas: '9002-61-3',
    fdaApproved: true,
    storage:
      'Depending on the product, hCG is stored refrigerated (2–8 °C) and, once reconstituted, used within the label’s window; it must not be frozen. Glycoprotein integrity is sensitive to heat and freeze–thaw.',
    handling:
      'A glycosylated heterodimer sensitive to heat, freezing, and agitation, any of which can dissociate the subunits or aggregate the protein and reduce potency.',
    synthesisNotes:
      'hCG is either purified from the urine of pregnant women or, as choriogonadotropin alfa, produced recombinantly in mammalian (CHO) cells so that the essential glycosylation is human-like. Its molecular weight (~36–40 kDa) is approximate and varies with glycosylation, so it is not represented by a single molecular formula. Characterization includes subunit identity, glycan profiling, and bioassay potency — glycoprotein-grade analytics well beyond an HPLC purity number.',
  },
  {
    slug: 'oxytocin',
    name: 'Oxytocin',
    aliases: ['Pitocin', 'Syntocinon', 'the love hormone'],
    categories: ['reproductive', 'cognitive', 'peptide-hormone'],
    shortDescription:
      'A 9-amino-acid cyclic hormone of labor and bonding — historically the first peptide hormone ever chemically synthesized, and the most over-marketed "love hormone."',
    description:
      'Oxytocin is a tiny but pivotal hormone: a 9-amino-acid cyclic peptide, closed by a single disulfide bridge, released from the posterior pituitary. It drives uterine contractions in labor and milk letdown in nursing, and it acts in the brain on social behavior — the source of its "love hormone" fame. It also holds a place in scientific history: in 1953 Vincent du Vigneaud synthesized it, the first polypeptide hormone ever made in the lab, a feat that won the 1955 Nobel Prize in Chemistry and opened the door to synthetic peptide therapeutics.',
    mechanism:
      'Agonist at the oxytocin receptor (a G-protein-coupled receptor). Peripherally it contracts uterine smooth muscle and the mammary myoepithelium; centrally it modulates circuits involved in social bonding, trust, and stress, which is the basis of its behavioral research.',
    researchAreas: ['Labor induction', 'Lactation', 'Social bonding', 'Anxiety and stress', 'Peptide hormones'],
    background: [
      'Oxytocin’s established medicine is obstetric. As Pitocin it is one of the most widely used drugs in childbirth — to induce or augment labor and to control bleeding afterward — and it mediates the milk-ejection reflex during breastfeeding. Structurally it is almost a twin of vasopressin, differing in only two residues, which is why the two hormones’ effects sometimes overlap.',
      'Its fame, though, comes from the brain. Animal and early human work tied oxytocin to pair-bonding, maternal behavior, trust, and social affiliation, and the popular press crowned it the "love hormone" or "cuddle chemical." That framing drove a wave of intranasal-oxytocin research and products promising better social functioning — in autism, social anxiety, even relationship enhancement.',
      'The honest reckoning is more sober. Rigorous, larger trials of intranasal oxytocin — including in autism — have largely failed to reproduce the early promise, and there are real questions about how much intranasal oxytocin even reaches the brain. Oxytocin is a genuine, important hormone whose behavioral marketing ran far ahead of the evidence — a textbook case of a misunderstood molecule, which is exactly why it belongs in an honest reference.',
    ],
    keyResearch: [
      'Labor and delivery — induction/augmentation of labor and control of postpartum bleeding (the core approved use).',
      'Lactation — mediates the milk-ejection (letdown) reflex.',
      'Social neuroscience — studied for bonding, trust, and stress modulation; the basis of the "love hormone" label.',
      'Intranasal hype vs evidence — larger trials (including autism) have largely not confirmed early behavioral claims.',
      'A historic first — the first peptide hormone chemically synthesized (du Vigneaud, 1953; Nobel Prize 1955).',
    ],
    faqs: [
      {
        q: 'What is oxytocin?',
        a: 'A 9-amino-acid cyclic hormone from the posterior pituitary that drives uterine contractions and milk letdown, and acts in the brain on social behavior. As a drug (Pitocin) it is used in labor.',
      },
      {
        q: 'Is oxytocin really the "love hormone"?',
        a: 'It does play a role in bonding and social behavior, but the "love hormone" label is overstated. Rigorous trials of intranasal oxytocin for social conditions, including autism, have largely failed to confirm the early hype.',
      },
      {
        q: 'Why is oxytocin historically important?',
        a: 'It was the first peptide hormone ever chemically synthesized (Vincent du Vigneaud, 1953), which won the 1955 Nobel Prize in Chemistry and helped launch the field of synthetic peptide therapeutics.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'CYIQNCPLG-NH2',
    pubchemCid: 439302,
    molecularWeight: 1007.19,
    molecularFormula: 'C43H66N12O12S2',
    cas: '50-56-6',
    fdaApproved: true,
    storage:
      'Oxytocin injection is stored refrigerated (2–8 °C) per most labels; the cyclic disulfide peptide is sensitive to heat over time. Nasal/compounded forms follow their own storage.',
    handling:
      'A small disulfide-bridged peptide; protect from heat and prolonged storage in solution to preserve potency.',
    synthesisNotes:
      'Oxytocin is a 9-residue cyclic peptide with a single intramolecular disulfide bond, made by solid-phase peptide synthesis — fittingly, since its 1953 chemical synthesis was the historical proof that peptide hormones could be built in the lab at all. Its small size and defined structure make it straightforward to characterize by mass spectrometry and HPLC, unlike the large folded biologics elsewhere in this catalog.',
  },
  {
    slug: 'fsh',
    name: 'FSH (Follitropin)',
    aliases: [
      'Follicle-stimulating hormone',
      'Follitropin alfa',
      'Gonal-f',
      'Follistim',
      'Puregon',
    ],
    categories: ['reproductive'],
    shortDescription:
      'A heterodimeric glycoprotein gonadotropin that drives follicle growth and spermatogenesis — the workhorse of IVF stimulation, and a sister molecule to HCG and LH.',
    description:
      'Follicle-stimulating hormone is one of the three pituitary glycoprotein gonadotropins, and like its siblings LH and HCG it is built from a shared alpha subunit paired with a hormone-specific beta subunit, heavily glycosylated. FSH is the signal that recruits and grows ovarian follicles in women and supports sperm production in men, which makes recombinant FSH (follitropin) the central tool of assisted reproduction — the drug that drives controlled ovarian stimulation in IVF.',
    mechanism:
      'Binds the FSH receptor on ovarian granulosa cells (driving follicle maturation and estrogen production) and on testicular Sertoli cells (supporting spermatogenesis). Its glycosylation governs its circulating half-life and activity.',
    researchAreas: ['Ovarian stimulation', 'IVF / assisted reproduction', 'Anovulation', 'Male infertility'],
    background: [
      'FSH completes the gonadotropin picture alongside HCG and LH in this catalog: the same alpha subunit, a distinct beta subunit, and obligatory glycosylation that makes it a true glycoprotein hormone rather than a simple peptide. Its job is the front half of the reproductive cycle — recruiting and maturing ovarian follicles — where LH and the LH-mimicking HCG handle the ovulatory trigger that follows.',
      'Therapeutically, recombinant FSH (follitropin alfa, Gonal-f; follitropin beta, Follistim) is produced in mammalian cells so its glycosylation is human-like, and it is the backbone of controlled ovarian stimulation in IVF — driving the development of multiple follicles in a cycle — as well as treatment for anovulation and certain male infertility. Older urine-derived gonadotropin products (menotropins) supplied FSH and LH activity together; recombinant versions allow precise, consistent dosing.',
      'FSH is less surrounded by pop-culture drama than oxytocin or HCG, but it carries the same molecular lesson: glycoprotein hormones are assembled, glycosylated biologics whose sugar chains are part of the drug, which is why they are grown in cells and characterized by glycan and bioassay analytics rather than a simple purity figure.',
    ],
    keyResearch: [
      'Controlled ovarian stimulation — the core use; drives multi-follicle development for IVF.',
      'Anovulation — used to induce follicle growth when ovulation fails.',
      'Male infertility — supports spermatogenesis via Sertoli-cell FSH receptors.',
      'Gonadotropin family — shares an alpha subunit with LH, HCG, and TSH; specificity is in the beta subunit.',
      'Recombinant vs urinary — recombinant follitropin allows precise dosing vs older urine-derived menotropins.',
    ],
    faqs: [
      {
        q: 'What does FSH do?',
        a: 'Follicle-stimulating hormone drives the growth of ovarian follicles in women and supports sperm production in men. As recombinant follitropin it is the main drug used to stimulate the ovaries in IVF.',
      },
      {
        q: 'How is FSH related to HCG and LH?',
        a: 'They are all glycoprotein gonadotropins sharing the same alpha subunit; their unique beta subunits give them different jobs. FSH grows follicles, while LH and the LH-mimicking HCG trigger ovulation.',
      },
      {
        q: 'Why is FSH a glycoprotein biologic?',
        a: 'It is a two-subunit, heavily glycosylated protein whose sugar chains are essential to its activity and half-life. It is made in mammalian cells so glycosylation is human-like — not by peptide synthesis.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    molecularWeight: 30000,
    uniprotId: 'P01225',
    fdaApproved: true,
    storage:
      'Recombinant FSH products are refrigerated (2–8 °C) and protected from light and freezing; reconstituted/in-use pens follow the label’s window. Glycoprotein integrity is sensitive to heat and freeze–thaw.',
    handling:
      'A glycosylated heterodimer sensitive to heat, freezing, and agitation, which can dissociate the subunits or aggregate the protein and reduce potency.',
    synthesisNotes:
      'Recombinant follitropin is produced in mammalian (CHO) cells so its essential glycosylation is human-like; its ~30 kDa mass is approximate and varies with glycosylation, so it has no single molecular formula. Characterization is glycoprotein-grade — subunit identity, glycan/isoform profiling, and bioassay potency — well beyond an HPLC purity number.',
  },
  {
    slug: 'thymosin-alpha-1',
    name: 'Thymosin Alpha-1',
    aliases: ['Tα1', 'Thymalfasin', 'Zadaxin'],
    categories: ['immune'],
    shortDescription: 'Thymus-derived 28-amino-acid peptide approved in many countries as an immunomodulator.',
    description:
      'Thymosin α1 is a 28-amino-acid peptide originally isolated from thymic tissue. Approved in numerous countries as adjunctive therapy in chronic hepatitis B / C and as an immune-system modulator.',
    mechanism: 'TLR9-mediated DC activation; Th1 immune polarization.',
    researchAreas: ['Chronic viral hepatitis', 'Sepsis adjunct', 'Oncology adjunct'],
    background: [
      'Thymosin alpha-1 (Tα1, thymalfasin) is a 28-amino-acid peptide originally isolated from the thymus, the organ where T cells mature. It acts as an immune modulator, helping to restore and direct T-cell responses.',
      'Unlike most catalogued peptides, Tα1 is approved in many countries (marketed as Zadaxin) as an adjunct in chronic hepatitis B and C and in other immune contexts, though it is not FDA-approved in the United States. It is among the most clinically studied immunomodulatory peptides.',
    ],
    keyResearch: [
      'T-cell modulation — TLR9-mediated dendritic-cell activation and Th1 polarization.',
      'Chronic viral hepatitis — adjunctive use studied and approved in many countries.',
      'Sepsis — examined as an immune-restoring adjunct.',
      'Oncology — studied as an adjunct to support immune response.',
      'Approved abroad — marketed as Zadaxin; not FDA-approved in the US.',
    ],
    faqs: [
      {
        q: 'What is Thymosin alpha-1?',
        a: 'Thymosin alpha-1 is a thymus-derived immunomodulatory peptide (Zadaxin) used in many countries as an adjunct in chronic hepatitis and other immune conditions.',
      },
      {
        q: 'How does it work?',
        a: 'It supports and directs T-cell responses, in part through TLR9-mediated dendritic-cell activation and a shift toward Th1 immunity.',
      },
      {
        q: 'Is it FDA-approved?',
        a: 'It is approved in numerous countries but not by the US FDA. This page is a research and educational reference.',
      },
      {
        q: 'What is it studied for?',
        a: 'Chronic viral hepatitis, and as an immune-supporting adjunct in sepsis and oncology research.',
      },
    ],
    sequence: 'SDAAVDTSSEITTKDLKEKKEVVEEAEN',
    molecularWeight: 3108.3,
    cas: '62304-98-7',
  },
  {
    slug: 'll-37',
    name: 'LL-37',
    aliases: ['Cathelicidin', 'hCAP-18 fragment'],
    categories: ['immune', 'healing-repair'],
    shortDescription: 'Human cathelicidin antimicrobial peptide active across bacteria, fungi, and viruses.',
    description:
      'LL-37 is the C-terminal 37-residue fragment of human cathelicidin hCAP-18 and the only cathelicidin expressed in humans. Roles span direct antimicrobial activity, chemotaxis, and wound healing.',
    mechanism: 'Membrane disruption of pathogens; immunomodulatory signaling via FPRL1.',
    researchAreas: ['Antimicrobial resistance', 'Chronic wound healing', 'Innate immunity'],
    background: [
      'LL-37 is the only cathelicidin antimicrobial peptide expressed in humans — a 37-residue fragment released from the precursor protein hCAP-18. It is a frontline component of innate immunity, found in neutrophils, epithelial cells, and skin.',
      'Beyond directly disrupting the membranes of bacteria, fungi, and some viruses, LL-37 also acts as a signaling molecule that recruits immune cells and supports wound healing. Interest has grown as antibiotic resistance renews attention on host-defense peptides. It is studied as a research compound.',
    ],
    keyResearch: [
      'Broad antimicrobial activity — membrane disruption across bacteria, fungi, and viruses.',
      'Antimicrobial resistance — host-defense peptides studied as an alternative strategy.',
      'Wound healing — chemotaxis and tissue-repair signaling.',
      'Immunomodulation — signaling via the FPRL1 receptor.',
      'Research compound — not an approved medicine.',
    ],
    faqs: [
      {
        q: 'What is LL-37?',
        a: 'LL-37 is the only human cathelicidin antimicrobial peptide, part of innate immunity, with direct antimicrobial and wound-healing roles.',
      },
      {
        q: 'Why is it of interest for antibiotic resistance?',
        a: 'As a host-defense peptide that disrupts microbial membranes, it represents a mechanism distinct from conventional antibiotics, of growing interest as resistance spreads.',
      },
      {
        q: 'What is it studied for?',
        a: 'Antimicrobial-resistance research, chronic wound healing, and innate immunity.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    molecularWeight: 4493.3,
    cas: '154947-66-7',
    sequence: 'LLGDFFRKSKEKIGKEFKRIVQRIKDFLRNLVPRTES',
  },
  {
    slug: 'kpv',
    name: 'KPV',
    categories: ['immune', 'healing-repair'],
    shortDescription: 'Anti-inflammatory C-terminal tripeptide of α-MSH.',
    description:
      'KPV (Lys-Pro-Val) is the C-terminal tripeptide of α-MSH and retains much of α-MSH\'s anti-inflammatory activity without pigmentary effects. Preclinical work in colitis and skin inflammation models.',
    mechanism: 'NF-κB pathway inhibition; reduction of pro-inflammatory cytokines.',
    researchAreas: ['IBD models', 'Atopic dermatitis', 'Oral inflammation'],
    background: [
      'KPV is the C-terminal tripeptide (lysine-proline-valine) of α-melanocyte-stimulating hormone (α-MSH). It retains much of the parent hormone’s anti-inflammatory activity while shedding its pigmentary effects, making it a focused research tool for inflammation.',
      'Preclinical studies report that KPV reduces pro-inflammatory signaling — in part by interfering with the NF-κB pathway — in models of colitis, skin inflammation, and oral inflammation. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Anti-inflammatory signaling — NF-κB pathway inhibition reducing cytokine output.',
      'Inflammatory bowel disease — studied in colitis models.',
      'Skin inflammation — examined in atopic-dermatitis models.',
      'No pigmentary effect — retains α-MSH anti-inflammation without tanning.',
      'Preclinical — not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is KPV?',
        a: 'KPV is the anti-inflammatory C-terminal tripeptide of α-MSH, studied in preclinical models of colitis and skin inflammation.',
      },
      {
        q: 'How is it related to α-MSH?',
        a: 'KPV is the final three residues of α-MSH and keeps much of its anti-inflammatory activity without the pigmentation effect.',
      },
      {
        q: 'What is it studied for?',
        a: 'Inflammatory bowel disease, atopic dermatitis, and oral inflammation, primarily in preclinical models.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    sequence: 'KPV',
    molecularWeight: 342.4,
    molecularFormula: 'C16H30N4O4',
    pubchemCid: 125672,
  },
  {
    slug: 'hgh-fragment-176-191',
    name: 'HGH Fragment 176-191',
    aliases: ['HGH Frag 176-191', 'hGH 176-191', 'Somatropin fragment 176-191'],
    categories: ['metabolic'],
    shortDescription:
      'The lipolytic C-terminal fragment of human growth hormone — the parent peptide that AOD-9604 was engineered from.',
    description:
      'HGH Fragment 176-191 is a 16-amino-acid piece of human growth hormone — residues 176 to 191, the C-terminal tail that carries GH’s fat-metabolizing activity. Isolated from the rest of the hormone, it is studied for lipolysis without the growth-promoting or blood-sugar effects of full GH, and it is the direct structural parent of the engineered analog AOD-9604.',
    mechanism:
      'Proposed β3-adrenergic-mediated lipolysis; does not bind the GH receptor or raise IGF-1.',
    researchAreas: ['Lipolysis', 'Obesity (preclinical)', 'Fat metabolism'],
    background: [
      'The idea behind HGH Fragment 176-191 is that growth hormone’s many effects are not all located in the same place on the molecule. Structure-activity work mapped GH’s fat-burning (lipolytic) activity to its C-terminal region, and the fragment spanning residues 176–191 was found to reproduce that effect on its own — while leaving behind the parts of GH responsible for growth signaling and the unwanted rise in blood glucose.',
      'That makes the fragment a kind of natural experiment: a way to ask whether GH’s lipolysis can be separated from everything else it does. It is closed by a single disulfide bond between its two cysteines, and it is the peptide from which AOD-9604 was derived — AOD-9604 simply swaps the fragment’s N-terminal residue for a tyrosine to improve stability. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'Lipolytic domain — reproduces the fat-metabolizing activity mapped to GH’s C-terminal region, isolated from the rest of the hormone.',
      'No GH-receptor binding — studied for fat metabolism without the growth or glucose effects of full growth hormone or its IGF-1 rise.',
      'Parent of AOD-9604 — the direct structural precursor; AOD-9604 adds an N-terminal tyrosine to the same fragment for stability.',
      'Disulfide loop — a single Cys–Cys bond closes the peptide, its defining structural feature.',
      'Preclinical — not FDA-approved as a therapeutic.',
    ],
    faqs: [
      {
        q: 'What is HGH Fragment 176-191?',
        a: 'It is a 16-amino-acid piece of human growth hormone (residues 176–191) that carries GH’s fat-metabolizing activity, studied for lipolysis without GH’s growth or blood-sugar effects.',
      },
      {
        q: 'How does it relate to AOD-9604?',
        a: 'HGH Fragment 176-191 is the parent peptide; AOD-9604 is the engineered version, differing by an added N-terminal tyrosine that improves stability.',
      },
      {
        q: 'Does it raise IGF-1 like growth hormone?',
        a: 'No — the fragment is studied specifically because it reproduces GH’s lipolytic effect without binding the GH receptor or driving IGF-1.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound, not FDA-approved. This page is a research and educational reference.',
      },
    ],
    sequence: 'FLRIVQCRSVEGSCGF',
    molecularWeight: 1799.1,
    molecularFormula: 'C78H123N23O22S2',
    cas: '66004-57-7',
  },
  {
    slug: 'aod-9604',
    name: 'AOD-9604',
    categories: ['metabolic'],
    shortDescription: 'C-terminal hGH fragment (177–191) historically investigated for lipolysis.',
    description:
      'AOD-9604 is a 16-amino-acid synthetic peptide derived from the lipolytic C-terminal domain of human growth hormone. Reached Phase IIb obesity trials without meeting weight-loss endpoints; later repositioned to cartilage / joint research.',
    mechanism: 'Putative β3-adrenergic mediated lipolysis without GH receptor binding.',
    researchAreas: ['Obesity (historical)', 'Cartilage repair'],
    background: [
      'AOD-9604 is a 16-amino-acid synthetic peptide corresponding to the lipolytic C-terminal region (residues 177–191) of human growth hormone. It was designed to reproduce GH’s fat-metabolizing effect without the growth-promoting or glucose effects of the full hormone.',
      'It advanced into Phase IIb obesity trials but did not meet its weight-loss endpoints, after which research interest shifted toward cartilage and joint applications. It is not FDA-approved as a therapeutic.',
    ],
    keyResearch: [
      'Lipolysis — the GH fragment studied for fat metabolism without GH-receptor binding.',
      'Obesity trials — reached Phase IIb but did not meet weight-loss endpoints.',
      'Cartilage repair — repositioned toward joint research.',
      'Mechanism — proposed β3-adrenergic-mediated lipolysis.',
      'Not FDA-approved — did not meet clinical endpoints for obesity.',
    ],
    faqs: [
      {
        q: 'What is AOD-9604?',
        a: 'AOD-9604 is a fragment of human growth hormone (residues 177–191) studied for fat metabolism (lipolysis) without GH’s other effects.',
      },
      {
        q: 'Did it work for weight loss?',
        a: 'It reached Phase IIb obesity trials but did not meet its weight-loss endpoints; research later shifted toward cartilage and joint applications.',
      },
      {
        q: 'How does it differ from full GH?',
        a: 'It is designed to reproduce GH’s lipolytic effect without binding the GH receptor or driving growth and glucose effects.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is not FDA-approved as a therapeutic. This page is a research and educational reference.',
      },
    ],
    // hGH 176–191 with Phe176 replaced by Tyr. One disulfide, Cys–Cys.
    sequence: 'YLRIVQCRSVEGSCGF (disulfide)',
  },
  {
    slug: 'adipotide',
    name: 'Adipotide',
    aliases: ['FTPP', 'Prohibitin-targeting peptide-1', 'CKGGRAKDC-GG-D(KLAKLAK)2'],
    categories: ['metabolic'],
    shortDescription:
      'A fat-targeting proapoptotic peptide that destroys the blood supply of white fat — striking in animals, but discontinued in humans for kidney toxicity.',
    description:
      'Adipotide (FTPP, "fat-targeted proapoptotic peptide") is a chimeric peptide designed to attack obesity from an unusual angle: instead of curbing appetite, it kills the blood vessels that feed white fat. One end is a homing sequence (CKGGRAKDC) that binds prohibitin on the vasculature of fat tissue; the other is a proapoptotic peptide that triggers cell death once delivered. In obese primates it produced rapid, striking fat loss — but its clinical development was halted over kidney toxicity.',
    mechanism:
      'A two-domain peptide: a cyclic CKGGRAKDC motif homes to prohibitin on white-adipose-tissue blood vessels, delivering a D(KLAKLAK)2 proapoptotic sequence that disrupts mitochondrial membranes and triggers apoptosis of the vascular endothelium feeding the fat.',
    researchAreas: ['Obesity (preclinical)', 'Targeted apoptosis', 'Adipose vasculature'],
    background: [
      'Adipotide is one of the boldest ideas in metabolic research: treat obesity like a tumor by cutting off its blood supply. Developed at MD Anderson Cancer Center by Renata Pasqualini and Wadih Arap, it is a chimera of two peptides. The targeting half, the cyclic nonapeptide CKGGRAKDC, recognizes prohibitin displayed on the endothelial cells of the vasculature that specifically supplies white adipose tissue. The payload half, a D-amino-acid proapoptotic sequence written D(KLAKLAK)2, is harmless outside cells but disrupts mitochondrial membranes once the targeting domain gets it inside — killing the fat’s blood vessels and, with them, the fat.',
      'In obese rhesus monkeys the results were dramatic: rapid loss of body weight and fat over a few weeks of treatment. But translating it to people ran into a hard limit. The same peptide accumulates in the kidney, and clinical development was discontinued (around 2019) because of nephrotoxicity — the gap between the fat-reducing dose and the kidney-damaging dose proved too narrow. Adipotide is not FDA-approved and is not in active clinical development; it remains an instructive, cautionary research compound.',
    ],
    keyResearch: [
      'Antiangiogenic mechanism — homes via prohibitin to the blood vessels feeding white fat and triggers their apoptosis, rather than acting on appetite.',
      'Two-domain design — a cyclic CKGGRAKDC targeting motif fused to a D(KLAKLAK)2 proapoptotic peptide.',
      'Primate results — produced rapid, marked weight and fat loss in obese rhesus monkeys.',
      'Discontinued for nephrotoxicity — clinical development halted (~2019); the therapeutic window against kidney toxicity was too narrow.',
      'Preclinical / not approved — a cautionary research compound, not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is Adipotide?',
        a: 'Adipotide (FTPP) is a fat-targeting proapoptotic peptide that kills the blood vessels supplying white fat, developed at MD Anderson and studied for obesity in animals.',
      },
      {
        q: 'How does it work?',
        a: 'A targeting sequence (CKGGRAKDC) homes to prohibitin on the vasculature of fat tissue and delivers a proapoptotic peptide that triggers those blood vessels to die — starving the fat rather than suppressing appetite.',
      },
      {
        q: 'Why was its development stopped?',
        a: 'Clinical development was discontinued (around 2019) because of kidney toxicity — the peptide accumulates in the kidney and the safe dose window proved too narrow. It is not approved.',
      },
      {
        q: 'Is Adipotide approved?',
        a: 'No — it is a preclinical research compound, discontinued in clinical development and not FDA-approved. This page is a research and educational reference.',
      },
    ],
    sequence: 'CKGGRAKDC-GG-D(KLAKLAK)2',
    molecularWeight: 2557.2,
    molecularFormula: 'C111H206N36O28S2',
    cas: '859216-15-2',
    pubchemCid: 163360068,
  },
  {
    slug: '5-amino-1mq',
    name: '5-Amino-1MQ',
    categories: ['metabolic', 'longevity'],
    shortDescription: 'Small-molecule NNMT inhibitor (often catalogued alongside peptides).',
    description:
      '5-Amino-1MQ is a selective inhibitor of nicotinamide N-methyltransferase (NNMT). Preclinical work links NNMT inhibition to improvements in adipose tissue metabolism and skeletal muscle aging.',
    mechanism: 'NNMT inhibition → preserved cellular NAD+ / SAM pools.',
    researchAreas: ['Obesity', 'Sarcopenia', 'NAD+ biology'],
    background: [
      '5-Amino-1MQ is a small molecule — not a peptide — that is frequently catalogued alongside research peptides because of its metabolic focus. It selectively inhibits the enzyme nicotinamide N-methyltransferase (NNMT).',
      'NNMT consumes methyl groups and influences cellular NAD+ and SAM pools; inhibiting it is studied in preclinical work for improved adipose-tissue metabolism and muscle aging. It is a research compound and is not FDA-approved.',
    ],
    keyResearch: [
      'NNMT inhibition — selectively blocks nicotinamide N-methyltransferase.',
      'Adipose metabolism — studied for effects on fat-tissue energy handling.',
      'Sarcopenia — examined for skeletal-muscle aging.',
      'NAD+ / SAM pools — NNMT inhibition linked to preserved methyl-donor and NAD+ metabolism.',
      'Small molecule — not a peptide; not FDA-approved.',
    ],
    faqs: [
      {
        q: 'What is 5-Amino-1MQ?',
        a: '5-Amino-1MQ is a small-molecule inhibitor of the enzyme NNMT, studied in metabolic and aging research; it is catalogued here alongside peptides for its metabolic relevance.',
      },
      {
        q: 'Is it a peptide?',
        a: 'No — it is a small molecule, not a peptide, but it is grouped with metabolic research compounds.',
      },
      {
        q: 'What is it studied for?',
        a: 'Obesity, sarcopenia (muscle aging), and NAD+ biology, primarily in preclinical models.',
      },
      {
        q: 'Is it approved?',
        a: 'No — it is a research compound. This page is a research and educational reference.',
      },
    ],
    cas: '685079-15-6',
  },
  {
    slug: 'nad-plus',
    name: 'NAD+',
    aliases: ['Nicotinamide Adenine Dinucleotide', 'NAD+ (buffered)', 'Buffered NAD+'],
    categories: ['mitochondrial', 'longevity'],
    shortDescription: 'Essential redox cofactor central to mitochondrial bioenergetics and sirtuin activity.',
    description:
      'NAD+ is a ubiquitous coenzyme required for electron transport, sirtuin activity, and PARP-mediated DNA repair. Often supplied as a research reagent and increasingly as an investigational therapeutic.',
    mechanism: 'Cofactor for hundreds of redox and signaling enzymes including sirtuins and PARPs.',
    researchAreas: ['Aging biology', 'Mitochondrial dysfunction', 'Neurodegeneration'],
    background: [
      'NAD+ (nicotinamide adenine dinucleotide) is not a peptide but a universal coenzyme, included here for its central place in metabolic and longevity research. Every cell uses it to carry electrons through energy metabolism and to power signaling enzymes.',
      'Two enzyme families make NAD+ a focus of aging research: sirtuins, which depend on it to regulate gene expression and stress resistance, and PARPs, which use it for DNA repair. Cellular NAD+ declines with age, and restoring it — directly or via precursors — is widely studied.',
    ],
    keyResearch: [
      'Energy metabolism — essential electron carrier in the mitochondrial electron-transport chain.',
      'Sirtuin activity — required cofactor for sirtuin-mediated longevity signaling.',
      'DNA repair — consumed by PARP enzymes during repair.',
      'Age-related decline — NAD+ falls with age, a central theme in longevity research.',
      'Cofactor / reagent — supplied as a research reagent and investigational therapeutic.',
    ],
    faqs: [
      {
        q: 'What is NAD+?',
        a: 'NAD+ (nicotinamide adenine dinucleotide) is an essential coenzyme central to energy metabolism, sirtuin activity, and DNA repair — a major focus of aging research.',
      },
      {
        q: 'Is NAD+ a peptide?',
        a: 'No — it is a coenzyme (a dinucleotide), included in the catalog for its central role in mitochondrial and longevity research.',
      },
      {
        q: 'Why does NAD+ matter for aging?',
        a: 'Cellular NAD+ declines with age, and the sirtuin and PARP enzymes that depend on it govern stress resistance and DNA repair, so restoring NAD+ is widely studied.',
      },
      {
        q: 'Is it approved?',
        a: 'NAD+ is used as a research reagent and studied as an investigational therapeutic. This page is a research and educational reference.',
      },
    ],
    molecularWeight: 663.4,
    cas: '53-84-9',
    pubchemCid: 5892,
  },
  {
    slug: 'glutathione',
    name: 'Glutathione',
    aliases: ['GSH', 'γ-Glu-Cys-Gly', 'reduced glutathione'],
    categories: ['mitochondrial', 'longevity'],
    shortDescription:
      'The body’s master antioxidant — a tripeptide (γ-Glu-Cys-Gly) sold as an injectable for antioxidant, detox, and skin-related use.',
    description:
      'Glutathione is the cell’s principal antioxidant: a tripeptide of glutamate, cysteine, and glycine that neutralizes reactive oxygen species and supports detoxification. It is one of the few genuine peptides in the antioxidant/cofactor group of this catalog, though it is usually thought of as a metabolite rather than a "peptide drug." On the grey market it is sold as an injectable and IV additive for antioxidant support, detoxification, and — especially — skin brightening, a popular use for which the evidence is weak.',
    mechanism:
      'A redox buffer — its cysteine thiol donates electrons to neutralize reactive oxygen species and is a substrate for glutathione peroxidases and S-transferases in detoxification; cycles between reduced (GSH) and oxidized (GSSG) forms.',
    researchAreas: ['Oxidative stress', 'Detoxification', 'Skin (depigmentation)', 'Mitochondrial protection'],
    background: [
      'Glutathione (GSH) is ubiquitous and essential — present in nearly every cell as the main line of defense against oxidative damage. Structurally it is a small tripeptide with one unusual feature: its glutamate is joined through its side-chain (γ) carboxyl rather than the normal backbone linkage, which protects it from ordinary peptidases. Its business end is the cysteine thiol, which donates electrons to quench reactive oxygen species and then recycles between reduced (GSH) and oxidized (GSSG) states.',
      'Because oxidative stress and declining glutathione are themes in aging and disease, it is widely sold — as oral, liposomal, and especially injectable / IV forms — for antioxidant support and detoxification. Its most popular grey-market use is cosmetic skin lightening, where it is marketed heavily despite thin and inconsistent clinical evidence and unclear safety for that purpose. It is included here as the rare true peptide among the antioxidant / cofactor compounds; it is a supplement and research reagent, not an FDA-approved drug for these uses.',
    ],
    keyResearch: [
      'Master antioxidant — the cell’s principal redox buffer, neutralizing reactive oxygen species via its cysteine thiol.',
      'Detoxification — a substrate for glutathione S-transferases and peroxidases that conjugate and clear toxins and peroxides.',
      'Skin depigmentation — its most popular grey-market use (injectable / IV), marketed for skin lightening on weak clinical evidence.',
      'γ-glutamyl structure — an unusual side-chain peptide bond that resists ordinary peptidases; cycles between GSH and GSSG.',
      'Not an approved drug for these uses — sold as a supplement / reagent; antioxidant and cosmetic claims are largely unproven.',
    ],
    faqs: [
      {
        q: 'What is glutathione?',
        a: 'Glutathione (GSH) is the body’s master antioxidant — a tripeptide of glutamate, cysteine, and glycine that neutralizes reactive oxygen species and supports detoxification.',
      },
      {
        q: 'Is glutathione a peptide?',
        a: 'Yes — it is a tripeptide (γ-Glu-Cys-Gly), one of the few true peptides among the antioxidant and cofactor compounds catalogued here, though it is usually thought of as a metabolite.',
      },
      {
        q: 'Does injectable glutathione lighten skin?',
        a: 'It is marketed heavily for skin lightening, but the clinical evidence is weak and inconsistent and its safety for that use is unclear. This page is a research and educational reference, not medical advice.',
      },
      {
        q: 'Is it FDA-approved?',
        a: 'No — it is sold as a supplement and research reagent, not an FDA-approved drug for antioxidant, detox, or cosmetic uses.',
      },
    ],
    sequence: 'γ-Glu-Cys-Gly',
    molecularWeight: 307.32,
    molecularFormula: 'C10H17N3O6S',
    cas: '70-18-8',
    pubchemCid: 124886,
  },
  {
    slug: 'vasopressin',
    name: 'Vasopressin',
    aliases: ['Arginine vasopressin', 'AVP', 'Antidiuretic hormone', 'ADH', 'Vasostrict', 'Desmopressin (analog)'],
    categories: ['peptide-hormone'],
    shortDescription:
      'The body’s water-conservation hormone — a 9-amino-acid posterior-pituitary peptide, near-twin of oxytocin, used as a vasopressor and (as desmopressin) for diabetes insipidus.',
    description:
      'Vasopressin is a cyclic nonapeptide released from the posterior pituitary that controls how much water the kidney retains and constricts blood vessels. It differs from oxytocin by only two residues, yet does an entirely different job — a textbook example of how a tiny sequence change repurposes a hormone. In the clinic the native hormone (Vasostrict) is a vasopressor for refractory shock, while its engineered analog desmopressin (dDAVP) treats central diabetes insipidus, bedwetting, and some bleeding disorders.',
    mechanism:
      'Agonist at the V2 receptor in the renal collecting duct (inserting aquaporin-2 water channels to concentrate urine) and the V1a receptor on vascular smooth muscle (vasoconstriction). Desmopressin is V2-selective, giving the antidiuretic effect without the pressor action.',
    researchAreas: ['Diabetes insipidus', 'Vasodilatory shock', 'Osmoregulation', 'Peptide hormones'],
    background: [
      'Vasopressin and oxytocin are the two posterior-pituitary nonapeptides, structurally almost identical — they differ at only two of nine positions and share the same disulfide-closed ring — but functionally distinct. That near-identity is a classic illustration of how peptide hormones diversify: gene duplication of an ancestral nonapeptide, then a few substitutions that switch receptor preference and physiological role.',
      'Its central job is water balance. When the body is dehydrated, vasopressin tells the kidney to reabsorb water, concentrating the urine; failure of this signal — from the pituitary (central) or the kidney (nephrogenic) — causes diabetes insipidus, with copious dilute urine and thirst. The V2-selective analog desmopressin restores that signal in central diabetes insipidus and is also used for nocturnal enuresis and to raise clotting factors in mild hemophilia and von Willebrand disease.',
      'The native hormone’s second face is vascular. Through V1a receptors it constricts blood vessels, which is why a vasopressin infusion (Vasostrict) is used to raise blood pressure in septic and other vasodilatory shock when catecholamines alone are not enough. One molecule, two receptor systems, two very different clinical uses — selected apart by which analog you reach for.',
    ],
    keyResearch: [
      'Diabetes insipidus — desmopressin (V2-selective) replaces the antidiuretic signal in central DI; the disorder is the classic demonstration of the hormone’s role.',
      'Vasodilatory shock — native vasopressin is a second-line vasopressor (V1a-mediated) for septic and post-cardiotomy shock refractory to catecholamines.',
      'Hemostasis — desmopressin releases von Willebrand factor and factor VIII, used in mild hemophilia A and von Willebrand disease.',
      'Structure–function — two-residue difference from oxytocin reroutes receptor selectivity, a canonical peptide-hormone case study.',
      'Osmoregulation — the V2/aquaporin-2 axis is the molecular basis of renal water reabsorption.',
    ],
    faqs: [
      {
        q: 'What does vasopressin do?',
        a: 'It conserves body water by making the kidney reabsorb it (its "antidiuretic" action) and it constricts blood vessels. As a drug, native vasopressin is used as a vasopressor in shock, and its analog desmopressin treats central diabetes insipidus.',
      },
      {
        q: 'How is it related to oxytocin?',
        a: 'They are near-twins — both 9-amino-acid posterior-pituitary hormones that differ at only two positions — yet vasopressin governs water balance and blood pressure while oxytocin governs labor and bonding.',
      },
      {
        q: 'What is desmopressin?',
        a: 'Desmopressin (dDAVP) is a synthetic vasopressin analog engineered to act selectively at the V2 receptor, giving the water-retaining effect without raising blood pressure. It is used for central diabetes insipidus, bedwetting, and some bleeding disorders.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance. Vasopressin and its analogs are prescription medicines.',
      },
    ],
    sequence: 'CYFQNCPRG (1–6 disulfide, C-terminal amide)',
    molecularFormula: 'C46H65N15O12S2',
    pubchemCid: 644077,
    molecularWeight: 1084.2,
    cas: '113-79-1',
    fdaApproved: true,
    synthesisNotes:
      'A nonapeptide built by solid-phase synthesis and then oxidatively folded to close its single 1–6 disulfide, with a C-terminal amide. The synthetically interesting object is the analog: desmopressin (dDAVP) re-engineers the hormone with a deaminated position 1 and a D-arginine at position 8 — a stereochemical substitution that resists aminopeptidase cleavage, strips out the V1a pressor activity, and extends the half-life. It is a compact lesson in how D-amino acids and end-group edits convert a labile hormone into a dosable drug. Identity and disulfide connectivity are the key release tests.',
  },
  {
    slug: 'somatostatin',
    name: 'Somatostatin',
    aliases: ['SST', 'Somatotropin release-inhibiting factor', 'SRIF', 'GHIH', 'Octreotide (analog)', 'Sandostatin'],
    categories: ['peptide-hormone', 'growth-hormone'],
    shortDescription:
      'The universal "off switch" — a cyclic hormone that inhibits growth hormone, insulin, glucagon, and gut secretions; its analog octreotide is the workhorse drug.',
    description:
      'Somatostatin is an inhibitory hormone with unusually broad reach: it suppresses the release of growth hormone, insulin, glucagon, gastrin, and a range of other pancreatic and gastrointestinal secretions. The endogenous 14-residue cyclic peptide has a half-life of only a couple of minutes, so the therapeutics that exploit its biology are stabilized analogs — octreotide (Sandostatin) and lanreotide — used for acromegaly and hormone-secreting neuroendocrine tumors.',
    mechanism:
      'Agonist at five somatostatin receptor subtypes (SSTR1–5), Gi-coupled, lowering cAMP and inhibiting hormone secretion across the pituitary, pancreatic islets, and GI tract. Octreotide is biased toward SSTR2/SSTR5, which carry the clinically useful growth-hormone- and tumor-suppressing effects.',
    researchAreas: ['Acromegaly', 'Neuroendocrine tumors', 'Growth hormone regulation', 'Peptide hormones'],
    background: [
      'Somatostatin is the body’s general inhibitory signal in the endocrine system. Discovered as the hypothalamic factor that blocks growth-hormone release (hence "growth-hormone-inhibiting hormone"), it turned out to be far more widely distributed — in pancreatic delta cells, throughout the gut, and in the nervous system — where it brakes the secretion of insulin, glucagon, gastrin, secretin, and more. It is the counterweight to the body’s many "go" signals.',
      'Its therapeutic problem is its virtue: it shuts off so much, so briefly. Native somatostatin is cleared within minutes, which makes the raw hormone impractical as a drug. The solution was engineering — octreotide is a synthetic eight-residue analog that keeps the essential receptor-binding core, resists degradation, and lasts long enough to dose. Long-acting depot formulations of octreotide and lanreotide now stretch that to monthly injections.',
      'Clinically these analogs are the standard medical therapy for acromegaly (growth-hormone excess) and for controlling the hormone-driven symptoms of neuroendocrine tumors such as carcinoid syndrome. The same broad inhibition also makes them useful in certain GI bleeding and secretory states. Somatostatin is the clearest example in this catalog of a hormone too short-lived to use directly, productively reborn as a stabilized analog.',
    ],
    keyResearch: [
      'Acromegaly — somatostatin analogs (octreotide, lanreotide) are first-line medical therapy to suppress excess growth hormone and IGF-1.',
      'Neuroendocrine tumors — control hormone-mediated symptoms (e.g. carcinoid syndrome) and can slow tumor progression; radiolabeled analogs also enable SSTR-targeted imaging and therapy.',
      'Broad endocrine inhibition — suppresses GH, insulin, glucagon, gastrin and other GI/pancreatic secretions via SSTR1–5.',
      'Analog engineering — octreotide distills the 14-residue hormone to a protease-resistant 8-residue peptide, the design that made the biology druggable.',
      'Short native half-life — endogenous somatostatin lasts only minutes, the reason the raw hormone is not used as a chronic therapy.',
    ],
    faqs: [
      {
        q: 'What is somatostatin?',
        a: 'A cyclic peptide hormone that broadly inhibits secretion — of growth hormone, insulin, glucagon, and many gut hormones. It acts as a general "off switch" across the endocrine and digestive systems.',
      },
      {
        q: 'Why is octreotide used instead of somatostatin itself?',
        a: 'Native somatostatin is cleared within minutes, too briefly to be a practical drug. Octreotide is a stabilized synthetic analog that keeps the key receptor-binding region but resists breakdown, so it can be dosed and even formulated as a long-acting depot.',
      },
      {
        q: 'What is it used to treat?',
        a: 'Its analogs are standard therapy for acromegaly and for controlling hormone-related symptoms of neuroendocrine tumors such as carcinoid syndrome. This page is a research and educational reference, not treatment guidance.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'AGCKNFFWKTFTSC (3–14 disulfide)',
    molecularFormula: 'C76H104N18O19S2',
    pubchemCid: 16129706,
    molecularWeight: 1637.9,
    cas: '38916-34-6',
    synthesisNotes:
      'A cyclic 14-mer requiring regioselective formation of the 3–14 disulfide after chain assembly. The native peptide is rarely the product worth making — its minutes-long half-life makes it impractical — so the synthetic target is octreotide: the 14-mer distilled to a protease-resistant 8-residue cyclic analog incorporating D-Phe and D-Trp and a reduced C-terminal threoninol. Those D-residue couplings and the controlled disulfide cyclization are the hard steps, and they are exactly what stretch the half-life from minutes to hours. A defining case of pharmacophore minimization in peptide drug design.',
  },
  {
    slug: 'calcitonin',
    name: 'Calcitonin (salmon)',
    aliases: ['Salmon calcitonin', 'Miacalcin', 'Fortical', 'sCT'],
    categories: ['peptide-hormone'],
    shortDescription:
      'A calcium-lowering hormone of the thyroid C-cells — the salmon form, far more potent than human, is used for hypercalcemia, Paget’s disease, and bone pain.',
    description:
      'Calcitonin is a 32-amino-acid hormone secreted by the thyroid’s parafollicular C-cells that lowers blood calcium — the functional opposite of parathyroid hormone. The therapeutic version is salmon calcitonin, which binds the human receptor far more potently and durably than the human peptide, a quirk of comparative endocrinology that made the fish hormone the drug of choice for hypercalcemia, Paget’s disease of bone, and osteoporosis-related bone pain.',
    mechanism:
      'Agonist at the calcitonin receptor (a GPCR) on osteoclasts, inhibiting bone resorption and thereby lowering serum calcium; it also increases renal calcium excretion. The net effect opposes parathyroid hormone in calcium homeostasis.',
    researchAreas: ['Hypercalcemia', 'Paget’s disease', 'Osteoporosis', 'Calcium regulation', 'Peptide hormones'],
    background: [
      'Calcitonin sits on the opposite side of calcium balance from parathyroid hormone (teriparatide, elsewhere in this catalog). PTH raises blood calcium; calcitonin lowers it by switching off the osteoclasts that dissolve bone. In normal human physiology calcitonin’s day-to-day role is relatively minor, but pharmacologically it became a useful brake on bone breakdown.',
      'The clinically interesting fact is species. Salmon calcitonin binds the human calcitonin receptor with much higher affinity and a longer-lasting effect than human calcitonin, so the marketed drug is the fish sequence, not the human one — a rare case where another species’ hormone is the better human therapeutic. It is available as injection and as a nasal spray (Miacalcin, Fortical).',
      'Its therapeutic niche has narrowed as more potent agents (bisphosphonates, denosumab, and the anabolic PTH analogs) took over osteoporosis, and long-term nasal-spray data raised a possible malignancy signal that tightened its labeling. Today calcitonin is mainly used short-term for hypercalcemia, for Paget’s disease, and notably for the acute bone pain of vertebral fracture, where it has a distinctive analgesic effect. It is a good example of an older hormone therapy repositioned around its remaining strengths.',
    ],
    keyResearch: [
      'Hypercalcemia — rapidly lowers elevated serum calcium by inhibiting osteoclastic bone resorption; used as short-term acute therapy.',
      'Paget’s disease of bone — reduces the accelerated bone turnover characteristic of the disease.',
      'Osteoporotic bone pain — has a recognized analgesic effect on acute pain from vertebral compression fractures.',
      'Cross-species potency — salmon calcitonin out-binds the human hormone at the human receptor, which is why the fish sequence is the drug.',
      'PTH counterpoint — physiologically opposes parathyroid hormone in calcium homeostasis.',
    ],
    faqs: [
      {
        q: 'What does calcitonin do?',
        a: 'It lowers blood calcium by inhibiting the osteoclasts that break down bone — the functional opposite of parathyroid hormone. As a drug it is used for hypercalcemia, Paget’s disease, and certain bone pain.',
      },
      {
        q: 'Why is salmon calcitonin used instead of the human hormone?',
        a: 'Salmon calcitonin binds the human calcitonin receptor more potently and for longer than human calcitonin, making the fish version the more effective therapeutic.',
      },
      {
        q: 'Is calcitonin still widely used?',
        a: 'Less than it once was. More potent bone agents have taken over much of osteoporosis care, and long-term nasal-spray safety data tightened its labeling, so it is now mostly used short-term for hypercalcemia, Paget’s disease, and acute fracture pain.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'CSNLSTCVLGKLSQELHKLQTYPRTNTGSGTP (1–7 disulfide, C-terminal amide; salmon)',
    molecularWeight: 3431.9,
    molecularFormula: 'C145H240N44O48S2',
    cas: '47931-85-1',
    pubchemCid: 16220016,
    fdaApproved: true,
    synthesisNotes:
      'A 32-residue chain with an N-terminal 1–7 disulfide ring and a C-terminal amide — long by solid-phase standards and prone to on-resin aggregation, so it demands careful coupling, pseudoproline/backbone-protection strategy, and a controlled oxidation step to set the disulfide cleanly. Notably the manufacturing target is the salmon sequence, not the human one, because it binds the human receptor far more potently: a case where pharmacology, not species, dictates what you synthesize. Purity is dominated by deletion sequences and disulfide isomers.',
  },
  {
    slug: 'amylin',
    name: 'Amylin',
    aliases: ['IAPP', 'Islet amyloid polypeptide', 'Pramlintide (analog)', 'Symlin'],
    categories: ['peptide-hormone', 'metabolic'],
    shortDescription:
      'The pancreas’s second satiety hormone — co-secreted with insulin from the beta cell; its stabilized analog pramlintide treats diabetes, and the class now drives a new wave of obesity drugs.',
    description:
      'Amylin is a 37-amino-acid hormone released alongside insulin from the pancreatic beta cells, where it slows gastric emptying, suppresses glucagon, and promotes satiety — complementing insulin’s glucose-lowering action. Native human amylin is sticky and aggregation-prone (it forms the islet amyloid seen in type 2 diabetes), so the therapeutic is the soluble analog pramlintide (Symlin); the longer-acting analog cagrilintide, profiled separately in this catalog, has pushed the class to the front of obesity drug development.',
    mechanism:
      'Agonist at the amylin receptor (a calcitonin-receptor core complexed with receptor-activity-modifying proteins, RAMPs). It slows gastric emptying, suppresses postprandial glucagon, and acts centrally to reduce food intake.',
    researchAreas: ['Type 1 diabetes', 'Type 2 diabetes', 'Obesity', 'Satiety signaling', 'Peptide hormones'],
    background: [
      'Insulin is famous; the hormone the beta cell co-secretes with it is not. Amylin (islet amyloid polypeptide) is released in the same secretory granules and handles the parts of glucose control insulin does not: it puts a brake on gastric emptying so nutrients arrive more slowly, it suppresses the inappropriate glucagon that drives post-meal sugar spikes, and it signals fullness to the brain. In effect amylin and insulin are a co-secreted pair, much as glucagon is insulin’s counter-hormone.',
      'The molecule has a notorious second identity. Human amylin is amyloidogenic — it misfolds and aggregates into the islet amyloid deposits found in type 2 diabetes, which is both a manufacturing headache and a disease-relevant feature. That stickiness is why the native hormone cannot simply be bottled: pramlintide swaps three residues (prolines that block aggregation) to create a stable, soluble analog usable as an injectable adjunct to insulin in type 1 and type 2 diabetes.',
      'The forward-looking story is obesity. Because amylin signaling curbs appetite through a pathway distinct from the incretins, long-acting amylin analogs are being combined with GLP-1 drugs. The first such combination, cagrilintide plus semaglutide, was FDA-approved as Glemway in December 2026. Amylin is a hormone that spent decades as insulin’s overlooked partner and is now a primary target in its own right.',
    ],
    keyResearch: [
      'Diabetes adjunct — pramlintide, the stabilized analog, is used with mealtime insulin in type 1 and type 2 diabetes to blunt post-meal glucose and aid weight control.',
      'Obesity — cagrilintide, a long-acting analog, is FDA-approved in combination with semaglutide (Glemway, December 2026). Other long-acting analogs are in trials.',
      'Satiety and gastric emptying — slows stomach emptying and suppresses glucagon, complementing insulin rather than duplicating it.',
      'Islet amyloid — native human amylin aggregates into the amyloid deposits characteristic of type 2 diabetes, the reason a substituted analog is required.',
      'Receptor biology — signals through calcitonin-receptor/RAMP complexes, linking it mechanistically to the calcitonin family.',
    ],
    faqs: [
      {
        q: 'What is amylin?',
        a: 'A hormone co-secreted with insulin from the pancreatic beta cells that slows gastric emptying, suppresses glucagon, and promotes satiety — handling parts of glucose control that insulin does not.',
      },
      {
        q: 'What is pramlintide?',
        a: 'Pramlintide (Symlin) is a synthetic amylin analog with three amino-acid substitutions that prevent the aggregation seen with native human amylin, making it stable enough to use as an injectable add-on to insulin.',
      },
      {
        q: 'Why is amylin important for weight loss?',
        a: 'Amylin curbs appetite through a pathway separate from the GLP-1 incretins, so long-acting amylin analogs such as cagrilintide — especially combined with GLP-1 drugs — produce large weight-loss effects in trials.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'KCNTATCATQRLANFLVHSSNNFGAILSSTNVGSNTY (2–7 disulfide, C-terminal amide; human)',
    molecularFormula: 'C165H261N51O55S2',
    pubchemCid: 16132430,
    molecularWeight: 3903.3,
    cas: '122384-88-7',
    synthesisNotes:
      'A 37-residue, 2–7-disulfide, C-terminal-amide peptide and one of the hardest sequences in this class to make: native human amylin is intrinsically amyloidogenic, so it aggregates on the resin and in solution. The therapeutic pramlintide is the design answer — three proline substitutions (Ala25, Ser28, Ser29 → Pro) that break the β-sheet stacking, simultaneously making the peptide synthesizable, soluble, and shelf-stable. It is the catalog’s clearest example of engineering *against* aggregation to obtain a manufacturable peptide; the longer-acting analog cagrilintide (profiled separately) extends the same logic.',
  },
  {
    slug: 'pramlintide',
    name: 'Pramlintide',
    aliases: ['Symlin', 'AC-137', 'Tripro-amylin', 'Amylin analog'],
    categories: ['metabolic', 'peptide-hormone'],
    fdaApproved: false, // approved 2005; Drugs@FDA: discontinued, NDC marketing end 2027-01-31
    shortDescription:
      'The stabilized amylin analog — three prolines that stop native amylin from aggregating, turning the beta cell’s second satiety hormone into an injectable diabetes drug.',
    description:
      'Pramlintide (Symlin) is a synthetic analog of amylin, the hormone co-secreted with insulin from the pancreatic beta cell. Native human amylin is too aggregation-prone to formulate, so pramlintide substitutes proline at positions 25, 28 and 29 — swaps that block the β-sheet stacking without losing receptor activity. The result is the first approved amylin-receptor agonist: a mealtime add-on to insulin in type 1 and type 2 diabetes that slows gastric emptying, suppresses glucagon, and curbs appetite.',
    mechanism:
      'Amylin-receptor agonism (a calcitonin-receptor core complexed with RAMP subunits). Slows gastric emptying, suppresses postprandial glucagon, and acts centrally to reduce food intake — complementing, not duplicating, injected insulin.',
    researchAreas: ['Type 1 diabetes', 'Type 2 diabetes', 'Obesity', 'Satiety signaling', 'Peptide hormones'],
    background: [
      'Amylin is insulin’s co-secreted partner, but native human amylin cannot be bottled: it misfolds into the islet amyloid found in type 2 diabetes, aggregating on the resin and in solution. Pramlintide is the engineering answer — three proline substitutions (Ala25, Ser28, Ser29 → Pro) that break the amyloid-forming β-sheet while preserving amylin’s biology, giving a soluble, shelf-stable analog.',
      'Approved in 2005 as Symlin, pramlintide is given before meals alongside insulin in type 1 and type 2 diabetes, where it blunts post-meal glucose spikes and modestly aids weight control — the parts of glucose regulation insulin alone handles poorly. It is now being withdrawn: Drugs@FDA lists Symlin as discontinued, and the FDA’s NDC directory sets January 31, 2027 as the marketing end date for SymlinPen.',
      'Pramlintide is the proof of concept for the whole amylin class. Its short duration made it a three-times-daily injection, which limited uptake, but it validated the amylin receptor as a satiety target — the opening that longer-acting analogs such as cagrilintide (profiled separately) now exploit at the front of obesity drug development.',
    ],
    keyResearch: [
      'First approved amylin analog — the proline-substituted, soluble form of human amylin (Symlin, 2005), used with mealtime insulin in type 1 and type 2 diabetes.',
      'Anti-aggregation design — Ala25/Ser28/Ser29 → Pro break the β-sheet stacking that makes native amylin amyloidogenic and un-formulable.',
      'Glucose control — slows gastric emptying and suppresses postprandial glucagon, blunting post-meal spikes that insulin alone controls poorly.',
      'Weight — modest weight loss in trials; it validated amylin-receptor agonism as a satiety mechanism now central to the obesity pipeline.',
      'Class opener — its short half-life drove development of long-acting analogs (cagrilintide) that pair with GLP-1 drugs for larger effects.',
    ],
    faqs: [
      {
        q: 'What is pramlintide?',
        a: 'Pramlintide (Symlin) is a synthetic amylin analog with three proline substitutions that prevent the aggregation of native human amylin, making it stable enough to inject as a mealtime add-on to insulin.',
      },
      {
        q: 'How does it differ from amylin?',
        a: 'It is human amylin with Ala25, Ser28 and Ser29 each replaced by proline — changes that block amyloid formation while keeping amylin-receptor activity.',
      },
      {
        q: 'How does it relate to cagrilintide?',
        a: 'Both are amylin-receptor agonists. Pramlintide is the short-acting diabetes drug, approved in 2005 and now being discontinued; cagrilintide is a long-acting analog developed for obesity, often paired with a GLP-1 agonist.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'KCNTATCATQRLANFLVHSSNNFGPILPPTNVGSNTY (2–7 disulfide, C-terminal amide)',
    molecularWeight: 3949.4,
    molecularFormula: 'C171H267N51O53S2',
    cas: '151126-32-8',
    pubchemCid: 70691388,
    uniprotId: 'P10997', // parent hormone amylin (IAPP); pramlintide is the Pro25/28/29 analog
  },
  {
    slug: 'acth',
    name: 'ACTH (Corticotropin)',
    aliases: ['Adrenocorticotropic hormone', 'Corticotropin', 'Acthar', 'Cosyntropin (1–24 analog)', 'Tetracosactide'],
    categories: ['peptide-hormone'],
    shortDescription:
      'The pituitary’s command to the adrenal gland — a 39-amino-acid hormone that drives cortisol release; its 1–24 fragment is the standard test of adrenal function.',
    description:
      'ACTH is a 39-amino-acid hormone released by the anterior pituitary that tells the adrenal cortex to make cortisol — the central relay of the body’s stress (HPA) axis. Clinically it appears in two forms: the full-length hormone as a long-acting gel (Acthar) used in select inflammatory and seizure conditions, and the synthetic 1–24 fragment cosyntropin (tetracosactide), which carries all the receptor activity and is the standard agent for testing adrenal reserve.',
    mechanism:
      'Agonist at the melanocortin-2 receptor (MC2R) on adrenocortical cells, raising cAMP and stimulating steroidogenesis — chiefly cortisol — from the adrenal cortex. The biologically essential activity resides in the N-terminal 1–24 residues.',
    researchAreas: ['Adrenal insufficiency', 'HPA axis', 'Infantile spasms', 'Peptide hormones'],
    background: [
      'ACTH is the middle link in the hypothalamic–pituitary–adrenal axis: the hypothalamus releases CRH, the pituitary responds with ACTH, and ACTH drives the adrenal cortex to secrete cortisol, which then feeds back to shut the loop. It is cleaved from a larger precursor, proopiomelanocortin (POMC), the same parent that yields melanocyte-stimulating hormone — which is why high ACTH states can darken the skin.',
      'Only the first 24 of its 39 residues are needed for full biological activity, and that fact is the basis of its main diagnostic use. Cosyntropin (synthetic ACTH 1–24) is given in the "ACTH stimulation test": a healthy adrenal gland responds with a brisk rise in cortisol, whereas a blunted response reveals adrenal insufficiency. The trimmed fragment is cheaper, fully active, and less immunogenic than the whole hormone.',
      'The full-length hormone has a separate, more debated life as a therapeutic. Long-acting corticotropin gel (Acthar) is used in conditions such as infantile spasms and certain flares of autoimmune disease, on the rationale that it does more than simply raise cortisol — including direct melanocortin-receptor effects. Its high cost relative to conventional steroids has made it a recurring subject of pricing scrutiny, another instance where the economics around a hormone are as notable as its biology.',
    ],
    keyResearch: [
      'Adrenal function testing — cosyntropin (ACTH 1–24) is the standard stimulus in the ACTH stimulation test for adrenal insufficiency.',
      'HPA axis — the pituitary signal that drives adrenal cortisol output; central to stress physiology and its feedback regulation.',
      'Infantile spasms — corticotropin gel is an established treatment for this severe infantile epilepsy.',
      'Structure–function — biological activity lives in the N-terminal 1–24 residues, the basis of the synthetic diagnostic fragment.',
      'POMC family — cleaved from the same precursor as MSH, explaining the skin hyperpigmentation of ACTH excess.',
    ],
    faqs: [
      {
        q: 'What does ACTH do?',
        a: 'ACTH (corticotropin) is a pituitary hormone that signals the adrenal cortex to release cortisol. It is the pituitary-to-adrenal step of the body’s stress (HPA) axis.',
      },
      {
        q: 'What is cosyntropin?',
        a: 'Cosyntropin (tetracosactide) is the synthetic first 24 amino acids of ACTH — the portion that carries all the activity. It is used in the ACTH stimulation test to assess whether the adrenal glands respond normally.',
      },
      {
        q: 'Why is corticotropin gel controversial?',
        a: 'The long-acting full-length hormone (Acthar) is used in conditions like infantile spasms and some autoimmune flares, but its very high cost relative to conventional corticosteroids has made it a frequent subject of pricing scrutiny.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'SYSMEHFRWGKPVGKKRRPVKVYPNGAEDESAEAFPLEF (human 1–39)',
    molecularFormula: 'C207H308N56O58S',
    pubchemCid: 16132265,
    molecularWeight: 4541.1,
    cas: '9002-60-2',
    fdaApproved: true,
    synthesisNotes:
      'A 39-residue hormone whose full biological activity lives in the N-terminal 1–24 segment — so the synthetic agent cosyntropin (tetracosactide) is simply that 24-mer. Truncating to the essential pharmacophore makes it markedly shorter and cheaper to build by solid-phase synthesis, avoids the difficult C-terminal residues, and lowers immunogenicity versus the whole hormone. A textbook "synthesize only the part that matters" decision in peptide drug design.',
  },
  {
    slug: 'secretin',
    unlisted: true, // kept off catalog browse; monograph, search, and API stay
    name: 'Secretin',
    aliases: ['ChiRhoStim', 'human secretin'],
    categories: ['peptide-hormone'],
    shortDescription:
      'The first hormone ever discovered — the 1902 gut peptide that coined the word "hormone"; today a diagnostic agent for the pancreas.',
    description:
      'Secretin is a 27-amino-acid hormone of the upper small intestine that signals the pancreas and bile ducts to release bicarbonate-rich fluid, neutralizing stomach acid as it enters the duodenum. Its historical importance is hard to overstate: discovered by Bayliss and Starling in 1902, it was the first chemical messenger ever identified, and Starling coined the very word "hormone" to describe it. Synthetic human secretin (ChiRhoStim) is used today mainly as a diagnostic stimulant in pancreatic-function and imaging tests.',
    mechanism:
      'Agonist at the secretin receptor (a class B GPCR) on pancreatic duct and biliary cells, raising cAMP and stimulating secretion of water and bicarbonate. It also modestly inhibits gastric acid and gastric emptying.',
    researchAreas: ['Pancreatic function testing', 'Gastrointestinal physiology', 'Gastrinoma diagnosis', 'Peptide hormones'],
    background: [
      'Secretin is where endocrinology begins. In 1902 William Bayliss and Ernest Starling showed that acid in the small intestine triggers pancreatic secretion even when all the nerves are cut — proof that a blood-borne chemical, not a nerve, carried the message. Starling later named this new class of messengers "hormones," from the Greek for "to set in motion." Secretin is therefore both a working hormone and the founding object of the entire field, which is reason enough for it to anchor this category historically.',
      'Physiologically it is a bicarbonate hormone. Released by S-cells of the duodenum when acidic chyme arrives, secretin drives the pancreas and bile ducts to pour out an alkaline, bicarbonate-rich fluid that protects the intestinal lining and creates the neutral pH that digestive enzymes need. It belongs to the secretin/glucagon/VIP superfamily, sharing a structural template with several other gut and metabolic hormones in this catalog.',
      'Its modern role is diagnostic rather than therapeutic. Synthetic human secretin is given to stimulate pancreatic output during function testing and secretin-enhanced MRCP imaging, and to provoke gastrin release in the diagnosis of gastrinoma (Zollinger–Ellison syndrome). A once-fashionable hypothesis that secretin might treat autism was tested in controlled trials and clearly failed — a useful, honest footnote to a hormone whose real value is as a precise diagnostic tool.',
    ],
    keyResearch: [
      'Historical first — the first hormone ever discovered (Bayliss & Starling, 1902); the molecule that gave the word "hormone" to science.',
      'Pancreatic-function testing — synthetic secretin stimulates pancreatic bicarbonate output, used in function tests and secretin-enhanced MRCP.',
      'Gastrinoma diagnosis — the secretin stimulation test paradoxically raises gastrin in Zollinger–Ellison syndrome, aiding diagnosis.',
      'Bicarbonate physiology — duodenal S-cells release it in response to acid, triggering alkaline pancreatic/biliary secretion.',
      'Autism hypothesis refuted — controlled trials of secretin for autism showed no benefit, a clear negative result.',
    ],
    faqs: [
      {
        q: 'What does secretin do?',
        a: 'It signals the pancreas and bile ducts to release bicarbonate-rich fluid that neutralizes stomach acid entering the small intestine. It is released by the duodenum in response to acid.',
      },
      {
        q: 'Why is secretin historically important?',
        a: 'It was the first hormone ever discovered (1902), and its discovery prompted Ernest Starling to coin the word "hormone." It effectively founded the science of endocrinology.',
      },
      {
        q: 'What is secretin used for now?',
        a: 'Mainly diagnosis — stimulating pancreatic secretion for function tests and MRCP imaging, and provoking gastrin release to diagnose gastrinoma. A past idea that it could treat autism was tested and disproven.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'HSDGTFTSELSRLREGARLQRLLQGLV (C-terminal amide; human)',
    fdaApproved: true,
    molecularWeight: 3039.4,
    synthesisNotes:
      'A 27-residue C-terminal-amide peptide of the secretin/glucagon/VIP family, made by solid-phase synthesis with a terminal amidation step. The meaningful modern change is provenance rather than chemistry: the clinical agent (synthetic human secretin, ChiRhoStim) replaced earlier porcine material extracted from animal tissue. That shift — from variable animal extract to a defined, sequence-verified synthetic product with a certificate of analysis — is the core quality story for older hormone peptides and exactly the transparency this catalog tracks.',
  },
  {
    slug: 'vip',
    name: 'VIP (Vasoactive Intestinal Peptide)',
    aliases: ['Vasoactive Intestinal Peptide', 'Aviptadil', 'VIP'],
    categories: ['peptide-hormone', 'immune'],
    shortDescription:
      'A 28-amino-acid neuropeptide and gut hormone with broad anti-inflammatory and vasodilatory activity — studied in chronic inflammatory illness and, as aviptadil, in the lung.',
    description:
      'Vasoactive intestinal peptide (VIP) is a 28-residue neuropeptide of the secretin/glucagon/VIP superfamily, released by nerves throughout the gut, lungs, and brain. It is a potent vasodilator and a broad anti-inflammatory and immunomodulatory signal, acting at the VPAC1 and VPAC2 receptors. Its synthetic form, aviptadil, has been investigated for pulmonary conditions, and VIP is used on the grey market as a nasal spray in chronic inflammatory illness protocols.',
    mechanism:
      'Agonist at the VPAC1 and VPAC2 receptors (class B GPCRs), raising cAMP; produces vasodilation, bronchodilation, and a broad anti-inflammatory / immunomodulatory shift.',
    researchAreas: ['Chronic inflammatory response syndrome', 'Anti-inflammatory / immune modulation', 'Pulmonary arterial hypertension', 'Sarcoidosis'],
    background: [
      'VIP is one of the body’s master anti-inflammatory signals. A 28-amino-acid member of the secretin/glucagon/VIP superfamily — a structural cousin of secretin and PACAP — it is released by nerve endings across the gastrointestinal tract, lungs, and central nervous system, where it relaxes smooth muscle, widens blood vessels, and damps down inflammatory immune activity by shifting cells away from a pro-inflammatory state.',
      'That anti-inflammatory breadth is the basis of its research interest. Its synthetic equivalent, aviptadil, has been studied in pulmonary arterial hypertension, sarcoidosis, and acute respiratory failure. Separately, VIP has developed a following in the chronic inflammatory response syndrome (CIRS) community, where an intranasal form is used in the later stages of the mold-illness protocol popularized by Ritchie Shoemaker — a use that is neither FDA-approved nor validated by large trials. VIP is not FDA-approved; its C-terminus is amidated, a modification essential to its receptor activity.',
    ],
    keyResearch: [
      'Broad anti-inflammatory signal — shifts immune activity away from a pro-inflammatory state via VPAC1 / VPAC2 receptors, a basis for its use in inflammatory conditions.',
      'Vasodilation & lung — a potent vasodilator; the synthetic form aviptadil has been trialed in pulmonary arterial hypertension and acute respiratory failure.',
      'CIRS / mold-illness protocols — an intranasal form is used in the later stages of the Shoemaker CIRS protocol, a grey-market use not validated by large trials.',
      'Secretin/glucagon/VIP family — a structural relative of secretin and PACAP, sharing the class B GPCR template.',
      'Not FDA-approved — investigational; the C-terminal amide is required for activity.',
    ],
    faqs: [
      {
        q: 'What is VIP?',
        a: 'Vasoactive intestinal peptide is a 28-amino-acid neuropeptide and gut hormone that dilates blood vessels and broadly damps inflammation, acting at the VPAC1 and VPAC2 receptors.',
      },
      {
        q: 'What is VIP studied for?',
        a: 'Anti-inflammatory and immune modulation, pulmonary conditions (as aviptadil), and — on the grey market — chronic inflammatory response syndrome (CIRS) via an intranasal form.',
      },
      {
        q: 'What is the CIRS / mold connection?',
        a: 'Intranasal VIP is used in the later stages of the Shoemaker CIRS ("mold illness") protocol. This is not an FDA-approved use and is not validated by large controlled trials.',
      },
      {
        q: 'Is VIP approved?',
        a: 'No — VIP (and its synthetic form aviptadil) is investigational, not FDA-approved. This page is a research and educational reference.',
      },
    ],
    sequence: 'HSDAVFTDNYTRLRKQMAVKKYLNSILN-NH2',
    molecularWeight: 3326.8,
    molecularFormula: 'C147H237N43O43S',
    cas: '37221-79-7',
    pubchemCid: 53314964,
  },
  {
    slug: 'ghrelin',
    name: 'Ghrelin',
    aliases: ['Lenomorelin', 'the hunger hormone', 'acyl-ghrelin'],
    categories: ['peptide-hormone', 'growth-hormone'],
    shortDescription:
      'The only hormone that makes you hungry — a stomach peptide, uniquely fatty-acid-modified, that drives appetite and also releases growth hormone.',
    description:
      'Ghrelin is a 28-amino-acid hormone made mainly in the stomach and best known as the body’s principal hunger signal — levels rise before meals and fall after eating. It is biochemically unusual: it requires an octanoyl (C8 fatty-acid) group attached to its third residue to be active, the only known hormone modified this way. Beyond appetite, ghrelin is a potent releaser of growth hormone, which links it to the secretagogue peptides elsewhere in this catalog.',
    mechanism:
      'Agonist at the growth-hormone secretagogue receptor (GHSR-1a). The octanoyl modification (added by the enzyme GOAT) is required for receptor binding. Activation stimulates appetite via hypothalamic NPY/AgRP neurons and triggers growth-hormone release from the pituitary.',
    researchAreas: ['Appetite regulation', 'Growth hormone regulation', 'Cachexia', 'Energy balance', 'Peptide hormones'],
    background: [
      'Almost every appetite hormone tells you to stop eating; ghrelin is the one that tells you to start. Secreted by the stomach when it is empty, it rises in the run-up to a meal, drives the sensation of hunger through hypothalamic feeding circuits, and falls once you have eaten. That makes it the orexigenic counterweight to satiety hormones like leptin, amylin, and the incretins — and a natural target for the opposite therapeutic goal: stimulating appetite in wasting conditions.',
      'Its defining oddity is chemical. Ghrelin is the only human hormone known to carry an O-acyl fatty-acid modification — an octanoyl group esterified to the serine at position 3 by a dedicated enzyme (ghrelin O-acyltransferase, GOAT). Without that fatty acid the peptide cannot activate its receptor. This makes the GOAT enzyme an unusual drug target and the acylation a defining feature of how the hormone is studied and measured (acyl- versus des-acyl ghrelin).',
      'Ghrelin’s second action is on growth hormone: it is the endogenous ligand of the growth-hormone secretagogue receptor, the same receptor hit by synthetic GHRPs such as ipamorelin and hexarelin found elsewhere in this catalog — so ghrelin is, in effect, the natural template those drugs imitate. Therapeutically the interest runs toward appetite stimulation: ghrelin-receptor agonists (anamorelin, relamorelin) have been studied for cancer cachexia and gastroparesis, making the hunger hormone a candidate where too little appetite is the problem.',
    ],
    keyResearch: [
      'Appetite — the principal circulating hunger signal; rises before meals and stimulates feeding via hypothalamic NPY/AgRP neurons.',
      'Growth hormone — the endogenous ligand of GHSR-1a, the receptor targeted by synthetic secretagogues (ipamorelin, hexarelin).',
      'Cachexia — ghrelin-receptor agonists (anamorelin) studied to stimulate appetite and lean mass in cancer-related wasting.',
      'Unique acylation — the only human hormone requiring an octanoyl fatty-acid modification (via GOAT) for activity; the enzyme is a distinctive drug target.',
      'Energy balance — acts opposite to satiety hormones such as leptin and amylin in body-weight regulation.',
    ],
    faqs: [
      {
        q: 'What is ghrelin?',
        a: 'A stomach-derived hormone that is the body’s main hunger signal — it rises before meals to stimulate appetite and falls after eating. It also triggers growth-hormone release.',
      },
      {
        q: 'Why is ghrelin chemically unusual?',
        a: 'It is the only known human hormone that needs a fatty-acid (octanoyl) group attached to one of its residues to work. The enzyme that adds it, GOAT, is a distinctive potential drug target.',
      },
      {
        q: 'How is ghrelin related to growth-hormone peptides?',
        a: 'Ghrelin is the natural ligand of the growth-hormone secretagogue receptor — the same receptor that synthetic GHRPs like ipamorelin and hexarelin activate. Those drugs essentially mimic ghrelin’s growth-hormone action.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence: 'GSSFLSPEHQRVQQRKESKKPPAKLQPR (Ser3 O-octanoylated; human)',
    molecularFormula: 'C149H249N47O42',
    pubchemCid: 16133832,
    molecularWeight: 3370.9,
    cas: '304853-26-7',
    synthesisNotes:
      'The standout synthetic challenge in this class: activity requires an O-octanoyl ester on the Ser3 hydroxyl — the only such acylation among human hormones (installed biologically by ghrelin O-acyltransferase, GOAT). Standard solid-phase synthesis assembles the 28-mer, but installing and preserving the acid- and base-labile octanoyl ester demands orthogonal side-chain protection and a deliberately mild final deprotection/cleavage, since the unmodified by-product (des-acyl ghrelin) is inactive. The acylation is the purity-defining step, and acyl-vs-des-acyl ratio is the assay that matters most.',
  },
  {
    slug: 'apelin-13',
    name: 'Apelin-13',
    aliases: ['Apelin', 'APLN(65–77)', 'APJ receptor agonist'],
    categories: ['peptide-hormone', 'metabolic', 'longevity'],
    shortDescription:
      'An endogenous peptide hormone studied for APJ receptor signaling in blood vessels, glucose metabolism and exercising skeletal muscle.',
    description:
      'Apelin-13 is the final 13 amino acids of the human apelin precursor. Its free N-terminal glutamine distinguishes the native fragment from [Pyr¹]-Apelin-13, a circulating form in which that residue has cyclized to pyroglutamate.',
    mechanism:
      'Apelin-13 activates the apelin receptor (APJ, encoded by APLNR). This G protein-coupled receptor can inhibit cAMP formation through Gi and recruit β-arrestin. In blood vessels, apelinergic signaling can stimulate endothelial nitric oxide release and vasodilation.',
    researchAreas: ['Metabolic signaling', 'Cardiovascular research', 'Skeletal muscle physiology', 'Aging research'],
    background: [
      'In 1998, Tatemoto and colleagues isolated apelin from bovine stomach while searching for the ligand of APJ. In humans, processing of the 77-residue APLN precursor produces several active fragments, including apelin-36, apelin-17 and apelin-13.',
      'Muscle contraction stimulates apelin release. Vinel and colleagues linked this exercise-associated myokine to muscle function in aging mice and examined its relationship to exercise in humans. The mouse findings do not establish a treatment for human sarcopenia.',
    ],
    keyResearch: [
      'Cardiovascular physiology. In a short human infusion study, [Pyr¹]-Apelin-13 increased cardiac output and lowered peripheral vascular resistance. These acute measurements do not establish a long-term heart failure benefit.',
      'Metabolic signaling. Studies of the apelinergic system examine glucose uptake in skeletal muscle and insulin sensitivity. Human evidence remains limited for sustained effects on glycemic control or body weight.',
      'Pharmacokinetics. Native apelin peptides are rapidly cleared and susceptible to proteolysis, including cleavage of the C-terminal phenylalanine by ACE2. Researchers are studying stabilized analogs to prolong exposure. Each analog requires its own pharmacokinetic and clinical evidence.',
    ],
    faqs: [
      {
        q: 'How does Apelin-13 differ from [Pyr¹]-Apelin-13?',
        a: 'Cyclization of the first glutamine releases ammonia and reduces average molecular weight by about 17 Da, from 1,550.8 to 1,533.8 Da. Both forms activate APJ. The sequence and molecular structure on this page describe the free-glutamine form.',
      },
      {
        q: 'What is Apileen13XR?',
        a: 'Apileen13XR is a proprietary product name. The name alone does not establish its sequence, duration of action or equivalence to native Apelin-13. Findings from native apelin studies cannot establish formulation-specific effects.',
      },
      {
        q: 'How does Apelin-13 compare with retatrutide?',
        a: 'Both appear in metabolic research, but they engage different receptors. Apelin-13 activates APJ. Retatrutide activates the GIP, GLP-1 and glucagon receptors. Retatrutide trial outcomes cannot predict the effect of APJ agonism on body weight.',
      },
    ],
    sequence: 'QRPRLSHKGPMPF',
    molecularWeight: 1550.8,
    molecularFormula: 'C69H111N23O16S',
    cas: '217082-58-1',
    pubchemCid: 25078060,
    uniprotId: 'Q9ULZ1',
    fdaApproved: false,
  },
  {
    slug: 'elabela',
    name: 'Elabela',
    aliases: ['ELABELA', 'Toddler', 'APELA', 'ELA-32'],
    categories: ['peptide-hormone'],
    shortDescription:
      'The second endogenous ligand of the apelin receptor — a disulfide-bridged peptide required for heart development, studied in the adult cardiovascular system.',
    description:
      'Elabela (gene APELA, also called toddler) is a peptide hormone that activates the same receptor as apelin, APLNR. The human gene encodes a 54-residue precursor. The defined research peptide is ELA-32, residues 23–54 (QRPVNLTMRRKLRKHNCLQRRCMPLHSRVPFP), with a disulfide between Cys17 and Cys22 of that fragment. Shorter processed forms (ELA-22/21 and ELA-11) are also described. It is not an approved medicine.',
    mechanism:
      'Agonist at the class A GPCR APLNR, binding in a pose distinct from apelin. Coupling supports the same cardiovascular outputs studied for apelin — vasodilation and inotropy — and, in the embryo, the cell movements that build the heart. In human embryonic stem cells it has also been studied as a PI3K/AKT signal that supports self-renewal.',
    researchAreas: [
      'Heart development',
      'Cardiovascular physiology',
      'Preeclampsia',
      'Peptide hormones',
    ],
    background: [
      'Elabela was found twice, under two names, as the ligand the apelin receptor had been missing in early embryos. Chng and colleagues (Developmental Cell, 2013) named the zebrafish gene elabela and showed it is required before apelin is expressed; Pauli and colleagues (Science, 2014) named the same signal toddler and showed it drives mesendodermal cell movement through the apelin receptor. The human precursor is UniProt P0DMC3. Proteolytic processing releases ELA-32 and shorter C-terminal fragments; ELA-32 is the species sold as a research peptide.',
      'The developmental phenotype is the reason the peptide is in the literature. Loss of Apela in mice causes low-penetrance embryonic lethality and defects in early mesoderm (Freyer et al., Cell Reports 2017), and a separate mouse study tied ELABELA deficiency to preeclampsia-like disease and cardiovascular malformations (Ho et al., Science 2017). Those are genetic findings about the endogenous hormone, not evidence for administering the peptide.',
      'In the adult, exogenous ELA-32 is an APLNR agonist in cardiovascular models. Yang and colleagues (Circulation, 2017) reported that elabela/toddler acts in the adult cardiovascular system and that giving the peptide offset a fall in its expression in a pulmonary-arterial-hypertension model. It binds APLNR differently from apelin (Couvineau et al., FASEB Journal 2020). No elabela product is FDA-approved, and the native fragments are research materials, not medicines.',
    ],
    keyResearch: [
      'Second APLNR ligand — identified as elabela (Chng et al., Developmental Cell 2013) and toddler (Pauli et al., Science 2014), required for embryonic cell movement through the apelin receptor before apelin itself is expressed.',
      'Heart and placenta — Apela loss in mice produces early mesoderm defects (Freyer et al., Cell Reports 2017) and a preeclampsia-like phenotype with cardiovascular malformations (Ho et al., Science 2017).',
      'Adult cardiovascular agonist — ELA-32 activates APLNR in adult cardiovascular models, including pulmonary arterial hypertension (Yang et al., Circulation 2017), and occupies the receptor differently from apelin.',
      'Stem-cell signal — ELABELA supports human embryonic stem-cell self-renewal through PI3K/AKT (Ho et al., Cell Stem Cell 2015).',
      'Defined research form — ELA-32, CAS 1680205-79-1, 32 residues, one disulfide. Shorter processed fragments exist; a certificate of analysis has to name which one was made.',
    ],
    faqs: [
      {
        q: 'What is elabela?',
        a: 'Elabela (also called toddler, gene APELA) is the second peptide that activates the apelin receptor. The research material is usually ELA-32, a 32-residue disulfide-bridged fragment of a 54-residue precursor.',
      },
      {
        q: 'How is elabela different from apelin?',
        a: 'Both agonize APLNR, but they are different genes and different sequences, and they bind the receptor differently. Elabela is the ligand the embryo uses before apelin is expressed. Apelin-13 has no disulfide; ELA-32 has one.',
      },
      {
        q: 'Is elabela a medicine?',
        a: 'No. The published work is genetic and preclinical. No elabela product is FDA-approved.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference, not dosing guidance.',
      },
    ],
    sequence:
      'QRPVNLTMRRKLRKHNCLQRRCMPLHSRVPFP (ELA-32; disulfide between the two cysteines)',
    molecularWeight: 3967.8,
    molecularFormula: 'C170H289N63O39S4',
    cas: '1680205-79-1',
    pubchemCid: 131648248,
    uniprotId: 'P0DMC3',
    fdaApproved: false,
    storage:
      'Lyophilized: store frozen, dry, and protected from light. Two methionines make the peptide oxidation-sensitive. Reconstituted solutions are short-lived; refrigerate at 2–8 °C and do not store them for later use.',
    handling:
      'Reconstitute gently and keep the disulfide reduced-air exposure limited. Confirm the fragment on the certificate of analysis: ELA-32, the shorter ELA-22/21, and ELA-11 are different molecules. Methionine sulfoxide is the characteristic impurity.',
    synthesisNotes:
      'ELA-32 is a 32-residue solid-phase synthesis with one intramolecular disulfide (Cys17–Cys22 of the fragment) and a free C-terminal acid. Chain length and the basic run of arginines and lysines make the assembly harder than apelin-13, and the disulfide has to be formed and confirmed as the intramolecular bridge rather than as dimers. The specification also has to name the fragment: the precursor (UniProt P0DMC3) is processed to 32-, 22-/21-, and 11-residue peptides, and those are not interchangeable. Two methionines are oxidation sites.',
  },
  {
    slug: 'alpha-klotho',
    name: 'α-Klotho',
    aliases: ['alpha-Klotho', 'Klotho', 'soluble Klotho', 'sKlotho', 'KL'],
    categories: ['longevity'],
    shortDescription:
      'The aging-associated protein whose circulating ectodomain is the FGF23 co-receptor — a recombinant glycoprotein, studied in phosphate balance and kidney disease.',
    description:
      'α-Klotho (gene KL) is a type I transmembrane protein. The full chain is 1,012 residues (UniProt Q9UEF7): a short signal, a large extracellular region of two glycosidase-like domains (KL1 and KL2), a single transmembrane span, and a short cytoplasmic tail. Proteases shed the extracellular piece into blood and cerebrospinal fluid; that soluble ectodomain, roughly Glu34–Ser981, is the form supplied as recombinant “soluble klotho.” It is not an approved medicine. It is also not β-klotho, the separate gene (KLB) that pairs with FGF21.',
    mechanism:
      'Obligate co-receptor with FGF receptors for fibroblast growth factor 23. The Klotho–FGFR complex lets FGF23 lower phosphate reabsorption in the kidney and suppress vitamin D activation. The shed ectodomain retains co-receptor activity. A weaker, FGF23-independent glycosidase-like activity toward ion-channel and transporter glycans is also reported; the catalytic glutamates of a true family-1 glycosidase are not both present.',
    researchAreas: [
      'Aging',
      'Phosphate metabolism',
      'FGF23 signaling',
      'Chronic kidney disease',
    ],
    background: [
      'Kuro-o and colleagues (Nature, 1997) found klotho by accident: mice with a disrupted promoter aged fast — shortened lifespan, arterial calcification, skin atrophy, and osteoporosis — and restoring the gene prevented that picture. The protein those mice lacked is a membrane glycoprotein expressed mainly in the kidney distal tubule and the choroid plexus. The circulating activity is the ectodomain, cut loose by ADAM proteases and related sheddases. A separately spliced isoform contains only KL1 and is a minor species next to the shed two-domain form.',
      'The function that made the protein tractable is phosphate, not a generic “anti-aging” activity. Membrane and soluble α-klotho both assemble with FGF receptors so that FGF23 can signal (Kurosu et al., and Urakawa et al., Journal of Biological Chemistry 2006). FGF23 then lowers renal phosphate reabsorption. Klotho-deficient and FGF23-deficient mice look alike, which is why the two are read as one axis. In chronic kidney disease that axis is disordered, and recombinant soluble klotho is studied as a way to put the co-receptor back — still investigational.',
      'The research material is a glycoprotein, not a synthetic peptide. The naked ectodomain polypeptide is about 110 kDa; N-glycosylation pushes the circulating and recombinant protein to about 120–130 kDa on SDS-PAGE, and the mass and charge depend on the cell line that made it (CHO versus HEK). A product labeled only “klotho” can be the full ectodomain or the shorter KL1-only splice form (~65–70 kDa). β-Klotho is a different protein and the co-receptor for FGF21, so an identity test has to say which gene was expressed.',
    ],
    keyResearch: [
      'Aging phenotype — insertional disruption of the mouse gene produced a rapid-aging syndrome, and the gene was named klotho (Kuro-o et al., Nature 1997).',
      'FGF23 co-receptor — α-klotho converts FGF receptors into a high-affinity receptor for FGF23, coupling the protein to renal phosphate excretion.',
      'Soluble ectodomain — ADAM shedding releases a circulating form that keeps co-receptor activity; this is the species produced as recombinant soluble klotho (UniProt Q9UEF7, extracellular region).',
      'Kidney disease — disordered Klotho/FGF23 signaling is studied as a driver of disordered mineral metabolism in chronic kidney disease. Supplementation remains investigational.',
      'Not β-klotho — KLB is the FGF21 co-receptor. The two proteins are not interchangeable, and a long-acting brand suffix does not turn one into the other.',
    ],
    faqs: [
      {
        q: 'What is α-klotho?',
        a: 'α-Klotho is a kidney- and choroid-plexus-enriched transmembrane protein. Its shed extracellular domain circulates and is the co-receptor that lets FGF23 regulate phosphate. Recombinant soluble klotho is that ectodomain, produced in mammalian cells.',
      },
      {
        q: 'How is soluble klotho different from the membrane protein?',
        a: 'The membrane protein is the full 1,012-residue chain. Soluble klotho is the extracellular piece (about Glu34–Ser981) released by proteases. A minor spliced form contains only the first of the two extracellular domains. Glycosylation puts the two-domain soluble protein near 120–130 kDa.',
      },
      {
        q: 'Is α-klotho the same as β-klotho?',
        a: 'No. β-Klotho is a separate gene, KLB, and it is the co-receptor for FGF21. α-Klotho pairs with FGF23. A vial marked only “klotho” has not said which one it is.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. Soluble klotho is investigational and is not an approved medicine.',
      },
    ],
    molecularWeight: 130000,
    uniprotId: 'Q9UEF7',
    fdaApproved: false,
    storage:
      'Recombinant soluble α-klotho is a research glycoprotein. Store the lyophilized protein frozen, dry, and protected from light. After reconstitution keep it cold and avoid repeated freeze–thaw.',
    handling:
      'Handle as a large glycosylated protein: limit agitation and heat, which promote aggregation. Confirm the construct before use — full ectodomain versus the KL1-only splice, and α-klotho versus β-klotho — because the name on a vial is not the specification.',
    synthesisNotes:
      'α-Klotho is not a solid-phase peptide. The soluble research material is the extracellular region (UniProt Q9UEF7, approximately residues 34–981) expressed in mammalian cells so it is N-glycosylated. The polypeptide mass is about 110 kDa; the glycosylated protein migrates at about 120–130 kDa, and sialylation — and therefore charge — differs between CHO and HEK production. The KL1-only splice is a different, smaller protein (~65–70 kDa). Identity is the expression construct and the glycan pattern, not a single molecular formula.',
  },
  {
    slug: 'flgr242',
    name: 'FLGR242',
    aliases: ['FLGR-242'],
    categories: ['growth-hormone', 'metabolic'],
    shortDescription:
      'A supplier name for a claimed albumin-binding follistatin construct — not a molecule with a published sequence, structure, or study under this name.',
    description:
      'FLGR242 is a catalog designation used by research-chemical suppliers, not an international nonproprietary name and not a molecule indexed in the peer-reviewed literature. The supplier that introduced it describes a fragmented, modified form of follistatin-344 fused through a glycine–serine linker to an albumin-binding peptide, states a mass of about 40 kDa, and states that the construct does not bind activin. Those are vendor claims. PubMed, under the names FLGR242 and FLGR-242, has no characterization of the material in the vial. The biology it is sold against is the follistatin–myostatin literature, which is a different body of evidence.',
    mechanism:
      'The claimed mechanism is the follistatin mechanism: sequestration of myostatin away from ActRII receptors so Smad2/3 no longer brakes muscle growth, with the additional claims that activin binding has been removed and that an albumin-binding tag extends circulation. None of that selectivity or pharmacokinetics has been published for a molecule called FLGR242. Follistatin itself binds myostatin and activin; separating those two is a real protein-engineering problem, and it has not been shown in print for this designation.',
    researchAreas: [
      'Muscle growth',
      'Myostatin',
      'GLP-1 muscle preservation',
      'Body composition',
    ],
    background: [
      'Follistatin is a real secreted glycoprotein (see the follistatin monograph). It binds myostatin and activin and, by taking both ligands out of circulation, disinhibits muscle growth. The credible human and primate data for that idea come from follistatin gene therapy (an FS-344 expression cassette), not from an injected modified protein. Isoforms matter: FS-315, the circulating form, binds activin about tenfold more weakly than the cell-surface form FS-288, which is one reason the gene-therapy constructs were built the way they were.',
      'FLGR242 is the supplier’s name for what they say is a cut-down FST-344 fused to an albumin-binding sequence. One product specification states the linker-plus-binder as GGSGGSGGSGGRLIEDICLPRWGCLWEDD, a mass near 40 kDa, albumin affinity tighter than 20 nM, and a circulating half-life of about 19 days — the half-life of albumin itself. Each of those figures is a claim on a product page. No pharmacokinetic paper, no binding paper, and no muscle study uses the name. Predicting a fused protein’s human half-life from an albumin-binding tag is an open problem even for constructs that have been published.',
      'The marketing context is lean mass during GLP-1 weight loss, the same conversation as myostatin antibodies and follistatin. That clinical question is real. A named construct with no public sequence confirmation, no independent binding data, and no animal or human study is not yet part of the answer. Long-acting blockade of this axis also has a published downside that belongs in the same paragraph: turning off myostatin signaling in the adult mouse heart caused hypertrophy and heart failure, and follistatin suppresses FSH. Those findings are about the pathway, not a demonstration that this vial does or does not do those things.',
    ],
    keyResearch: [
      'No paper under this name — searches of the literature return nothing that characterizes FLGR242. Sequence, selectivity, half-life, and muscle effects are supplier statements.',
      'What is claimed — a modified fragment of follistatin-344, an albumin-binding fusion stated as GGSGGSGGSGGRLIEDICLPRWGCLWEDD, about 40 kDa, and a claim of lost activin binding. Treat the linker as a stated formula, not a verified one.',
      'The evidence that does exist is about follistatin gene therapy and about myostatin-pathway antibodies, not about this protein. See follistatin, myostatin, and the activin-axis antibodies.',
      'Selectivity is the hard part — native follistatin binds myostatin and activin (and can touch GDF11 and BMPs). A claim that a fragment has dropped activin binding needs a published binding panel.',
      'Pathway cautions from other models — cardiac myostatin loss and FSH suppression are published properties of this axis, which is why a long-acting version would need its own safety data.',
    ],
    faqs: [
      {
        q: 'What is FLGR242?',
        a: 'A supplier designation for a protein sold as a modified, albumin-binding follistatin. It is not an INN, and no peer-reviewed paper describes a molecule by this name. The stated identity is a fragmented FST-344 fused to an albumin-binding peptide, at about 40 kDa.',
      },
      {
        q: 'Is FLGR242 the same as follistatin-344?',
        a: 'Not as labeled. Follistatin-344 is a known isoform of the FST gene. FLGR242 is claimed to be a fragment of that isoform plus an albumin-binding tag, with activin binding removed. Until a sequence and a binding study are published, the vial and the gene product should not be treated as the same substance.',
      },
      {
        q: 'Does it spare muscle during GLP-1 treatment?',
        a: 'There is no published animal or human study of FLGR242. Muscle preservation on incretin drugs is a real research question; the data on it come from other interventions, including myostatin-pathway antibodies and follistatin gene therapy.',
      },
      {
        q: 'Is this medical advice?',
        a: 'No — this is a research and educational reference. FLGR242 is not an approved drug, and the pathway it is sold against is banned in sport.',
      },
    ],
    molecularWeight: 40000,
    fdaApproved: false,
    storage:
      'Handled as a lyophilized recombinant protein: frozen, dry, and protected from light. The stated mass and fusion architecture are supplier figures, so storage follows the lot’s own certificate rather than a pharmacopeial monograph.',
    handling:
      'Treat as a glycosylated or fusion protein that can aggregate with heat, agitation, and freeze–thaw. A certificate of analysis for this designation should be read against the follistatin isoforms: mass near 40 kDa does not by itself identify the construct, the linker, or which ligands it still binds.',
    synthesisNotes:
      'There is no published preparation. Suppliers describe a recombinant fusion — a fragment of follistatin-344 joined by a glycine–serine linker to an albumin-binding peptide — rather than a solid-phase peptide. Follistatin is a glycoprotein, so a genuine analogue of it is made in eukaryotic cells, and the mass depends on the fragment boundaries and on glycosylation. The linker sequence and the ~40 kDa figure circulate on product pages only. Identity work for a lot is mass spectrometry against a disclosed construct, plus a ligand-binding panel, neither of which is in the public record under this name.',
  },

  // ─── Combination blends ─────────────────────────────────────────────────
  // Marketed as pre-mixed stacks. Each is a mixture, not a single molecule, so
  // there is no one sequence, mass, formula, or CAS — the components are
  // profiled on their own pages, and no blend has combined clinical data.
  {
    slug: 'bpc-157-tb-500',
    name: 'BPC-157 + TB-500',
    aliases: ['BPC-157/TB-500', 'BPC157 TB500', 'BPC-157 TB-500 blend'],
    components: ['bpc-157', 'tb-500'],
    categories: ['healing-repair'],
    shortDescription:
      'The two most-studied repair peptides pre-mixed — BPC-157 for angiogenesis and tendon/gut healing, TB-500 for actin-driven cell migration.',
    description:
      'A combination of the gastric pentadecapeptide BPC-157 and TB-500 (the synthetic fragment of Thymosin β4). The two are paired on the rationale that they act on different limbs of tissue repair — BPC-157 on angiogenesis, growth-factor expression, and the nitric-oxide system; TB-500 on actin regulation and cell migration — so a blend is proposed to cover more of the healing cascade than either alone. It is a research combination: the peptides are studied individually in preclinical work, and no controlled study has tested the mixture or any fixed ratio in humans.',
    mechanism:
      'BPC-157: angiogenesis, VEGFR2/eNOS signaling, growth-factor upregulation. TB-500: G-actin sequestration promoting cell migration and wound closure. Mechanisms are complementary, not additive by any measured synergy.',
    researchAreas: ['Tendon and ligament repair (preclinical)', 'Soft-tissue healing', 'Angiogenesis'],
    background: [
      'BPC-157 and TB-500 are the two peptides most often combined in the recovery literature because their proposed mechanisms sit at different points of the repair cascade. BPC-157 is studied for angiogenesis, tendon-to-bone healing, and gut-lining protection; TB-500 for the actin dynamics that drive cell migration into a wound. The pairing is a hypothesis that covering both ends of the process does more than either peptide alone.',
      'That hypothesis has not been tested as a blend. The human evidence for each component is itself limited and largely preclinical, and combining two research peptides does not combine their evidence — it compounds the unknowns around purity, stability in a shared vial, and interaction. This is a research reference, not a protocol; neither component is FDA-approved.',
    ],
    keyResearch: [
      'Complementary targets — BPC-157 (angiogenesis) and TB-500 (cell migration) act on different steps of repair, the basis for pairing them.',
      'No combined trial — the blend itself has not been studied in controlled human research; evidence is per-component and preclinical.',
      'Co-formulation unknowns — two peptides sharing one solution raise stability and compatibility questions a single-peptide vial does not.',
      'Not FDA-approved — neither component is an approved therapeutic.',
    ],
    faqs: [
      { q: 'What is the BPC-157 + TB-500 blend?', a: 'A pre-mixed combination of two repair peptides — BPC-157 and TB-500 — paired for their complementary roles in angiogenesis and cell migration. It is a research combination, not an approved therapy.' },
      { q: 'Is the blend studied as a combination?', a: 'No. Each peptide is studied separately, mostly in preclinical models. No controlled study has tested the mixture or a fixed ratio, so combined effects are unestablished.' },
      { q: 'Why are these two paired?', a: 'Their proposed mechanisms sit at different points of the healing cascade — BPC-157 on angiogenesis and growth factors, TB-500 on actin-driven cell migration — so the pairing aims to cover more of the process.' },
      { q: 'Is it approved?', a: 'No — neither component is FDA-approved. This page is a research and educational reference, not medical advice.' },
    ],
    synthesisNotes:
      'This is a physical mixture, not a single molecule. BPC-157 and TB-500 are each synthesized and purified separately, so there is no combined synthesis and no single purity number — a meaningful certificate shows a separate identity and purity assay for each peptide plus the amount of each in the vial. Two peptides sharing one lyophilized cake and one solution also raise stability and compatibility questions a single-peptide product does not.',
    storage:
      'Store lyophilized, frozen, and protected from light; once reconstituted, keep refrigerated and use within a short window. A blend is only as stable as its least stable component.',
    handling:
      'Handle as two peptides in one vial: reconstitute gently without vortexing, and read any certificate as needing per-component identity and purity data rather than a single blended figure.',
  },
  {
    slug: 'cjc-1295-ipamorelin',
    name: 'CJC-1295 (no DAC) + Ipamorelin',
    aliases: ['CJC-1295/Ipamorelin', 'Mod GRF 1-29 + Ipamorelin', 'CJC Ipa'],
    components: ['cjc-1295-no-dac', 'ipamorelin'],
    categories: ['growth-hormone'],
    shortDescription:
      'The classic growth-hormone pairing — a GHRH analog (CJC-1295 no-DAC / Mod GRF 1-29) plus a selective secretagogue (Ipamorelin) that act on two different receptors.',
    description:
      'A combination of CJC-1295 without DAC (the short-acting GHRH analog also called Mod GRF 1-29) and Ipamorelin, a selective ghrelin-receptor secretagogue. The two are paired because they raise growth hormone through different receptors: CJC-1295 supplies a GHRH signal to the somatotroph, while Ipamorelin acts on the GHS-R to amplify the pulse without the cortisol or prolactin rise of older GHRPs. It is one of the most common GH-secretagogue pairings in the research literature, and a research combination rather than an approved product.',
    mechanism:
      'CJC-1295 (no DAC): GHRH-receptor agonism driving GH synthesis and release. Ipamorelin: GHS-R1a agonism amplifying the GH pulse with high selectivity (minimal ACTH/cortisol/prolactin). Dual-receptor stimulation is studied for a larger, more physiologic pulse than either alone.',
    researchAreas: ['Growth-hormone secretagogue research', 'GH pulse amplification', 'Body-composition models'],
    background: [
      'The logic of this pair is that the somatotroph can be pushed from two directions at once. CJC-1295 without DAC provides the GHRH input that tells the pituitary to make and release growth hormone; Ipamorelin acts through the separate ghrelin receptor to sharpen the release pulse. Because the two receptors are distinct, a combined signal is studied for a larger, still-pulsatile GH release than either input gives on its own.',
      'Ipamorelin was chosen for these pairings specifically because it is selective — it drives GH without the appetite, cortisol, and prolactin effects seen with earlier secretagogues such as GHRP-6. The combination is widely referenced but remains a research construct: it is not an FDA-approved drug, and the component peptides are studied individually.',
    ],
    keyResearch: [
      'Two-receptor design — GHRH (CJC-1295) plus GHS-R (Ipamorelin) stimulation is studied for a larger GH pulse than either pathway alone.',
      'Selective secretagogue — Ipamorelin amplifies GH with minimal cortisol/prolactin, the reason it is favored over GHRP-6 in these blends.',
      'Preserved pulsatility — the no-DAC CJC-1295 is short-acting, keeping GH release pulsatile rather than continuously elevated.',
      'Not FDA-approved — a research combination, not an approved therapeutic.',
    ],
    faqs: [
      { q: 'What is CJC-1295 + Ipamorelin?', a: 'A pairing of a GHRH analog (CJC-1295 without DAC, aka Mod GRF 1-29) and a selective GH secretagogue (Ipamorelin) that raise growth hormone through two different receptors.' },
      { q: 'Why combine a GHRH analog with a GHRP?', a: 'They act on separate receptors — GHRH and the ghrelin receptor — so the combined signal is studied for a larger, still-pulsatile GH release than either component alone.' },
      { q: 'Why Ipamorelin specifically?', a: 'Ipamorelin is the most selective GH secretagogue, raising GH with little effect on cortisol or prolactin, which is why it is paired in these blends rather than GHRP-6.' },
      { q: 'Is it approved?', a: 'No — it is a research combination and not FDA-approved. This page is a research and educational reference.' },
    ],
    synthesisNotes:
      'A physical mixture, not a single molecule. CJC-1295 (no DAC) and Ipamorelin are synthesized and purified separately, so there is no combined synthesis and no single purity number — a real certificate gives each peptide its own identity and purity assay and states how much of each is present. Co-dissolving two peptides also adds stability questions a single-peptide vial does not have.',
    storage:
      'Store lyophilized, frozen, and protected from light; after reconstitution keep refrigerated and use within a short window. The blend is only as stable as its least stable component.',
    handling:
      'Reconstitute gently and treat the certificate as needing per-component data — identity, purity, and content for both the GHRH analog and the secretagogue — rather than one blended figure.',
  },
  {
    slug: 'glow',
    name: 'GLOW',
    aliases: ['GLOW blend', 'GHK-Cu + BPC-157 + TB-500'],
    components: ['ghk-cu', 'bpc-157', 'tb-500'],
    categories: ['cosmetic', 'healing-repair'],
    shortDescription:
      'A three-peptide skin-and-recovery blend typically combining GHK-Cu, BPC-157, and TB-500.',
    description:
      'GLOW is a marketed blend that typically combines the copper tripeptide GHK-Cu with BPC-157 and TB-500 — pairing a skin-and-collagen peptide with the two most-studied tissue-repair peptides. It is positioned around skin quality and recovery. Exact components and ratios are defined by the vendor and are not standardized, and no controlled study has tested the mixture; the components are each research compounds studied individually.',
    mechanism:
      'GHK-Cu: copper delivery, collagen and extracellular-matrix gene regulation, antioxidant signaling. BPC-157 and TB-500: angiogenesis and actin-driven cell migration (see their pages). Combined effect is proposed, not measured.',
    researchAreas: ['Skin and collagen research', 'Soft-tissue repair (preclinical)', 'Cosmetic peptide research'],
    background: [
      'GLOW sits at the overlap of the cosmetic and repair literatures: GHK-Cu is studied for collagen synthesis, matrix remodeling, and skin appearance, while BPC-157 and TB-500 are the recovery peptides it is usually bundled with. The name reflects the skin-quality framing, and the blend is marketed as a single convenience vial.',
      'As with any blend, the combined formulation has no trial behind it, and vendor formulas differ — the GHK-Cu-plus-BPC-157-plus-TB-500 recipe is the common one but not a specification. Treat the composition as vendor-defined. None of the components is FDA-approved, and this is a research reference rather than a cosmetic or medical recommendation.',
    ],
    keyResearch: [
      'Skin + repair overlap — combines a collagen/matrix peptide (GHK-Cu) with two repair peptides (BPC-157, TB-500).',
      'Vendor-defined recipe — the three-peptide composition is common but not standardized across suppliers.',
      'No combined study — the blend itself is untested in controlled research; evidence is per-component.',
      'Not FDA-approved — a research blend, not an approved product.',
    ],
    faqs: [
      { q: 'What is in the GLOW blend?', a: 'It typically combines GHK-Cu, BPC-157, and TB-500, though exact components and ratios are set by the vendor and are not standardized.' },
      { q: 'What is it marketed for?', a: 'Skin quality and recovery — pairing a collagen/skin peptide (GHK-Cu) with two tissue-repair peptides. These are research framings, not proven outcomes.' },
      { q: 'How is it different from KLOW?', a: 'KLOW is generally the same idea with a fourth component (KPV) added; GLOW is the three-peptide version. Vendor formulas vary.' },
      { q: 'Is it approved?', a: 'No — the components are research compounds and the blend is not FDA-approved. This page is a research and educational reference.' },
    ],
    synthesisNotes:
      'A physical mixture of three separately made compounds — GHK-Cu (a copper-complexed tripeptide), BPC-157, and TB-500 — so there is no single synthesis or purity number. A meaningful certificate assays each component on its own, states the amount of each, and for the GHK-Cu portion confirms copper content. The more components share a vial, the more the blend’s real-world stability departs from anything characterized.',
    storage:
      'Store lyophilized, frozen, and protected from light; after reconstitution keep refrigerated and use quickly. Copper-containing peptides are light- and oxidation-sensitive, so the GHK-Cu component sets much of the handling.',
    handling:
      'Reconstitute gently without vortexing and protect from light. Read any certificate as three separate assays plus copper content, not one blended purity figure.',
  },
  {
    slug: 'klow',
    name: 'KLOW',
    aliases: ['KLOW blend', 'GHK-Cu + BPC-157 + TB-500 + KPV'],
    components: ['ghk-cu', 'bpc-157', 'tb-500', 'kpv'],
    categories: ['healing-repair', 'cosmetic'],
    shortDescription:
      'A four-peptide repair-and-skin blend — the GLOW stack plus the anti-inflammatory tripeptide KPV.',
    description:
      'KLOW is a marketed blend that generally extends the GLOW combination (GHK-Cu, BPC-157, TB-500) with KPV, the anti-inflammatory C-terminal tripeptide of α-MSH. The added KPV supplies an anti-inflammatory component alongside the repair and skin peptides. Composition and ratios are vendor-defined and not standardized; the blend has no combined clinical data, and each component is a research compound profiled on its own page.',
    mechanism:
      'Adds KPV (NF-κB-pathway anti-inflammatory signaling) to GHK-Cu (collagen/matrix), BPC-157 (angiogenesis), and TB-500 (cell migration). The four-way combination is a proposed convenience stack, not a studied formulation.',
    researchAreas: ['Soft-tissue repair (preclinical)', 'Inflammation research', 'Skin and collagen research'],
    background: [
      'KLOW is usually described as GLOW with KPV added — four peptides chosen to cover angiogenesis (BPC-157), cell migration (TB-500), skin and collagen (GHK-Cu), and inflammation (KPV) in a single vial. It is one of the more complex pre-mixed research blends on the market.',
      'The more components a blend has, the more its combined behavior — stability, compatibility in one solution, and net effect — departs from anything that has been studied. No controlled trial has tested KLOW, vendor recipes differ, and none of the four components is FDA-approved. This is a research reference only.',
    ],
    keyResearch: [
      'Four-way stack — adds anti-inflammatory KPV to the GHK-Cu / BPC-157 / TB-500 trio.',
      'Covers four repair axes — angiogenesis, migration, matrix/skin, and inflammation, by design.',
      'Vendor-defined, untested as a blend — composition is not standardized and the mixture has no controlled study.',
      'Not FDA-approved — a research blend, not an approved product.',
    ],
    faqs: [
      { q: 'What is in KLOW?', a: 'Generally GHK-Cu, BPC-157, TB-500, and KPV — the GLOW three-peptide blend plus the anti-inflammatory tripeptide KPV. Exact composition is vendor-defined.' },
      { q: 'How does it differ from GLOW?', a: 'KLOW adds a fourth component, KPV, to the GLOW stack to bring in an anti-inflammatory element. Vendor formulas vary.' },
      { q: 'Is the four-peptide blend studied?', a: 'No controlled study has tested the mixture. Evidence exists only for the individual components, mostly in preclinical work.' },
      { q: 'Is it approved?', a: 'No — none of the components is FDA-approved and the blend is not either. This page is a research and educational reference.' },
    ],
    synthesisNotes:
      'A four-component physical mixture — GHK-Cu, BPC-157, TB-500, and KPV — each synthesized and purified separately, so no single synthesis and no single purity number exist. A genuine certificate assays all four on their own, states the amount of each, and confirms copper content for the GHK-Cu portion. With four peptides in one solution, compatibility and stability are largely uncharacterized, and vendor recipes are not standardized.',
    storage:
      'Store lyophilized, frozen, and protected from light; after reconstitution keep refrigerated and use quickly. The blend is only as stable as its least stable component, and the copper tripeptide is light- and oxidation-sensitive.',
    handling:
      'Reconstitute gently and protect from light. Treat any certificate as four separate assays plus copper content rather than one blended figure, and remember composition is vendor-defined.',
  },
  {
    slug: 'klow-2',
    name: 'KLOW 2.0',
    aliases: ['KLOW2.0', 'KLOW v2'],
    components: ['ghk-cu', 'bpc-157', 'tb-500', 'kpv'],
    categories: ['healing-repair', 'cosmetic'],
    shortDescription:
      'A vendor revision of the KLOW repair-and-skin blend; composition is supplier-defined and not standardized.',
    description:
      'KLOW 2.0 is a vendor-labelled revision of the KLOW blend — the GHK-Cu / BPC-157 / TB-500 / KPV family of repair-and-skin peptides, re-formulated at different concentrations or component balance by the supplier. There is no standard definition of what the “2.0” changes, and the label is not tied to any published formulation or study. It is listed here for search and reference; for the underlying science, see the individual component pages and the KLOW entry.',
    mechanism:
      'Same component family as KLOW (GHK-Cu, BPC-157, TB-500, KPV). Any differences in the “2.0” version are concentration or ratio changes defined by the vendor, not a new mechanism.',
    researchAreas: ['Soft-tissue repair (preclinical)', 'Skin and collagen research', 'Inflammation research'],
    background: [
      'The “2.0” designation is a product label, not a specification. It signals a supplier revision of the KLOW blend — typically a change in concentration or component balance — rather than a different set of peptides or any new evidence.',
      'Because the composition is vendor-defined and unverified against any published formulation, KLOW 2.0 carries all the uncertainty of the original KLOW blend and then some. No controlled study has tested it, and none of its components is FDA-approved. This is a research reference only.',
    ],
    keyResearch: [
      'Vendor revision — a re-formulated KLOW, not a new peptide or a studied composition.',
      'No standard definition — the “2.0” label is not tied to any published specification.',
      'Same uncertainties as KLOW — multi-peptide stability and combined effects remain untested.',
      'Not FDA-approved — a research blend, not an approved product.',
    ],
    faqs: [
      { q: 'What is KLOW 2.0?', a: 'A vendor revision of the KLOW blend (the GHK-Cu / BPC-157 / TB-500 / KPV family), re-formulated at supplier-defined concentrations. The “2.0” label is not a published specification.' },
      { q: 'How is it different from KLOW?', a: 'It is marketed as a revised version — generally a concentration or ratio change — but there is no standard definition of the difference, and no study of either version as a blend.' },
      { q: 'Is it approved?', a: 'No — it is a research blend and not FDA-approved. This page is a research and educational reference.' },
    ],
    synthesisNotes:
      'A vendor revision of the KLOW mixture, so the same caveats apply and then some: the components are made separately, there is no combined synthesis or single purity number, and the “2.0” label is not tied to any published composition. Because the exact contents and ratios are supplier-defined and unverified, a certificate — if one exists — should assay each component individually and state what the vial actually contains.',
    storage:
      'Store lyophilized, frozen, and protected from light; after reconstitution keep refrigerated and use quickly. As with KLOW, the least stable component governs the whole blend.',
    handling:
      'Reconstitute gently and protect from light. Treat the composition as vendor-defined and unverified, and expect per-component assays rather than a single blended purity figure.',
  },
  {
    slug: 'tesamorelin-ipamorelin',
    name: 'Tesamorelin + Ipamorelin',
    aliases: ['Tesamorelin/Ipamorelin', 'Tesa Ipa'],
    components: ['tesamorelin', 'ipamorelin'],
    categories: ['growth-hormone'],
    shortDescription:
      'A GH-secretagogue pairing built on an FDA-approved GHRH analog (Tesamorelin) plus a selective secretagogue (Ipamorelin).',
    description:
      'A combination of Tesamorelin — a stabilized GHRH analog FDA-approved for HIV-associated lipodystrophy — with Ipamorelin, a selective ghrelin-receptor secretagogue. It applies the same two-receptor logic as the CJC-1295 + Ipamorelin pairing, but uses a GHRH analog that has cleared clinical trials and carries an approved indication. The blend itself is a research combination: Tesamorelin is approved as a single agent, not in combination with Ipamorelin, and the mixture has no dedicated trial.',
    mechanism:
      'Tesamorelin: GHRH-receptor agonism (stabilized against DPP-4) driving GH synthesis and release, with documented visceral-fat reduction. Ipamorelin: selective GHS-R1a agonism amplifying the GH pulse. Dual-pathway stimulation is studied for a larger pulse than either alone.',
    researchAreas: ['Growth-hormone secretagogue research', 'Visceral adiposity', 'GH pulse amplification'],
    background: [
      'This pairing is the “clinical-grade GHRH” version of the GHRH-plus-secretagogue stack. Tesamorelin is a GHRH analog with real trial data and an FDA approval for reducing visceral fat in HIV lipodystrophy; Ipamorelin adds a selective ghrelin-receptor signal on top. The two receptors are distinct, which is the basis for combining them.',
      'The approval belongs to Tesamorelin alone. There is no trial of the Tesamorelin + Ipamorelin combination, so the blend inherits Tesamorelin’s evidence only for Tesamorelin, and Ipamorelin remains an unapproved research peptide. This page is a research reference, not a protocol.',
    ],
    keyResearch: [
      'Approved GHRH component — Tesamorelin is FDA-approved (as a single agent) for HIV-associated lipodystrophy, unusual among secretagogue-blend components.',
      'Two-receptor design — GHRH (Tesamorelin) plus GHS-R (Ipamorelin) stimulation studied for a larger GH pulse.',
      'Blend is unstudied — the combination itself has no dedicated trial; the approval covers Tesamorelin alone.',
      'Ipamorelin not approved — the secretagogue component is a research peptide.',
    ],
    faqs: [
      { q: 'What is Tesamorelin + Ipamorelin?', a: 'A pairing of an FDA-approved GHRH analog (Tesamorelin) with a selective GH secretagogue (Ipamorelin), combining two receptor pathways to raise growth hormone.' },
      { q: 'Is the combination FDA-approved?', a: 'No. Tesamorelin alone is approved for HIV-associated lipodystrophy; the combination with Ipamorelin has not been studied or approved as a blend.' },
      { q: 'How does it compare to CJC-1295 + Ipamorelin?', a: 'Same two-receptor logic, but the GHRH component here (Tesamorelin) is a clinically approved, trial-backed analog rather than a research GHRH peptide.' },
      { q: 'Is it approved as a blend?', a: 'No — only Tesamorelin as a single agent. This page is a research and educational reference.' },
    ],
    synthesisNotes:
      'A physical mixture of two separately made peptides — Tesamorelin (a stabilized 44-residue GHRH analog) and Ipamorelin (a short pentapeptide secretagogue). Tesamorelin is the harder, longer synthesis of the two; the blend has no combined purity number, so a real certificate assays each peptide on its own and states the amount of each. Pooling a long and a short peptide in one solution also raises stability questions a single-peptide vial does not.',
    storage:
      'Store lyophilized, frozen, and protected from light; after reconstitution keep refrigerated and use within a short window. The longer GHRH analog is the more fragile component.',
    handling:
      'Reconstitute gently without vortexing. Read any certificate as two separate assays — identity, purity, and content for both the GHRH analog and the secretagogue — not one blended figure.',
  },

  // ─── Single-molecule additions ──────────────────────────────────────────
  {
    slug: 'slu-pp-332',
    name: 'SLU-PP-332',
    aliases: ['SLU PP 332'],
    categories: ['metabolic', 'mitochondrial'],
    shortDescription:
      'A synthetic small-molecule pan-ERR agonist studied as an “exercise mimetic” — not a peptide.',
    description:
      'SLU-PP-332 is a synthetic small molecule — not a peptide — that activates all three estrogen-related receptors (ERRα, ERRβ, ERRγ), the orphan nuclear receptors that control oxidative metabolism and mitochondrial biogenesis. It is studied as an “exercise mimetic”: in preclinical work it increased a type of muscle fiber and oxidative metabolism and reduced fat mass in mice without changes in food intake or activity. It is an early research compound with no human data and no approval.',
    mechanism:
      'Pan-ERR (ERRα/β/γ) agonism, upregulating the PGC-1α/ERR transcriptional program for mitochondrial biogenesis, fatty-acid oxidation, and oxidative muscle metabolism.',
    researchAreas: ['Mitochondrial biogenesis', 'Obesity (preclinical)', 'Exercise mimetic research', 'Oxidative metabolism'],
    background: [
      'SLU-PP-332 came out of medicinal-chemistry work (Burris and colleagues) to find a direct agonist of the estrogen-related receptors, which sit downstream of PGC-1α and govern how cells build mitochondria and burn fat. Activating that program pharmacologically is the idea behind an “exercise mimetic” — reproducing some transcriptional effects of endurance exercise without the exercise.',
      'In mouse studies the compound raised oxidative (fatigue-resistant) muscle fiber content and energy expenditure and reduced fat mass and diet-induced obesity. All of this is preclinical: there is no clinical trial, no safety data in humans, and it is a research chemical rather than a peptide or an approved drug.',
    ],
    keyResearch: [
      'Pan-ERR agonist — directly activates ERRα/β/γ, the receptors downstream of PGC-1α that drive mitochondrial and oxidative metabolism.',
      'Exercise-mimetic phenotype — increased oxidative muscle fiber and energy expenditure in mice.',
      'Fat-mass reduction — reduced diet-induced obesity in mice without changes in food intake.',
      'Small molecule, preclinical — not a peptide; no human data and not FDA-approved.',
    ],
    faqs: [
      { q: 'What is SLU-PP-332?', a: 'A synthetic small-molecule agonist of the estrogen-related receptors (ERRα/β/γ), studied as an exercise mimetic that boosts oxidative metabolism in preclinical models. It is not a peptide.' },
      { q: 'Why is it called an exercise mimetic?', a: 'It activates the PGC-1α/ERR transcriptional program that endurance exercise normally engages — mitochondrial biogenesis and fat oxidation — pharmacologically rather than through exercise.' },
      { q: 'Is there human data?', a: 'No. The published work is in mice; there is no clinical trial or human safety data.' },
      { q: 'Is it approved?', a: 'No — it is an early research compound, not FDA-approved. This page is a research and educational reference.' },
    ],
    syntheticFeatures: ['Small molecule'],
    storage:
      'As a small molecule rather than a peptide, store per the compound’s own stability — typically cool, dry, and light-protected; reconstitution depends on its solvent, not on peptide practice.',
    handling:
      'Handle by organic-chemistry practice: dissolve in the appropriate solvent, and verify identity and purity by HPLC with NMR or mass spectrometry rather than a peptide-style certificate.',
  },
  {
    slug: 'dermorphin',
    name: 'Dermorphin',
    aliases: ['[D-Ala2]-dermorphin'],
    categories: ['cognitive'],
    shortDescription:
      'A potent, highly selective μ-opioid heptapeptide from amphibian skin — a research tool containing a D-amino acid.',
    description:
      'Dermorphin is a naturally occurring heptapeptide first isolated from the skin of South American Phyllomedusa frogs. It is a potent and highly selective agonist at the μ-opioid receptor, several times more potent than morphine by weight in animal assays, and it is notable biochemically for containing a D-amino acid (D-alanine at position 2) — one of the few vertebrate peptides to do so, which is what protects it from rapid enzymatic breakdown. It is used as a pharmacological research tool; it is a controlled-interest opioid compound and is not an approved medicine.',
    mechanism:
      'High-affinity, selective μ-opioid-receptor agonism. The D-Ala2 residue and C-terminal amide confer resistance to peptidases, extending activity relative to all-L opioid peptides.',
    researchAreas: ['Opioid-receptor pharmacology', 'Analgesia research', 'Peptide stability (D-amino acids)'],
    background: [
      'Dermorphin is one of the classic examples of a vertebrate peptide that breaks the all-L rule: its second residue is D-alanine, incorporated post-translationally. That single stereochemical change makes the peptide resistant to the enzymes that would otherwise clear an opioid peptide quickly, and it is a textbook case for why D-amino acids matter in peptide design.',
      'Pharmacologically it is a potent, selective μ-opioid agonist and is studied as a probe of opioid-receptor function and of peptide analgesia. Because it is a strong opioid, it is a research reagent rather than a wellness compound, and it has no approved therapeutic use. This page is a research and educational reference only.',
    ],
    keyResearch: [
      'Selective μ-opioid agonist — potent and highly μ-selective in receptor and analgesia assays.',
      'Contains a D-amino acid — D-Ala2 is a rare natural D-residue that confers peptidase resistance.',
      'Research probe — used to study opioid-receptor pharmacology and peptide stability, not as a therapeutic.',
      'Not approved — a controlled-interest research opioid with no approved medical use.',
    ],
    faqs: [
      { q: 'What is dermorphin?', a: 'A heptapeptide from amphibian skin that is a potent, selective μ-opioid-receptor agonist, used as a research tool. It contains a rare D-amino acid (D-Ala2).' },
      { q: 'Why does the D-amino acid matter?', a: 'The D-alanine at position 2 resists enzymatic breakdown, which both extends the peptide’s activity and makes it a classic example of D-amino-acid stabilization in peptide design.' },
      { q: 'Is it used clinically?', a: 'No — it is a potent opioid studied as a research reagent, with no approved therapeutic use.' },
      { q: 'Is it approved?', a: 'No. This page is a research and educational reference, not medical advice.' },
    ],
    pubchemCid: 5485199,
    molecularWeight: 802.89,
    molecularFormula: 'C40H50N8O10',
    syntheticFeatures: ['D-amino acid', 'C-terminal amide'],
    storage:
      'Store lyophilized, frozen, and protected from light; keep reconstituted peptide refrigerated and use within a short window. As a potent opioid research reagent, it also warrants controlled, labeled, restricted-access storage.',
    handling:
      'Handle as a high-potency compound with appropriate PPE, and verify the D-Ala2 configuration by analysis — an all-L impurity is a different, less stable molecule than dermorphin.',
  },
  {
    slug: 'pnc-27',
    name: 'PNC-27',
    pubchemCid: 16201774,
    molecularFormula: 'C188H293N53O44S',
    molecularWeight: 4032,
    aliases: ['PNC27'],
    categories: ['longevity'],
    shortDescription:
      'A p53-derived membrane-targeting peptide studied for selective necrosis of cancer cells in preclinical models.',
    description:
      'PNC-27 is a designed peptide that joins a fragment of the p53 protein (the region that binds HDM-2) to a membrane-residency peptide that anchors it in the cell membrane. In preclinical studies it is reported to induce necrosis selectively in cancer cells — which display HDM-2 at the membrane — while sparing normal cells, by forming membrane pores rather than acting through the classic p53 transcriptional pathway. It is an early anticancer research peptide with no clinical data and no approval.',
    mechanism:
      'The p53 (12–26) HDM-2-binding domain, fused to a membrane-penetrating sequence, targets membrane-expressed HDM-2 on cancer cells and induces transmembrane pore formation and necrosis; proposed to spare normal cells that lack membrane HDM-2.',
    researchAreas: ['Oncology (preclinical)', 'p53/HDM-2 biology', 'Membrane-targeting peptides'],
    background: [
      'PNC-27 comes from the idea that the p53–HDM-2 interaction can be turned into a selective cancer-cell toxin. The peptide carries the p53 segment that binds HDM-2, attached to a “membrane-residency” peptide that lodges it in the plasma membrane. Cancer cells that present HDM-2 at their surface are reported to be killed by membrane-pore formation and necrosis, a mechanism distinct from p53’s usual role as a transcription factor.',
      'The published work is laboratory and preclinical — cultured cancer cells and animal models — and the selectivity and mechanism remain areas of active study and debate. There is no clinical trial and no approval; PNC-27 is a research compound, and this page is a research and educational reference.',
    ],
    keyResearch: [
      'p53-derived design — uses the p53 HDM-2-binding domain fused to a membrane-anchoring peptide.',
      'Membrane-pore necrosis — reported to kill cancer cells by pore formation, not the p53 transcriptional pathway.',
      'Proposed selectivity — targets membrane HDM-2 said to be present on cancer but not normal cells (still under study).',
      'Preclinical only — no clinical data; not FDA-approved.',
    ],
    faqs: [
      { q: 'What is PNC-27?', a: 'A designed peptide combining a p53 fragment with a membrane-targeting sequence, studied for inducing necrosis in cancer cells in preclinical models.' },
      { q: 'How is it proposed to work?', a: 'By anchoring the p53 HDM-2-binding domain in the cell membrane and targeting membrane-expressed HDM-2 on cancer cells, causing pore formation and necrosis rather than acting through p53 transcription.' },
      { q: 'Is there clinical evidence?', a: 'No — the evidence is cell-culture and animal-model work; its selectivity and mechanism are still under study. There is no clinical trial.' },
      { q: 'Is it approved?', a: 'No. This page is a research and educational reference, not medical advice.' },
    ],
    storage:
      'Store lyophilized, frozen, and protected from light; keep reconstituted peptide cold and use quickly. A long, partly hydrophobic peptide is prone to aggregation in solution.',
    handling:
      'Reconstitute gently; the hydrophobic membrane-residency segment can make full dissolution difficult, and a certificate should confirm the full-length construct, not just the p53 fragment.',
  },
  {
    slug: 'pe-22-28',
    name: 'PE 22-28',
    pubchemCid: 165437303,
    molecularFormula: 'C35H55N11O9',
    molecularWeight: 773.9,
    aliases: ['PE22-28', 'spadin analog'],
    categories: ['cognitive'],
    shortDescription:
      'A short spadin-derived peptide that blocks the TREK-1 potassium channel, studied as a fast-acting antidepressant and neuroprotective tool.',
    description:
      'PE 22-28 is a seven-residue peptide derived from spadin, the natural fragment of the sortilin propeptide that blocks the TREK-1 (TWIK-related potassium) channel. TREK-1 blockade is studied as a mechanism for rapid antidepressant action and for neuroprotection, and PE 22-28 was developed as a shortened, more stable spadin analog to probe that pathway. It is a preclinical research peptide with no human data and no approval.',
    mechanism:
      'Blockade of the TREK-1 background potassium channel, which modulates serotonergic neuron excitability; TREK-1 inhibition is associated with antidepressant-like effects and neuroprotection in animal models.',
    researchAreas: ['Depression models', 'TREK-1 channel pharmacology', 'Neuroprotection (stroke models)'],
    background: [
      'Spadin was identified as an endogenous peptide that blocks TREK-1, a potassium channel whose activity restrains serotonergic signaling. Blocking it produced fast antidepressant-like effects in mice, which made the pathway interesting as an alternative to monoamine-reuptake drugs. PE 22-28 is a short, optimized fragment of spadin designed to keep that TREK-1 activity in a more stable, drug-like peptide.',
      'Research on PE 22-28 spans antidepressant models and, separately, neuroprotection in ischemic (stroke) models where TREK-1 modulation is relevant. The work is preclinical; there is no clinical trial, no human safety data, and no approval. This page is a research and educational reference.',
    ],
    keyResearch: [
      'TREK-1 blocker — a spadin-derived peptide that inhibits the TREK-1 potassium channel.',
      'Fast antidepressant mechanism — TREK-1 blockade produces rapid antidepressant-like effects in animal models.',
      'Neuroprotection — studied in ischemic/stroke models alongside its mood effects.',
      'Preclinical — no human data; not FDA-approved.',
    ],
    faqs: [
      { q: 'What is PE 22-28?', a: 'A short peptide derived from spadin that blocks the TREK-1 potassium channel, studied as a fast-acting antidepressant and neuroprotective agent in preclinical models.' },
      { q: 'How does it relate to spadin?', a: 'It is a shortened, stabilized fragment of spadin designed to retain spadin’s TREK-1-blocking activity in a more drug-like peptide.' },
      { q: 'Is there human evidence?', a: 'No — the research is in animal models. There is no clinical trial or human safety data.' },
      { q: 'Is it approved?', a: 'No. This page is a research and educational reference, not medical advice.' },
    ],
    storage:
      'Store lyophilized, frozen, and protected from light; refrigerate reconstituted peptide and use within a short window. A short peptide in solution degrades faster than its lyophilized form.',
    handling:
      'Reconstitute gently without vortexing. With a seven-residue sequence, confirm identity by mass spectrometry — short peptides are easy to make incorrectly and easy to mislabel.',
  },
  {
    slug: 'p21',
    name: 'P21 (P021)',
    aliases: ['P021', 'P-21', 'CNTF-derived peptide'],
    categories: ['cognitive'],
    shortDescription:
      'A CNTF-derived peptidergic compound with an adamantane group, studied as a neurogenic, BDNF-enhancing agent in Alzheimer’s models.',
    description:
      'P21 (also written P021) is a small peptidergic compound derived from a biologically active region of ciliary neurotrophic factor (CNTF), modified with an adamantane moiety to improve stability and brain penetration. It is studied for enhancing neurogenesis and BDNF signaling and for reducing tau pathology in preclinical Alzheimer’s-disease and neurodegeneration models. It is a research compound with no clinical data and no approval.',
    mechanism:
      'Derived from a CNTF peptide region; reported to antagonize the neurogenesis-inhibitor pathway and increase BDNF and neurotrophic signaling, with downstream reductions in tau hyperphosphorylation in animal models. The adamantane modification supports metabolic stability and CNS exposure.',
    researchAreas: ['Alzheimer’s disease models', 'Neurogenesis', 'BDNF signaling', 'Tau pathology'],
    background: [
      'P021 came from efforts to capture the neurotrophic activity of ciliary neurotrophic factor in a small, stable molecule. By taking an active CNTF-derived peptide and attaching an adamantane group, researchers aimed for a compound that resists breakdown and reaches the brain while promoting new neuron formation and BDNF expression.',
      'In transgenic and aging rodent models it has been reported to increase neurogenesis, raise BDNF, and lower tau pathology and cognitive deficits. This is preclinical neuroscience research; there is no clinical trial, no human data, and no approval. This page is a research and educational reference.',
    ],
    keyResearch: [
      'CNTF-derived — built from an active region of ciliary neurotrophic factor, with an adamantane modification for stability and brain penetration.',
      'Neurogenic and BDNF-enhancing — reported to promote neurogenesis and increase BDNF in animal models.',
      'Tau reduction — associated with reduced tau hyperphosphorylation in Alzheimer’s-model rodents.',
      'Preclinical — no human data; not FDA-approved.',
    ],
    faqs: [
      { q: 'What is P21 / P021?', a: 'A CNTF-derived peptidergic compound with an adamantane group, studied for enhancing neurogenesis and BDNF signaling and reducing tau pathology in preclinical Alzheimer’s models.' },
      { q: 'What is it studied for?', a: 'Neurogenesis, BDNF/neurotrophic signaling, and reduction of tau pathology and cognitive deficits in rodent models of neurodegeneration.' },
      { q: 'Is there human evidence?', a: 'No — the published work is in animal models. There is no clinical trial or human safety data.' },
      { q: 'Is it approved?', a: 'No. This page is a research and educational reference, not medical advice.' },
    ],
    storage:
      'Store lyophilized, frozen, and protected from light; refrigerate reconstituted material for short-term use. General peptide-storage guidance applies to the peptide portion.',
    handling:
      'Reconstitute gently. Confirm the adamantane conjugation by analysis — characterizing only the peptide portion does not establish that the active adamantane-bearing compound is present.',
  },
  {
    slug: 'adamax',
    name: 'Adamax',
    aliases: ['Adamax peptide'],
    categories: ['cognitive'],
    shortDescription:
      'A Semax-family nootropic analog marketed for cognitive research; peer-reviewed data are limited.',
    description:
      'Adamax is marketed as a nootropic peptide analog in the Semax family — Semax being the ACTH(4–7) / Pro-Gly-Pro-derived heptapeptide studied in Russia for cognitive and neuroprotective effects. Adamax is presented as a modified, adamantane-associated analog intended to extend that activity, but it has little peer-reviewed characterization: its sequence, pharmacology, and effects are not well documented in the public literature. It is a research compound and is not FDA-approved. Published evidence is thin — treat the marketing claims with corresponding caution.',
    mechanism:
      'Presented as a Semax-family analog, so proposed to act like Semax on BDNF/neurotrophic and melanocortin-related pathways — but Adamax’s own mechanism is not established in peer-reviewed work.',
    researchAreas: ['Nootropic research', 'Neuroprotection (claimed)', 'Semax analogs'],
    background: [
      'Semax is a well-characterized Russian nootropic derived from a fragment of ACTH; it is studied for cognition, attention, and neuroprotection and is profiled separately in this catalog. Adamax is sold as a next-generation analog in that family, with claims of longer or stronger activity.',
      'Unlike Semax, Adamax has essentially no independent peer-reviewed literature establishing its structure, pharmacokinetics, or effects. For a research reference the honest position is that it is an obscure, under-documented analog: of interest for completeness and search, but not backed by the kind of evidence Semax has. It is not FDA-approved. This page is a research and educational reference.',
    ],
    keyResearch: [
      'Semax-family analog — marketed as a modified version of the ACTH-derived nootropic Semax.',
      'Limited documentation — little peer-reviewed data on its sequence, pharmacology, or effects.',
      'Claims outrun evidence — marketed activity is not established in independent research.',
      'Not FDA-approved — an under-characterized research compound.',
    ],
    faqs: [
      { q: 'What is Adamax?', a: 'A nootropic peptide marketed as a Semax-family analog. Unlike Semax, it has little peer-reviewed characterization of its structure or effects.' },
      { q: 'How does it relate to Semax?', a: 'It is presented as a modified analog of Semax, the ACTH(4–7)-derived nootropic, but its own pharmacology is not established in independent research.' },
      { q: 'Is there good evidence for it?', a: 'No — published evidence is thin. Semax is well studied; Adamax is not, and its marketing claims should be treated with caution.' },
      { q: 'Is it approved?', a: 'No. This page is a research and educational reference, not medical advice.' },
    ],
    synthesisNotes:
      'Adamax’s exact structure is not documented in the public literature, so there is no verifiable synthesis route and no published identity standard to check a lot against. That is itself the key point: without a disclosed sequence or modification, a certificate of analysis cannot be meaningfully interpreted, and vendor material should be treated with corresponding caution. For a characterized comparison, see the Semax entry.',
    storage:
      'As a presumed short peptide, treat like other nootropic peptides — store lyophilized, frozen, and protected from light, and keep reconstituted material refrigerated for short-term use. Guidance is general because the compound is not well characterized.',
    handling:
      'Handle conservatively and verify what you actually have: with no public structure, independent mass spectrometry is the only way to know whether vendor material matches the label.',
  },
  {
    slug: 'cortagen',
    name: 'Cortagen',
    pubchemCid: 18439621,
    molecularFormula: 'C17H26N4O9',
    molecularWeight: 430.4,
    aliases: ['Ala-Glu-Asp-Pro', 'AEDP'],
    categories: ['bioregulator'],
    shortDescription:
      'A Khavinson short peptide bioregulator (Ala-Glu-Asp-Pro) studied for cerebral-cortex and peripheral-nerve regeneration.',
    description:
      'Cortagen is one of the Khavinson short-peptide bioregulators — a synthetic tetrapeptide, Ala-Glu-Asp-Pro, developed in Russia and associated with the cerebral cortex and nervous tissue. Like the other bioregulators in this family, it is proposed to act as a tissue-specific, gene-regulatory signal, and it has been studied in Russian research for peripheral-nerve repair and CNS function. It is a research peptide, and its evidence base is largely from one research school and is not FDA-approved.',
    mechanism:
      'Proposed tissue-specific gene-regulatory activity (the Khavinson bioregulator hypothesis): short peptides binding DNA/chromatin to modulate expression in cortical and neural tissue. Mechanism is hypothesized more than proven in independent work.',
    researchAreas: ['Peripheral-nerve regeneration', 'Cerebral-cortex function', 'Peptide bioregulator research'],
    background: [
      'Cortagen belongs to the family of short peptide bioregulators developed by Khavinson and colleagues, each linked to a particular tissue — Cortagen to the cerebral cortex and nervous system. The governing idea is that very short peptides act as regulatory signals that normalize gene expression and function in their target tissue, and this catalog profiles several members (Cartalax, Pinealon, Cerluten, and others) on the same premise.',
      'Research on Cortagen, mainly from Russian groups, has examined peripheral-nerve regeneration and cortical function. As with the family generally, independent replication is limited and the mechanism remains a hypothesis rather than an established pathway. It is a research compound and is not FDA-approved; this page is a research and educational reference.',
    ],
    keyResearch: [
      'Cortex bioregulator — a Khavinson tetrapeptide (Ala-Glu-Asp-Pro) associated with the cerebral cortex and nervous tissue.',
      'Nerve-regeneration research — studied in peripheral-nerve-repair models.',
      'Gene-regulatory hypothesis — proposed to act as a tissue-specific regulator, like the rest of the bioregulator family.',
      'Limited independent evidence — mainly single-school research; not FDA-approved.',
    ],
    faqs: [
      { q: 'What is Cortagen?', a: 'A Khavinson short-peptide bioregulator (Ala-Glu-Asp-Pro) associated with the cerebral cortex and nervous tissue, studied for nerve regeneration and cortical function.' },
      { q: 'How is it thought to work?', a: 'Through the bioregulator hypothesis — short peptides acting as tissue-specific, gene-regulatory signals. The mechanism is hypothesized more than independently proven.' },
      { q: 'How strong is the evidence?', a: 'Limited and largely from one research tradition, with little independent replication. Treat it as an early research compound.' },
      { q: 'Is it approved?', a: 'No — it is a research peptide, not FDA-approved. This page is a research and educational reference.' },
    ],
    sequence: 'AEDP',
    storage:
      'Store lyophilized, frozen, and protected from light; refrigerate reconstituted peptide for short-term use. A tetrapeptide is physically simple but still degrades in solution over time.',
    handling:
      'Reconstitute gently. Because a 4-mer is trivial to produce under any label, the meaningful check is identity — mass spectrometry confirming the exact Ala-Glu-Asp-Pro sequence.',
  },
  {
    slug: 'thymulin',
    name: 'Thymulin',
    aliases: ['FTS', 'Serum thymic factor', 'Facteur thymique sérique', 'Zinc-thymulin'],
    categories: ['immune'],
    shortDescription:
      'A zinc-dependent thymic nonapeptide (serum thymic factor) that regulates T-cell differentiation.',
    description:
      'Thymulin is a thymic nonapeptide — historically called serum thymic factor (FTS, facteur thymique sérique) — that is biologically active only when bound to zinc. Secreted by thymic epithelial cells, it is involved in T-lymphocyte differentiation and immune regulation, and its activity falls with age and with zinc deficiency. It has been studied as an immunomodulatory and anti-inflammatory research peptide. It is not FDA-approved.',
    mechanism:
      'Zinc-dependent nonapeptide hormone of thymic epithelial origin; promotes T-cell differentiation and modulates cytokine signaling. The zinc ion is required to fold the peptide into its active conformation.',
    researchAreas: ['T-cell differentiation', 'Immunomodulation', 'Neuroimmunology / anti-inflammatory research'],
    background: [
      'Thymulin is one of the classic thymic hormones, identified as the zinc-requiring serum thymic factor. Its defining feature is that the peptide itself is inactive until a zinc ion binds and locks it into the right shape — which ties its biological activity directly to zinc status, and is why aging and zinc deficiency, both of which lower active thymulin, are part of its research story.',
      'It has been studied for its role in maturing T cells and, more recently, for anti-inflammatory and neuroimmune effects in animal models. It sits alongside the other thymic peptides in this catalog (thymalin, thymosin alpha-1, thymosin β4) as a tool for immune research. It is a research compound and is not FDA-approved; this page is a research and educational reference.',
    ],
    keyResearch: [
      'Zinc-dependent activity — the nonapeptide is biologically active only when bound to zinc, tying its function to zinc status.',
      'T-cell differentiation — a thymic-epithelial hormone involved in maturing T lymphocytes.',
      'Declines with age — active thymulin falls with thymic involution and zinc deficiency.',
      'Anti-inflammatory research — studied for immunomodulatory and neuroimmune effects in models; not FDA-approved.',
    ],
    faqs: [
      { q: 'What is thymulin?', a: 'A zinc-dependent thymic nonapeptide (serum thymic factor) secreted by thymic epithelial cells that regulates T-cell differentiation and immune function.' },
      { q: 'Why does zinc matter for it?', a: 'Thymulin is only active when bound to zinc, which folds it into its functional shape — so its activity tracks zinc status and falls in zinc deficiency.' },
      { q: 'How does it relate to the other thymic peptides?', a: 'It is one of several thymic immune peptides in this catalog, alongside thymalin, thymosin alpha-1, and thymosin β4, each studied as an immune-research tool.' },
      { q: 'Is it approved?', a: 'No — it is a research peptide, not FDA-approved. This page is a research and educational reference.' },
    ],
    sequence: 'EAKSQGGSN (N-terminal pyroglutamate, zinc-free peptide)',
    molecularWeight: 858.9,
    molecularFormula: 'C33H54N12O15',
    cas: '63958-90-7',
    pubchemCid: 3085284,
    storage:
      'Store lyophilized, frozen, and protected from light; keep reconstituted peptide refrigerated for short-term use. Because activity depends on zinc coordination, a correctly stored peptide can still be biologically inactive without zinc.',
    handling:
      'Reconstitute gently. Note that a certificate of analysis confirms the nonapeptide’s sequence and purity but not the presence of the active zinc-bound form — the two are separate questions for thymulin.',
  },
  {
    slug: 'hmg',
    name: 'HMG (Menotropin)',
    aliases: ['Human menopausal gonadotropin', 'Menotropin', 'hMG'],
    categories: ['reproductive'],
    shortDescription:
      'Human menopausal gonadotropin — a purified FSH + LH gonadotropin preparation used clinically for ovulation induction and assisted reproduction.',
    description:
      'HMG (human menopausal gonadotropin, menotropin) is a biologic preparation of the gonadotropins FSH and LH, purified from the urine of postmenopausal women, in which both follicle-stimulating and luteinizing-hormone activity are present together. It is a long-established, FDA-approved class of fertility medicine used to stimulate the ovaries for ovulation induction and in assisted-reproduction (IVF) protocols, and to support spermatogenesis in some male-infertility settings. Unlike the synthetic peptides in this catalog, HMG is a glycoprotein-hormone mixture, not a solid-phase peptide.',
    mechanism:
      'Combined FSH and LH receptor agonism: FSH drives ovarian follicular growth, LH supports steroidogenesis and, with hCG, final maturation. In men, FSH plus LH activity supports testicular function and sperm production.',
    researchAreas: ['Ovulation induction', 'Assisted reproduction (IVF)', 'Male hypogonadotropic infertility'],
    background: [
      'HMG is one of the oldest gonadotropin therapies, extracted and purified from postmenopausal urine, which is naturally rich in FSH and LH. Its value is that it delivers both activities at once — follicular stimulation and luteinizing support — which is why it has long been used to drive controlled ovarian stimulation in fertility care.',
      'It is a biologic glycoprotein mixture rather than a defined synthetic peptide, and purified and recombinant gonadotropins (recombinant FSH, for example) are the modern refinements of the same idea. It sits in this catalog alongside the other reproductive-axis entries (hCG, FSH, gonadorelin). HMG is an approved medicine used under clinical supervision; this page is a research and educational reference, not medical advice.',
    ],
    keyResearch: [
      'FSH + LH together — a purified gonadotropin preparation delivering both activities in one product.',
      'Ovulation induction / IVF — a mainstay of controlled ovarian stimulation in assisted reproduction.',
      'Urine-derived biologic — purified from postmenopausal urine; a glycoprotein mixture, not a synthetic peptide.',
      'FDA-approved class — an established fertility medicine, used clinically (unlike most research peptides here).',
    ],
    faqs: [
      { q: 'What is HMG?', a: 'Human menopausal gonadotropin (menotropin) — a purified preparation of FSH and LH from postmenopausal urine, used clinically to stimulate the ovaries for fertility treatment.' },
      { q: 'How is it different from the peptides in this catalog?', a: 'HMG is a biologic glycoprotein-hormone mixture, not a synthetic solid-phase peptide, and it is an FDA-approved medicine rather than a research compound.' },
      { q: 'What is it used for?', a: 'Ovulation induction and assisted-reproduction (IVF) protocols, and some male-infertility settings — always under clinical supervision.' },
      { q: 'Is it approved?', a: 'Yes — menotropins are an approved class of fertility medicine. This page is a research and educational reference, not medical advice.' },
    ],
    fdaApproved: true,
    syntheticFeatures: ['Glycosylated'],
    synthesisNotes:
      'Not a synthetic peptide. HMG is a biologic purified from the urine of postmenopausal women, containing the glycoprotein hormones FSH and LH. There is no solid-phase synthesis — identity and potency are set by bioassay or immunoassay of FSH and LH activity, not by a peptide certificate, and "purity" means removing other urinary proteins. Recombinant FSH is the modern, more defined alternative to the extracted product.',
    storage:
      'Supplied and stored as a lyophilized biologic under refrigeration; reconstituted gonadotropin is used promptly. Follow the approved product’s labeling — this is a clinical medicine, not a research reagent.',
    handling:
      'Handle as a glycoprotein biologic: heat- and agitation-sensitive, reconstituted gently. Its quality is measured as gonadotropin activity and freedom from other urinary proteins, not as a solid-phase synthesis spec.',
  },

  // ─── Variant / related-form additions ───────────────────────────────────
  {
    slug: 'peg-mgf',
    name: 'PEG-MGF',
    aliases: ['Pegylated MGF', 'PEG Mechano Growth Factor', 'PEG-IGF-1Ec'],
    categories: ['growth-hormone'],
    shortDescription:
      'A pegylated form of Mechano Growth Factor (MGF) designed for a longer half-life than the native IGF-1Ec splice peptide.',
    description:
      'PEG-MGF is Mechano Growth Factor — the IGF-1Ec splice variant released by mechanically loaded muscle — with a polyethylene-glycol (PEG) chain attached to extend its short half-life. Native MGF is cleared very quickly, so pegylation is used in research settings to keep the peptide in circulation long enough to study its proposed role in activating muscle satellite cells and local repair. It is a research compound, profiled here as the long-acting form of MGF; see the MGF entry for the underlying biology. It is not FDA-approved.',
    mechanism:
      'Same MGF signal — satellite-cell activation and local muscle repair via the E-domain of the IGF-1Ec splice variant — with a PEG chain that slows renal clearance and proteolysis to extend circulating half-life.',
    researchAreas: ['Muscle repair and hypertrophy (preclinical)', 'Satellite-cell activation', 'Peptide half-life engineering'],
    background: [
      'MGF is the locally acting splice variant of IGF-1 that muscle produces in response to mechanical load; its distinctive E-domain is thought to activate the satellite cells that repair and grow muscle. Its practical problem as a research tool is speed of clearance — native MGF disappears from circulation almost immediately.',
      'Pegylation is the standard fix: attaching a PEG chain shields the peptide and slows its removal, giving a longer-lived version for study. PEG-MGF is that long-acting form. The biology it is probing is MGF’s, and the evidence is preclinical; it is not FDA-approved. This page is a research and educational reference.',
    ],
    keyResearch: [
      'Long-acting MGF — pegylation extends the very short half-life of native MGF for research use.',
      'Satellite-cell signal — carries the same IGF-1Ec E-domain activity proposed to drive local muscle repair.',
      'Half-life engineering — a textbook use of PEG to stabilize a rapidly cleared peptide.',
      'Preclinical — not FDA-approved; see the MGF entry for the base biology.',
    ],
    faqs: [
      { q: 'What is PEG-MGF?', a: 'Mechano Growth Factor (the IGF-1Ec splice peptide) with a PEG chain attached to extend its otherwise very short half-life for research use.' },
      { q: 'Why pegylate MGF?', a: 'Native MGF is cleared almost immediately; the PEG chain slows clearance and proteolysis so the peptide stays in circulation long enough to study.' },
      { q: 'How is it different from MGF?', a: 'Same signaling peptide and proposed biology — the difference is the pegylation that makes PEG-MGF longer-acting. See the MGF entry for the base science.' },
      { q: 'Is it approved?', a: 'No — it is a research compound, not FDA-approved. This page is a research and educational reference.' },
    ],
    storage:
      'Store lyophilized, frozen, and protected from light; keep reconstituted peptide cold and use within a short window. The PEG conjugate is sensitive to the same heat and agitation stresses as the underlying peptide.',
    handling:
      'Reconstitute gently without vortexing. Identity work should characterize the PEG conjugate — attachment site and PEG size — not just the MGF peptide backbone.',
  },
  {
    slug: 'ghk',
    unlisted: true, // copper-free parent; GHK-Cu is the listed form
    name: 'GHK',
    aliases: ['Gly-His-Lys', 'copper-free GHK', 'GHK tripeptide'],
    categories: ['cosmetic', 'healing-repair'],
    shortDescription:
      'The copper-free human tripeptide Gly-His-Lys — the parent of GHK-Cu, which avidly binds copper to form the active complex.',
    description:
      'GHK is the naturally occurring human tripeptide glycyl-L-histidyl-L-lysine (Gly-His-Lys), present in plasma and declining with age. It has a very high affinity for copper(II), and most of its studied biology — collagen and extracellular-matrix synthesis, wound signaling, antioxidant and gene-regulatory effects — is attributed to the copper complex GHK-Cu, profiled separately in this catalog. GHK is listed here as the copper-free parent peptide; in solution it readily picks up available copper to form GHK-Cu. It is a research and cosmetic-ingredient compound and is not an FDA-approved drug.',
    mechanism:
      'As the free tripeptide, GHK is a high-affinity copper(II) chelator; the resulting GHK-Cu complex is the form associated with collagen/matrix gene regulation, tissue-remodeling signals, and antioxidant activity.',
    researchAreas: ['Skin and collagen research', 'Wound healing', 'Copper homeostasis', 'Gene-regulatory peptide research'],
    background: [
      'GHK was first isolated from human plasma and noted for its ability to carry copper. The peptide and its copper complex are closely linked in the literature: GHK binds copper so readily that under most conditions the active species studied is GHK-Cu, and the two names are often used loosely for the same system.',
      'Listing GHK separately matters for precision — the copper-free peptide and the copper complex are not identical, and a product sold as “GHK” versus “GHK-Cu” differs in whether the copper is already coordinated. For the collagen, skin, and gene-regulatory biology, see the GHK-Cu entry. GHK is a research and cosmetic compound, not an FDA-approved therapeutic; this page is a research and educational reference.',
    ],
    keyResearch: [
      'Copper-free parent — the Gly-His-Lys tripeptide that forms GHK-Cu on binding copper(II).',
      'High copper affinity — readily chelates available copper, so the studied active form is usually the complex.',
      'Plasma peptide that declines with age — the basis for its interest in skin and repair research.',
      'See GHK-Cu — most mechanistic and cosmetic evidence is reported for the copper complex; not FDA-approved.',
    ],
    faqs: [
      { q: 'What is GHK?', a: 'The copper-free human tripeptide Gly-His-Lys. It binds copper avidly to form GHK-Cu, the complex that carries most of the studied skin and collagen biology.' },
      { q: 'How is GHK different from GHK-Cu?', a: 'GHK is the free peptide; GHK-Cu is the same peptide with a copper(II) ion coordinated. GHK readily picks up copper in solution, but the two are not identical forms.' },
      { q: 'Which form is studied?', a: 'Most mechanistic and cosmetic research reports the copper complex, GHK-Cu — see that entry for collagen, matrix, and antioxidant effects.' },
      { q: 'Is it approved?', a: 'No — it is a research and cosmetic-ingredient compound, not an FDA-approved drug. This page is a research and educational reference.' },
    ],
    sequence: 'GHK',
    pubchemCid: 73587,
    molecularWeight: 340.4,
    molecularFormula: 'C14H24N6O4',
    storage:
      'Store lyophilized, frozen, and protected from light; refrigerate reconstituted peptide for short-term use. Copper-free GHK readily picks up available copper, so container and conditions affect which species you end up with.',
    handling:
      'Reconstitute gently and protect from light. The key check is whether the material is the free peptide or the GHK-Cu complex — an assay should state copper content.',
  },
  {
    slug: 'desmopressin',
    unlisted: true,
    name: 'Desmopressin',
    categories: ['peptide-hormone'],
    shortDescription: 'Desmopressin is a vasopressin analogue with relative selectivity for V2 receptors.',
    description: 'Desmopressin is a vasopressin analogue with relative selectivity for V2 receptors. Researchers study both renal water retention and release of von Willebrand factor from endothelial cells.',
    mechanism: 'V2 receptor signaling in the collecting duct promotes movement of aquaporin-2 channels to the cell surface. This increases water reabsorption. Endothelial responses account for the separate interest in hemostasis.',
    background: ['A change in urine concentration measures antidiuretic activity. Bleeding studies instead examine factors such as von Willebrand factor release and clinical blood loss.'],
    researchAreas: ['Vasopressin signaling', 'Water balance'],
    keyResearch: [
      'Separate kidney endpoints from bleeding outcomes. Product labels and safety findings depend on formulation.',
      'Selected review — Desmopressin (DDAVP): indications and practicalities. PMID 42896092',
      'US product record — desmopressin acetate (NDA019955). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1069.2,
    molecularFormula: 'C46H64N14O12S2',
    pubchemCid: 5311065,
    fdaApproved: true,
  },
  {
    slug: 'terlipressin',
    unlisted: true,
    name: 'Terlipressin',
    categories: ['peptide-hormone'],
    shortDescription: 'Terlipressin is a vasopressin analogue that releases lysine vasopressin.',
    description: 'Terlipressin is a vasopressin analogue that releases lysine vasopressin. Research in hepatorenal syndrome examines how vascular changes affect kidney function.',
    mechanism: 'Vasopressin V1 receptor activation contracts vascular smooth muscle. Constriction in the splanchnic circulation can change effective arterial blood volume and renal perfusion.',
    background: ['A fall in serum creatinine can meet a kidney response endpoint even when the study finds no survival difference. Interpret these outcomes separately and review respiratory adverse events.'],
    researchAreas: ['Vasopressin signaling', 'Hepatorenal syndrome'],
    keyResearch: [
      'Reversal of hepatorenal syndrome and survival are different outcomes. Check respiratory safety findings alongside kidney endpoints.',
      'Selected review — The current applications and future directions of terlipressin. PMID 40178480',
      'US product record — terlipressin acetate (NDA022231). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1227.4,
    molecularFormula: 'C52H74N16O15S2',
    pubchemCid: 72081,
    fdaApproved: true,
  },
  {
    slug: 'octreotide',
    unlisted: true,
    name: 'Octreotide',
    categories: ['peptide-hormone'],
    shortDescription: 'Octreotide is a cyclic somatostatin analogue.',
    description: 'Octreotide is a cyclic somatostatin analogue. Its activity at somatostatin receptors can suppress hormone secretion. Research populations include people with acromegaly and neuroendocrine tumors.',
    mechanism: 'Octreotide binds somatostatin receptors, particularly SSTR2. Signaling through these receptors inhibits secretion of growth hormone and several gastrointestinal hormones.',
    background: ['Hormonal symptoms may improve without a measurable change in tumor size. Studies of symptom control and studies of disease progression therefore require different endpoints.'],
    researchAreas: ['Somatostatin signaling', 'Neuroendocrine tumors'],
    keyResearch: [
      'Keep biochemical control, symptom control and tumor progression separate. Check whether the study used short-acting or depot material.',
      'Selected review — Targeting neuroendocrine tumors with octreotide and lanreotide: Key points for clinical practice from NET specialists. PMID 37088017',
      'US product record — octreotide acetate (NDA208232). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1019.2,
    molecularFormula: 'C49H66N10O10S2',
    pubchemCid: 448601,
    fdaApproved: true,
  },
  {
    slug: 'lanreotide',
    unlisted: true,
    name: 'Lanreotide',
    categories: ['peptide-hormone'],
    shortDescription: 'Lanreotide is a cyclic somatostatin analogue studied in acromegaly and gastroenteropancreatic neuroendocrine tumors.',
    description: 'Lanreotide is a cyclic somatostatin analogue studied in acromegaly and gastroenteropancreatic neuroendocrine tumors. The literature spans endocrine and tumor growth endpoints.',
    mechanism: 'Lanreotide acts at somatostatin receptors including SSTR2 and SSTR5. These receptors regulate secretion in pituitary and other neuroendocrine cells.',
    background: ['In acromegaly, investigators can follow IGF-1 concentrations over time. In tumor studies, imaging and the interval to progression help assess a different biological question.'],
    researchAreas: ['Somatostatin signaling', 'Acromegaly'],
    keyResearch: [
      'Check tumor grade and primary site. Progression-free survival cannot establish an overall survival benefit on its own.',
      'Selected review — Targeting neuroendocrine tumors with octreotide and lanreotide: Key points for clinical practice from NET specialists. PMID 37088017',
      'US product record — lanreotide acetate (NDA022074). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1096.3,
    molecularFormula: 'C54H69N11O10S2',
    pubchemCid: 6918011,
    fdaApproved: true,
  },
  {
    slug: 'goserelin',
    unlisted: true,
    name: 'Goserelin',
    categories: ['reproductive'],
    shortDescription: 'Goserelin is a gonadotropin-releasing hormone agonist.',
    description: 'Goserelin is a gonadotropin-releasing hormone agonist. Sustained exposure can suppress pituitary gonadotropin secretion after initial stimulation. Researchers study this response in hormone-sensitive disease.',
    mechanism: 'Initial activation of pituitary GnRH receptors stimulates gonadotropin release. Sustained stimulation reduces pituitary responsiveness and lowers gonadal steroid production.',
    background: ['Ovarian suppression studies distinguish hormone measurements from longer-term cancer outcomes. Implant duration and the timing of blood sampling affect interpretation.'],
    researchAreas: ['GnRH signaling', 'Ovarian suppression'],
    keyResearch: [
      'Distinguish early hormonal changes from sustained suppression and longer-term disease outcomes.',
      'Selected review — Monthly versus three-monthly goserelin for ovarian function suppression in premenopausal breast cancer: Efficacy, safety, and practical considerations. PMID 43101938',
      'US product record — goserelin acetate (NDA019726). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1269.4,
    molecularFormula: 'C59H84N18O14',
    pubchemCid: 5311128,
    fdaApproved: true,
  },
  {
    slug: 'nafarelin',
    unlisted: true,
    name: 'Nafarelin',
    categories: ['reproductive'],
    shortDescription: 'Nafarelin is a GnRH analogue studied for pituitary suppression in endometriosis and central precocious puberty.',
    description: 'Nafarelin is a GnRH analogue studied for pituitary suppression in endometriosis and central precocious puberty. The research includes intranasal formulations.',
    mechanism: 'Sustained stimulation of GnRH receptors reduces pituitary release of LH and FSH after an early rise. The resulting change in ovarian estrogen production underlies research in endometriosis.',
    background: ['Pain scores, quality of life and measures of pubertal progression belong to different study populations. A change in one cannot predict the others.'],
    researchAreas: ['GnRH signaling', 'Endometriosis'],
    keyResearch: [
      'Check the participant age range and endpoint. Pain scores and measures of pubertal progression answer different questions.',
      'Selected review — Nafarelin in the management of endometriosis: quality of life assessment. PMID 1531576',
      'US product record — nafarelin acetate (NDA019886). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1322.5,
    molecularFormula: 'C66H83N17O13',
    pubchemCid: 25077405,
    fdaApproved: true,
  },
  {
    slug: 'histrelin',
    unlisted: true,
    name: 'Histrelin',
    categories: ['reproductive'],
    shortDescription: 'Histrelin is a GnRH agonist studied in sustained-release implants.',
    description: 'Histrelin is a GnRH agonist studied in sustained-release implants. Studies of central precocious puberty track suppression of the hypothalamic–pituitary–gonadal axis.',
    mechanism: 'Continuous GnRH receptor stimulation reduces pituitary responsiveness over time. Lower LH and FSH secretion changes downstream sex steroid production.',
    background: ['In pediatric research, biochemical suppression and changes in growth or bone maturation occur on different timescales. Study duration matters when comparing these measures.'],
    researchAreas: ['GnRH signaling', 'Central precocious puberty'],
    keyResearch: [
      'Check which implant and population were studied. Hormone concentrations and growth outcomes require separate interpretation.',
      'Selected review — Experience with the Histrelin Implant in Pediatric Patients. PMID 26683629',
      'US product record — histrelin acetate (NDA022058). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1323.5,
    molecularFormula: 'C66H86N18O12',
    pubchemCid: 25077993,
    fdaApproved: true,
  },
  {
    slug: 'angiotensin-i',
    unlisted: true,
    researchReference: true,
    name: 'Angiotensin I',
    categories: ['peptide-hormone'],
    shortDescription: 'Angiotensin I is the ten-residue precursor of angiotensin II.',
    description: 'Angiotensin I is the ten-residue precursor of angiotensin II. An assay can measure angiotensin I formation to estimate renin activity. A concentration alone does not establish the rate of formation.',
    mechanism: 'Renin cleaves angiotensinogen to release angiotensin I. Angiotensin-converting enzyme removes the terminal His–Leu pair to form angiotensin II.',
    researchAreas: ['Renin–angiotensin system', 'Peptide processing'],
    keyResearch: [
      'Selected article — Simultaneous UPLC-MS/MS quantification of angiotensin (I and II) and eight adrenal steroids for the assessment of plasma renin activity and secondary hypertension subtyping. PMID 42134073',
      'US approval unresolved. No exact ingredient match for Angiotensin I in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 1296.5,
    molecularFormula: 'C62H89N17O14',
    pubchemCid: 3081372,
  },
  {
    slug: 'angiotensin-iii',
    unlisted: true,
    researchReference: true,
    name: 'Angiotensin III',
    categories: ['peptide-hormone'],
    shortDescription: 'Angiotensin III is a seven-residue fragment of angiotensin II.',
    description: 'Angiotensin III is a seven-residue fragment of angiotensin II. Central and peripheral studies examine different sites of action. Check which tissue the investigators sampled.',
    mechanism: 'Aminopeptidase A removes the first aspartate of angiotensin II. The remaining peptide can activate AT1 and AT2 receptors.',
    researchAreas: ['Renin–angiotensin system', 'Peptide processing'],
    keyResearch: [
      'Selected article — Roles of Angiotensin III in the brain and periphery. PMID 35489649',
      'US approval unresolved. No exact ingredient match for Angiotensin III in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 931.1,
    molecularFormula: 'C46H66N12O9',
    pubchemCid: 3082042,
  },
  {
    slug: 'angiotensin-iv',
    unlisted: true,
    researchReference: true,
    name: 'Angiotensin IV',
    categories: ['peptide-hormone'],
    shortDescription: 'Angiotensin IV is the six-residue fragment spanning positions 3–8 of angiotensin II.',
    description: 'Angiotensin IV is the six-residue fragment spanning positions 3–8 of angiotensin II. The selected paper examines rat prefrontal cortex. Neuronal responses in that model cannot establish cognitive effects in humans.',
    mechanism: 'Removal of the first arginine from angiotensin III yields angiotensin IV. Researchers study binding to insulin-regulated aminopeptidase at the AT4 site.',
    researchAreas: ['Renin–angiotensin system', 'Peptide processing'],
    keyResearch: [
      'Selected article — Angiotensin IV Receptors in the Rat Prefrontal Cortex: Neuronal Expression and NMDA Inhibition. PMID 39857655',
      'US approval unresolved. No exact ingredient match for Angiotensin IV in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 774.9,
    molecularFormula: 'C40H54N8O8',
    pubchemCid: 123814,
  },
  {
    slug: 'angiotensin-1-7',
    unlisted: true,
    researchReference: true,
    name: 'Angiotensin-(1-7)',
    categories: ['peptide-hormone'],
    shortDescription: 'Angiotensin-(1-7) contains the first seven residues of angiotensin II.',
    description: 'Angiotensin-(1-7) contains the first seven residues of angiotensin II. Angiotensin III also has seven residues but loses the opposite end of angiotensin II. Distinguish the two when interpreting fragment assays.',
    mechanism: 'ACE2 can remove the terminal phenylalanine from angiotensin II. Researchers study the resulting peptide in the context of Mas receptor signaling.',
    researchAreas: ['Renin–angiotensin system', 'Peptide processing'],
    keyResearch: [
      'Selected article — Angiotensin-(1-7) and ACE2 in maternal obesity: a pathway to protection. PMID 42932510',
      'US approval unresolved. No exact ingredient match for Angiotensin-(1-7) in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 899.0,
    molecularFormula: 'C41H62N12O11',
    pubchemCid: 123805,
  },
  {
    slug: 'cetrorelix',
    unlisted: true,
    name: 'Cetrorelix',
    categories: ['reproductive'],
    shortDescription: 'Cetrorelix is a peptide GnRH antagonist studied in ovarian stimulation.',
    description: 'Cetrorelix is a peptide GnRH antagonist studied in ovarian stimulation. The selected cross-sectional study concerns the luteal phase. Its design limits causal conclusions about prevention of complications.',
    mechanism: 'Competition at pituitary GnRH receptors suppresses gonadotropin release. Investigators track premature luteinizing hormone surges during stimulation.',
    researchAreas: ['GnRH signaling', 'Reproductive endocrinology'],
    keyResearch: [
      'Selected article — Efficacy and safety of different cetrorelix doses in the luteal phase for preventing ovarian hyperstimulation syndrome: A cross-sectional study. PMID 42312112',
      'Cetrotide (NDA021197) has a US prescription listing. Approval applies to the labeled product and indication.',
    ],
    molecularWeight: 1431.0,
    molecularFormula: 'C70H92ClN17O14',
    pubchemCid: 25074887,
    fdaApproved: true,
  },
  {
    slug: 'ganirelix',
    unlisted: true,
    name: 'Ganirelix',
    categories: ['reproductive'],
    shortDescription: 'Ganirelix is a peptide GnRH antagonist used in controlled ovarian stimulation.',
    description: 'Ganirelix is a peptide GnRH antagonist used in controlled ovarian stimulation. The selected study followed a single group. Its outcomes cannot establish comparative effectiveness against cetrorelix.',
    mechanism: 'Ganirelix competes with endogenous GnRH at pituitary receptors, reducing luteinizing hormone secretion.',
    researchAreas: ['GnRH signaling', 'Reproductive endocrinology'],
    keyResearch: [
      'Selected article — Real-World Safety and Effectiveness of Ganirelix for Ovarian Stimulation in Chinese Women: A Multicenter, Prospective, Single-Arm, Observational Study. PMID 41142490',
      'Fyremadel (ANDA204246) has a US prescription listing. Approval applies to the labeled product and indication.',
    ],
    molecularWeight: 1570.3,
    molecularFormula: 'C80H113ClN18O13',
    pubchemCid: 16130957,
    fdaApproved: true,
  },
  {
    slug: 'degarelix',
    unlisted: true,
    name: 'Degarelix',
    categories: ['reproductive'],
    shortDescription: 'Degarelix is a GnRH antagonist studied in androgen deprivation for prostate cancer.',
    description: 'Degarelix is a GnRH antagonist studied in androgen deprivation for prostate cancer. Check whether analyses pool peptide and small-molecule antagonists. A pooled event rate may differ from the estimate for degarelix alone.',
    mechanism: 'Pituitary GnRH receptor blockade reduces luteinizing hormone release and downstream testicular testosterone production.',
    researchAreas: ['GnRH signaling', 'Prostate cancer research'],
    keyResearch: [
      'Selected article — LHRH agonists versus antagonists and cardiovascular events in metastatic hormone-sensitive prostate cancer: Patient selection and the pooling of degarelix and relugolix. PMID 43103165',
      'Firmagon (NDA022201) has a US prescription listing. Approval applies to the labeled product and indication.',
    ],
    molecularWeight: 1632.3,
    molecularFormula: 'C82H103ClN18O16',
    pubchemCid: 16136245,
    fdaApproved: true,
  },
  {
    slug: 'abarelix',
    unlisted: true,
    name: 'Abarelix',
    categories: ['reproductive'],
    shortDescription: 'Abarelix is a peptide GnRH antagonist with a historical US prostate cancer indication.',
    description: 'Abarelix is a peptide GnRH antagonist with a historical US prostate cancer indication. The review covers several antagonists. Check the specific product and study population before attributing outcomes to abarelix.',
    mechanism: 'Blocking GnRH receptors on pituitary cells reduces gonadotropin secretion without the initial stimulation associated with agonists.',
    researchAreas: ['GnRH signaling', 'Prostate cancer research'],
    keyResearch: [
      'Selected article — Abarelix and other gonadotrophin-releasing hormone antagonists in prostate cancer. PMID 20053189',
      'Plenaxis (NDA021320) is listed as discontinued in the FDA Orange Book.',
    ],
    molecularWeight: 1416.1,
    molecularFormula: 'C72H95ClN14O14',
    pubchemCid: 16131215,
    fdaApproved: false,
  },
  {
    slug: 'secretin-16129665',
    unlisted: true,
    researchReference: true,
    name: 'Secretin (CID 16129665)',
    categories: ['peptide-hormone'],
    shortDescription: 'This PubChem record differs in mass from the amidated human secretin listed separately in the catalog.',
    description: 'This PubChem record differs in mass from the amidated human secretin listed separately in the catalog. The paper and registry search cover secretin generally. Neither confirms the identity of this particular structure.',
    mechanism: 'In digestive physiology, secretin receptor activation promotes bicarbonate secretion by pancreatic ducts.',
    researchAreas: ['Digestive signaling', 'Gastrointestinal physiology'],
    keyResearch: [
      'Selected article — Beyond Digestion: Secretin as a Key Regulator of Systemic pH. PMID 42887002',
      'US approval unresolved for this exact PubChem structure. The FDA lists synthetic human secretin (ChiRhoStim, NDA021256). Product identity cannot be inferred from the shared name.',
    ],
    molecularWeight: 3056.4,
    molecularFormula: 'C130H219N43O42',
    pubchemCid: 16129665,
  },
  {
    slug: 'gastrin-17',
    unlisted: true,
    researchReference: true,
    name: 'Gastrin-17',
    categories: ['peptide-hormone'],
    shortDescription: 'Gastrin-17 is a circulating form of gastrin.',
    description: 'Gastrin-17 is a circulating form of gastrin. The selected biomarker study evaluates prediction. An association with a serum measurement cannot establish causality.',
    mechanism: 'Gastrin stimulates gastric acid secretion in part through histamine release from enterochromaffin-like cells.',
    researchAreas: ['Digestive signaling', 'Gastrointestinal physiology'],
    keyResearch: [
      'Selected article — Predictive Value of Serum Pepsinogen and Gastrin-17 in Patients With Acute Coronary Syndrome for Post-Percutaneous Coronary Intervention Oral Dual Antiplatelet Therapy-Associated Upper Gastrointestinal Bleeding. PMID 42438996',
      'US approval unresolved. No exact ingredient match for Gastrin-17 in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 2098.2,
    molecularFormula: 'C97H124N20O31S',
    pubchemCid: 16162108,
  },
  {
    slug: 'caerulein',
    unlisted: true,
    researchReference: true,
    name: 'Caerulein',
    categories: ['peptide-hormone'],
    shortDescription: 'Caerulein is an amphibian peptide related to cholecystokinin.',
    description: 'Caerulein is an amphibian peptide related to cholecystokinin. The cited pancreatitis model examines inflammatory signaling. Its endpoints do not establish a human treatment effect.',
    mechanism: 'Cholecystokinin receptor activation stimulates pancreatic acinar secretion.',
    researchAreas: ['Digestive signaling', 'Gastrointestinal physiology'],
    keyResearch: [
      'Selected article — Prostaglandin D2 attenuates caerulein-induced acute pancreatitis via CCL21/CCR7 signaling-mediated M2 macrophage polarization in mice. PMID 43165142',
      'US approval unresolved. No exact ingredient match for Caerulein in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 1352.4,
    molecularFormula: 'C58H73N13O21S2',
    pubchemCid: 16129675,
  },
  {
    slug: 'sincalide',
    unlisted: true,
    name: 'Sincalide',
    categories: ['peptide-hormone'],
    shortDescription: 'Sincalide is a synthetic analogue of the active eight-residue segment of cholecystokinin.',
    description: 'Sincalide is a synthetic analogue of the active eight-residue segment of cholecystokinin. In cholescintigraphy studies, image timing and acquisition protocol affect estimates of gallbladder emptying.',
    mechanism: 'Activation of CCK receptors promotes gallbladder contraction.',
    researchAreas: ['Digestive signaling', 'Gastrointestinal physiology'],
    keyResearch: [
      'Selected article — Sincalide-Stimulated Cholescintigraphy: A Retrospective Study and Proposal of a Modified Workflow. PMID 34874343',
      'Kinevac (NDA017697) has a US prescription listing for diagnostic use. Approval applies to the labeled product.',
    ],
    molecularWeight: 1143.3,
    molecularFormula: 'C49H62N10O16S3',
    pubchemCid: 9833444,
    fdaApproved: true,
  },
  {
    slug: 'neurotensin',
    unlisted: true,
    researchReference: true,
    name: 'Neurotensin',
    categories: ['cognitive'],
    shortDescription: 'Neurotensin is a thirteen-residue signaling peptide found in the gut and nervous system.',
    description: 'Neurotensin is a thirteen-residue signaling peptide found in the gut and nervous system. Distinguish the endogenous peptide from analogues discussed in the analgesia review.',
    mechanism: 'Neurotensin receptor signaling modulates neuronal activity in pain pathways.',
    researchAreas: ['Neuropeptide signaling', 'Receptor biology'],
    keyResearch: [
      'Selected article — Neurotensin signaling in analgesia: Receptor mechanisms, targeted drug development, and therapeutic prospects for pain and comorbid depression. PMID 42976971',
      'US approval unresolved. No exact ingredient match for Neurotensin in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 1672.9,
    molecularFormula: 'C78H121N21O20',
    pubchemCid: 25077406,
  },
  {
    slug: 'neurokinin-a',
    unlisted: true,
    researchReference: true,
    name: 'Neurokinin A',
    categories: ['cognitive'],
    shortDescription: 'Neurokinin A is a tachykinin involved in intestinal signaling.',
    description: 'Neurokinin A is a tachykinin involved in intestinal signaling. The selected study measures colonic peptide content and release. Tissue abundance and stimulated release are separate measurements.',
    mechanism: 'Activation of NK2 receptors influences smooth muscle contraction.',
    researchAreas: ['Neuropeptide signaling', 'Receptor biology'],
    keyResearch: [
      'Selected article — Age-Related Decreases in Colonic Neurokinin A Content and Release Monitored Using Electrochemical Immunosensors. PMID 42779250',
      'US approval unresolved. No exact ingredient match for Neurokinin A in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 1133.3,
    molecularFormula: 'C50H80N14O14S',
    pubchemCid: 5311311,
  },
  {
    slug: 'neurokinin-b',
    unlisted: true,
    researchReference: true,
    name: 'Neurokinin B',
    categories: ['cognitive'],
    shortDescription: 'Neurokinin B is a tachykinin studied in reproductive neuroendocrinology.',
    description: 'Neurokinin B is a tachykinin studied in reproductive neuroendocrinology. Consider kisspeptin and dynorphin alongside neurokinin B when interpreting changes in this network.',
    mechanism: 'NK3 receptor signaling helps coordinate hypothalamic neurons associated with pulsatile GnRH release.',
    researchAreas: ['Neuropeptide signaling', 'Receptor biology'],
    keyResearch: [
      'Selected article — Relationship between kisspeptin-10, neurokinin B and dynorphin A in the course of normal and delayed puberty in ewes. PMID 41953732',
      'US approval unresolved. No exact ingredient match for Neurokinin B in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 1210.4,
    molecularFormula: 'C55H79N13O14S2',
    pubchemCid: 5311312,
  },
  {
    slug: 'kassinin',
    unlisted: true,
    researchReference: true,
    name: 'Kassinin',
    categories: ['cognitive'],
    shortDescription: 'Kassinin is an amphibian tachykinin used in peptide conformation studies.',
    description: 'Kassinin is an amphibian tachykinin used in peptide conformation studies. The selected paper examines a lipid environment. A flat connectivity map cannot show the resulting conformations.',
    mechanism: 'Interactions with lipids can alter the conformations sampled by the peptide.',
    researchAreas: ['Neuropeptide signaling', 'Receptor biology'],
    keyResearch: [
      'Selected article — Lipid induced conformation of the tachykinin peptide Kassinin. PMID 11245256',
      'US approval unresolved. No exact ingredient match for Kassinin in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 1334.5,
    molecularFormula: 'C59H95N15O18S',
    pubchemCid: 45749,
  },
  {
    slug: 'carnosine',
    unlisted: true,
    researchReference: true,
    name: 'Carnosine',
    categories: ['metabolic'],
    shortDescription: 'Carnosine is a dipeptide of beta-alanine and histidine.',
    description: 'Carnosine is a dipeptide of beta-alanine and histidine. The cited liver injury study used mice. Its findings do not establish protection in humans.',
    mechanism: 'Its histidine ring can accept or release a proton, contributing to buffering in muscle.',
    researchAreas: ['Histidine dipeptides', 'Molecular structure'],
    keyResearch: [
      'Selected article — L-carnosine protects against methotrexate-induced hepatotoxicity in mice via suppression of oxidative stress and the AP-1/P-JNK/caspase-3 apoptotic axis. PMID 43108190',
      'US approval unresolved. No exact ingredient match for Carnosine in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 226.23,
    molecularFormula: 'C9H14N4O3',
    pubchemCid: 439224,
  },
  {
    slug: 'anserine',
    unlisted: true,
    researchReference: true,
    name: 'Anserine',
    categories: ['metabolic'],
    shortDescription: 'Anserine is a methylated relative of carnosine.',
    description: 'Anserine is a methylated relative of carnosine. The cited analysis measures compounds in food samples. Concentration in a sample does not measure absorption.',
    mechanism: 'A methyl group attaches to one of the two histidine ring nitrogens.',
    researchAreas: ['Histidine dipeptides', 'Molecular structure'],
    keyResearch: [
      'Selected article — Quantification of Carnosine and Anserine in Diverse Meat Matrices via Optimized Extraction and Validated HPLC-DAD. PMID 42776684',
      'US approval unresolved. No exact ingredient match for Anserine in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 240.26,
    molecularFormula: 'C10H16N4O3',
    pubchemCid: 112072,
  },
  {
    slug: 'homocarnosine',
    unlisted: true,
    researchReference: true,
    name: 'Homocarnosine',
    categories: ['metabolic'],
    shortDescription: 'Homocarnosine combines gamma-aminobutyric acid with histidine.',
    description: 'Homocarnosine combines gamma-aminobutyric acid with histidine. The selected study examines binding to human carnosinase. Binding alone cannot establish the rate of hydrolysis.',
    mechanism: 'Compared with carnosine, the amino acid preceding histidine contains an additional methylene group.',
    researchAreas: ['Histidine dipeptides', 'Molecular structure'],
    keyResearch: [
      'Selected article — Binding Modes of Carnostatine, Homocarnosine, and Ophidine to Human Carnosinase 1. PMID 38024708',
      'US approval unresolved. No exact ingredient match for Homocarnosine in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 240.26,
    molecularFormula: 'C10H16N4O3',
    pubchemCid: 10243361,
  },
  {
    slug: 'balenine',
    unlisted: true,
    researchReference: true,
    name: 'Balenine',
    categories: ['metabolic'],
    shortDescription: 'Balenine is a positional isomer of anserine, also called ophidine.',
    description: 'Balenine is a positional isomer of anserine, also called ophidine. The selected study covers several histidine compounds. Check which compounds were tested together before interpreting performance outcomes.',
    mechanism: 'Its methyl group attaches to the other nitrogen of the histidine ring.',
    researchAreas: ['Histidine dipeptides', 'Molecular structure'],
    keyResearch: [
      'Selected article — Anserine, Balenine, and Ergothioneine: Impact of Histidine-Containing Compounds on Exercise Performance-A Narrative Review. PMID 40077698',
      'US approval unresolved. No exact ingredient match for Balenine in the Drugs@FDA and Orange Book product files reviewed on 2026-12-14.',
    ],
    molecularWeight: 240.26,
    molecularFormula: 'C10H16N4O3',
    pubchemCid: 10198648,
  },
  {
    slug: 'angiotensin-ii',
    unlisted: true,
    name: 'Angiotensin II',
    categories: ['peptide-hormone'],
    shortDescription: 'Angiotensin II is an octapeptide involved in vascular tone and aldosterone release.',
    description: 'Angiotensin II is an octapeptide involved in vascular tone and aldosterone release. Its actions vary with receptor subtype and tissue. Human studies include vasodilatory shock.',
    mechanism: 'AT1 receptor activation promotes vascular smooth muscle contraction and adrenal aldosterone release. These responses influence arterial pressure and sodium balance.',
    background: ['In distributive shock, an early blood pressure response and a reduction in other vasopressors are distinct from survival. Studies of endogenous peptide levels address a separate question.'],
    researchAreas: ['Renin–angiotensin system', 'Distributive shock'],
    keyResearch: [
      'Separate research on endogenous concentrations from trials of a manufactured product. Blood pressure response and survival are distinct endpoints.',
      'Selected review — An overview of reviews of Angiotensin II in distributive shock. PMID 41942842',
      'US product record — angiotensin ii acetate (ANDA216966). Approval applies to the labeled product and its indications.',
    ],
    molecularWeight: 1046.2,
    molecularFormula: 'C50H71N13O12',
    pubchemCid: 172198,
    fdaApproved: true,
  },
  {
    slug: 'carbetocin',
    unlisted: true,
    researchReference: true,
    name: 'Carbetocin',
    categories: ['peptide-hormone'],
    shortDescription: 'Carbetocin is an oxytocin analogue with prolonged activity at the oxytocin receptor.',
    description: 'Carbetocin is an oxytocin analogue with prolonged activity at the oxytocin receptor. The main clinical literature examines uterine contraction and prevention of bleeding after childbirth.',
    mechanism: 'Activation of the oxytocin receptor promotes uterine smooth muscle contraction. The duration of this response is one reason researchers compare carbetocin with oxytocin.',
    researchAreas: ['Oxytocin signaling', 'Postpartum hemorrhage'],
    keyResearch: [
      'Separate prevention trials from studies of established bleeding. Check the mode of delivery and the comparator.',
      'Selected article — Carbetocin versus oxytocin in prevention of postpartum hemorrhage after cesarean delivery in high-risk women. A systematic review and meta-analysis. PMID 40240535',
      'Health Canada lists Duratocin (DIN 02496526) as marketed in Canada. US approval remains unresolved.',
    ],
    molecularWeight: 988.2,
    molecularFormula: 'C45H69N11O12S',
    pubchemCid: 16681432,
  },
  {
    slug: 'buserelin',
    unlisted: true,
    researchReference: true,
    name: 'Buserelin',
    categories: ['reproductive'],
    shortDescription: 'Buserelin is a synthetic GnRH agonist.',
    description: 'Buserelin is a synthetic GnRH agonist. Its literature includes pituitary regulation in assisted reproduction and suppression of sex hormone production.',
    mechanism: 'GnRH receptor stimulation initially promotes gonadotropin release. Sustained exposure reduces pituitary responsiveness, so hormone measurements depend on timing.',
    researchAreas: ['GnRH signaling', 'Reproductive endocrinology'],
    keyResearch: [
      'Distinguish pituitary suppression from induction of a gonadotropin surge. Check the country and formulation before citing regulatory status.',
      'Selected article — Buserelin. A review of its pharmacodynamic and pharmacokinetic properties, and clinical profile. PMID 2109679',
      'Health Canada lists Suprefact (DIN 02225166) as marketed in Canada. US approval remains unresolved.',
    ],
    molecularWeight: 1239.4,
    molecularFormula: 'C60H86N16O13',
    pubchemCid: 50225,
  },
  {
    slug: 'leu-enkephalin',
    unlisted: true,
    researchReference: true,
    name: 'Leu-enkephalin',
    categories: ['peptide-hormone'],
    shortDescription: 'Leu-enkephalin is an endogenous pentapeptide that participates in opioid receptor signaling.',
    description: 'Leu-enkephalin is an endogenous pentapeptide that participates in opioid receptor signaling. Its final amino acid is leucine, where Met-enkephalin has methionine.',
    mechanism: 'Leu-enkephalin activates opioid receptors, including delta and mu receptors. Its terminal leucine distinguishes it from the closely related Met-enkephalin.',
    researchAreas: ['Endogenous opioid signaling', 'Sensory signaling'],
    keyResearch: [
      'Distinguish receptor binding from functional activity. Check whether an experiment used the natural peptide or a modified analogue.',
      'Selected article — Identification of two related pentapeptides from the brain with potent opiate agonist activity. PMID 1207728',
      'Evidence about an endogenous peptide or a drug targeting its receptor does not establish approval of the peptide as a product. US approval remains unresolved.',
    ],
    molecularWeight: 555.6,
    molecularFormula: 'C28H37N5O7',
    pubchemCid: 461776,
  },
  {
    slug: 'met-enkephalin',
    unlisted: true,
    researchReference: true,
    name: 'Met-enkephalin',
    categories: ['peptide-hormone'],
    shortDescription: 'Met-enkephalin is an endogenous pentapeptide ending in methionine.',
    description: 'Met-enkephalin is an endogenous pentapeptide ending in methionine. Researchers investigate its roles in opioid receptor signaling and the processing of peptide precursors.',
    mechanism: 'Met-enkephalin activates opioid receptors, including delta and mu receptors. Its terminal methionine distinguishes it from Leu-enkephalin.',
    researchAreas: ['Endogenous opioid signaling', 'Neuroendocrinology'],
    keyResearch: [
      'Check whether measurements distinguish the intact pentapeptide from longer precursor fragments. Experimental results depend on tissue and assay.',
      'Selected article — Identification of two related pentapeptides from the brain with potent opiate agonist activity. PMID 1207728',
      'Evidence about an endogenous peptide or a drug targeting its receptor does not establish approval of the peptide as a product. US approval remains unresolved.',
    ],
    molecularWeight: 573.7,
    molecularFormula: 'C27H35N5O7S',
    pubchemCid: 443363,
  },
  {
    slug: 'bradykinin',
    unlisted: true,
    researchReference: true,
    name: 'Bradykinin',
    categories: ['peptide-hormone'],
    shortDescription: 'Bradykinin is a nonapeptide that activates the B2 receptor.',
    description: 'Bradykinin is a nonapeptide that activates the B2 receptor. Experimental work examines vascular permeability, vasodilation and sensory signaling.',
    mechanism: 'Bradykinin activates endothelial B2 receptors and can stimulate nitric oxide release. Its short lifetime makes sample handling an important consideration in concentration studies.',
    researchAreas: ['Kinin signaling', 'Vascular permeability'],
    keyResearch: [
      'Distinguish intact bradykinin from des-Arg metabolites that preferentially signal through the B1 receptor.',
      'Selected article — Bradykinin-bradykinin 2 receptor and oxidative stress. PMID 41178473',
      'Evidence about an endogenous peptide or a drug targeting its receptor does not establish approval of the peptide as a product. US approval remains unresolved.',
    ],
    molecularWeight: 1060.2,
    molecularFormula: 'C50H73N15O11',
    pubchemCid: 439201,
  },
  {
    slug: 'substance-p',
    unlisted: true,
    researchReference: true,
    name: 'Substance P',
    categories: ['peptide-hormone'],
    shortDescription: 'Substance P is an endogenous neuropeptide associated with neurokinin-1 receptor signaling.',
    description: 'Substance P is an endogenous neuropeptide associated with neurokinin-1 receptor signaling. Research spans sensory transmission, inflammation and nausea.',
    mechanism: 'Substance P activates the NK1 receptor. Release from sensory nerves can influence local vascular responses and signal transmission in pain pathways.',
    researchAreas: ['Tachykinin signaling', 'Sensory signaling'],
    keyResearch: [
      'Check whether the paper examines the peptide, a concentration measurement or an NK1 antagonist. Antagonist trials address a different intervention.',
      'Selected article — Perioperative substance P/NK1R pharmacology: from PONV control to a testable cancer neuro-immune hypothesis. PMID 42534550',
      'Evidence about an endogenous peptide or a drug targeting its receptor does not establish approval of the peptide as a product. US approval remains unresolved.',
    ],
    molecularWeight: 1347.6,
    molecularFormula: 'C63H98N18O13S',
    pubchemCid: 36511,
  },
]

export const PEPTIDES: Peptide[] = SEED_PEPTIDES.map(enrich)


const SPOTLIGHT_RANK = new Map<string, number>(
  BROWSE_SPOTLIGHT.map((slug, i) => [slug, i]),
)
const CATEGORY_RANK = new Map<PeptideCategory, number>(
  CATEGORIES.map((c, i) => [c.id, i]),
)

export function compareBrowseRank(a: Peptide, b: Peptide): number {
  const aSpot = SPOTLIGHT_RANK.get(a.slug)
  const bSpot = SPOTLIGHT_RANK.get(b.slug)
  if (aSpot !== undefined || bSpot !== undefined) {
    if (aSpot === undefined) return 1
    if (bSpot === undefined) return -1
    return aSpot - bSpot
  }
  const aCat = CATEGORY_RANK.get(a.categories[0]) ?? CATEGORIES.length
  const bCat = CATEGORY_RANK.get(b.categories[0]) ?? CATEGORIES.length
  if (aCat !== bCat) return aCat - bCat
  return a.name.localeCompare(b.name)
}

/**
 * The curated set shown in forward-facing browse surfaces (catalog grid,
 * category pages, compounds hub, homepage counts). Excludes `unlisted`
 * entries — those remain in PEPTIDES for the sitemap, monograph pages,
 * text search, the API, and llms.txt. Order is compareBrowseRank, not
 * seed order.
 */
export const LISTED_PEPTIDES: Peptide[] = PEPTIDES.filter((p) => !p.unlisted).sort(
  compareBrowseRank,
)

/**
 * Single source of truth for catalog counts across every human-facing page
 * (homepage, /catalog, /compounds, /about, /developers, /methodology, /press)
 * and machine-readable surface (/llms.txt, /llms-full.txt, /api/mcp).
 *
 * - `CATALOG_COUNT` is the curated, listed catalog size (LISTED_PEPTIDES.length).
 * - `TOTAL_PEPTIDE_RECORDS` is the full internal registry including unlisted
 *   reference records (PEPTIDES.length).
 */
export const CATALOG_COUNT = LISTED_PEPTIDES.length
export const TOTAL_PEPTIDE_RECORDS = PEPTIDES.length
/**
 * The catalog size rounded down to ten, for copy that should not change on
 * every new monograph (page titles, descriptions): "110+" for 116 entries.
 */
export const CATALOG_COUNT_ROUNDED = `${Math.floor(CATALOG_COUNT / 10) * 10}+`
export const CATEGORY_COUNT = CATEGORIES.length
export const CATALOG_FDA_APPROVED_COUNT = LISTED_PEPTIDES.filter(
  (p) => Boolean(p.fdaApproved),
).length
export const CATALOG_FULL_SEQUENCE_COUNT = LISTED_PEPTIDES.filter(
  (p) => Boolean(p.sequence),
).length
export const CATALOG_MORE_BEYOND_SPOTLIGHT_COUNT = Math.max(
  0,
  LISTED_PEPTIDES.length - BROWSE_SPOTLIGHT.length,
)

export function getPeptideBySlug(slug: string): Peptide | undefined {
  return PEPTIDES.find((p) => p.slug === slug)
}

export function getPeptidesByCategory(category: PeptideCategory): Peptide[] {
  return LISTED_PEPTIDES.filter((p) => p.categories.includes(category))
}

/** Resolve a blend's `components` slugs to catalog entries, preserving order. */
export function getComponents(peptide: Peptide): Peptide[] {
  if (!peptide.components) return []
  return peptide.components
    .map((slug) => getPeptideBySlug(slug))
    .filter((p): p is Peptide => p !== undefined)
}

/** Blends whose `components` include this slug — the reverse of getComponents. */
export function getBlendsContaining(slug: string): Peptide[] {
  return PEPTIDES.filter((p) => p.components?.includes(slug))
}

export function getCategoryLabel(id: PeptideCategory): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id
}
