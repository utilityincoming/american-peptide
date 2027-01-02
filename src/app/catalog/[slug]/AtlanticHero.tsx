import Link from 'next/link'
import { molecularPortrait } from './MolecularPortrait'
import { posterStudies } from './PosterStudies'
import StudyCorrection from '@/components/StudyCorrection'
import type { ReactNode } from 'react'
import { ArrowDown, ArrowUpRight, BookOpen, ChartNoAxesColumn, Info, Microscope } from 'lucide-react'
import { EvidenceFloor } from '@/components/evidence'
import { MapCollections, MapNotes, MonographMap } from '@/components/graphics/MonographMap'
import { mapSlugs } from '@/lib/map-comparison'
import { formulaParts } from '@/lib/chemical-formula'
import { isUnavailable, type CompoundRecord } from '@/lib/compound-record'
import type { CompoundView } from '@/lib/compound-presenter'
import { catalogClaims, isLoadBearing } from '@/lib/evidence/from-catalog'

export type Introduction = {
  family: string
  summary: string
  study: string
  evidence: string
  pmid: string
}

export const introductions = new Map<string, Introduction>([
  ['adipotide', {
    family: 'Metabolic research',
    summary: 'Adipotide is a synthetic compound studied for its effects on blood vessels in white adipose tissue.',
    study: 'Animal study',
    evidence: 'Body fat and kidney function',
    pmid: '22072637',
  }],
  ['caerulein', {
    family: 'Pancreatic research',
    summary: 'Caerulein is a peptide used to study pancreatic inflammation in experimental models.',
    study: 'Animal study',
    evidence: 'Markers of pancreatic inflammation',
    pmid: '43165142',
  }],
  ['ghk', {
    family: 'Neuroscience research',
    summary: 'GHK is a naturally occurring tripeptide. Researchers study the free peptide and its copper complex separately.',
    study: 'Animal study',
    evidence: 'Learning after short-term sleep loss',
    pmid: '37035833',
  }],
  ['gonadorelin', {
    family: 'Reproductive research',
    summary: 'Gonadorelin is a form of gonadotropin-releasing hormone studied for its effects on pituitary and ovarian function.',
    study: 'Comparative study',
    evidence: 'Ovarian follicle changes',
    pmid: '25890780',
  }],
  ['leu-enkephalin', {
    family: 'Neuroscience research',
    summary: 'Leu-enkephalin is an endogenous opioid peptide with five amino acids and a terminal leucine.',
    study: 'Analytical study',
    evidence: 'Identifying the two enkephalin sequences',
    pmid: '1207728',
  }],
  ['met-enkephalin', {
    family: 'Neuroendocrine research',
    summary: 'Met-enkephalin is an endogenous opioid peptide with a terminal methionine. Researchers study how hormones affect its levels in different tissues.',
    study: 'Literature review',
    evidence: 'Hormonal regulation of peptide levels',
    pmid: '1901393',
  }],
  ['somatostatin', {
    family: 'Endocrine research',
    summary: 'Somatostatin is a peptide hormone with two major active forms. This map represents the 14-residue form.',
    study: 'Literature review',
    evidence: 'Receptor signaling and distribution',
    pmid: '14507421',
  }],
  ['thymogen', {
    family: 'Immunology research',
    summary: 'Thymogen is a synthetic dipeptide studied in experimental models of immune function and disease.',
    study: 'Animal study',
    evidence: 'Tumor occurrence in rats',
    pmid: '1300740',
  }],
  ['vesugen', {
    family: 'Cell biology research',
    summary: 'Vesugen is the tripeptide Lys-Glu-Asp, also called KED. Researchers have studied KED in cultured cells.',
    study: 'Cell study',
    evidence: 'Dendrite growth in cultured neurons',
    pmid: '39518916',
  }],
  ['vilon', {
    family: 'Digestive research',
    summary: 'Vilon is the dipeptide Lys-Glu. Researchers have studied its effects on nutrient transport in animal tissue.',
    study: 'Intestinal tissue study',
    evidence: 'Glucose transport in intestinal tissue',
    pmid: '12420071',
  }],
  ['angiotensin-i', {
    family: 'Cardiovascular research',
    summary: 'Angiotensin I is a precursor of angiotensin II. Researchers measure its formation to estimate plasma renin activity.',
    study: 'Analytical study',
    evidence: 'Measuring angiotensin I in plasma',
    pmid: '42134073',
  }],
  ['bradykinin', {
    family: 'Vascular research',
    summary: 'Bradykinin is a signaling peptide involved in vascular responses and inflammation.',
    study: 'Literature review',
    evidence: 'Oxidative stress and the B2 receptor',
    pmid: '41178473',
  }],
  ['bronchogen', {
    family: 'Biophysical research',
    summary: 'Bronchogen is a synthetic tetrapeptide studied for its interactions with DNA.',
    study: 'Laboratory study',
    evidence: 'DNA melting temperature',
    pmid: '21240358',
  }],
  ['buserelin', {
    family: 'Reproductive research',
    summary: 'Buserelin is a gonadotropin-releasing hormone agonist studied for its effects on pituitary signaling.',
    study: 'Literature review',
    evidence: 'Pituitary responses over time',
    pmid: '2109679',
  }],
  ['dermorphin', {
    family: 'Veterinary research',
    summary: 'Dermorphin is a peptide that binds to the μ-opioid receptor. Researchers have studied its disposition in horses.',
    study: 'Animal study',
    evidence: 'Heart rate and drug exposure',
    pmid: '25376170',
  }],
  ['dihexa', {
    family: 'Sensory research',
    summary: 'Dihexa is a synthetic compound studied for its effects on hepatocyte growth factor signaling.',
    study: 'Animal study',
    evidence: 'Sensory hair cells in zebrafish',
    pmid: '25674052',
  }],
  ['neurokinin-b', {
    family: 'Reproductive research',
    summary: 'Neurokinin B is a signaling peptide studied in the regulation of reproductive development.',
    study: 'Animal study',
    evidence: 'Hormone changes during puberty',
    pmid: '41953732',
  }],
  ['neurotensin', {
    family: 'Neuroscience research',
    summary: 'Neurotensin is a signaling peptide studied for its role in pain processing.',
    study: 'Literature review',
    evidence: 'Neurotensin receptors and pain',
    pmid: '42976971',
  }],
  ['substance-p', {
    family: 'Respiratory research',
    summary: 'Substance P is a neuropeptide that signals through neurokinin-1 receptors in respiratory circuits.',
    study: 'Literature review',
    evidence: 'Neural control of breathing',
    pmid: '42932923',
  }],
  ['leuprolide', {
    family: 'Reproductive research',
    summary: 'Leuprolide is a gonadotropin-releasing hormone (GnRH) agonist studied for its effects on reproductive hormone signaling.',
    study: 'Retrospective study',
    evidence: 'Clinical and biochemical measures of puberty',
    pmid: '36404242',
  }],
  ['gastrin-17', {
    family: 'Digestive research',
    summary: 'Gastrin-17 is a peptide hormone involved in gastric acid secretion. Researchers have studied its concentration in blood as a marker of gastric health.',
    study: 'Retrospective study',
    evidence: 'Upper gastrointestinal bleeding after coronary intervention',
    pmid: '42438996',
  }],
  ['abarelix', {
    family: 'Reproductive research',
    summary: 'Abarelix is a GnRH receptor antagonist studied in advanced prostate cancer.',
    study: 'Literature review',
    evidence: 'Testosterone suppression in prostate cancer',
    pmid: '20053189',
  }],
  ['angiotensin-iii', {
    family: 'Cardiovascular research',
    summary: 'Angiotensin III is a peptide in the renin–angiotensin system, which helps regulate blood pressure.',
    study: 'Literature review',
    evidence: 'Blood pressure regulation and metabolism',
    pmid: '35489649',
  }],
  ['angiotensin-iv', {
    family: 'Neuroscience research',
    summary: 'Angiotensin IV is a fragment of angiotensin II. Researchers study its interaction with insulin-regulated aminopeptidase (IRAP).',
    study: 'Electrophysiology study',
    evidence: 'Electrical responses in cortical neurons',
    pmid: '39857655',
  }],
  ['anserine', {
    family: 'Food chemistry',
    summary: 'Anserine is a histidine-containing dipeptide found in muscle tissue.',
    study: 'Analytical study',
    evidence: 'Measuring anserine and carnosine in food',
    pmid: '42776684',
  }],
  ['balenine', {
    family: 'Muscle research',
    summary: 'Balenine is a histidine-containing dipeptide studied in muscle biology.',
    study: 'Literature review',
    evidence: 'Muscle recovery and exercise performance',
    pmid: '40077698',
  }],
  ['secretin-16129665', {
    family: 'Digestive research',
    summary: 'Secretin is a peptide hormone involved in bicarbonate secretion and acid–base balance.',
    study: 'Literature review',
    evidence: 'Bicarbonate secretion beyond digestion',
    pmid: '42887002',
  }],
  ['neurokinin-a', {
    family: 'Digestive research',
    summary: 'Neurokinin A is a tachykinin peptide involved in signaling to smooth muscle in the digestive tract.',
    study: 'Mouse tissue study',
    evidence: 'Age and neurokinin A release in the colon',
    pmid: '42779250',
  }],
  ['ganirelix', {
    family: 'Reproductive research',
    summary: 'Ganirelix blocks gonadotropin-releasing hormone (GnRH) receptors. Researchers study its effects on luteinizing hormone during ovarian stimulation.',
    study: 'Prospective cohort',
    evidence: 'Adverse events during ovarian stimulation',
    pmid: '41142490',
  }],
  ['sincalide', {
    family: 'Digestive research',
    summary: 'Sincalide is a peptide related to cholecystokinin. Researchers use it to study how the gallbladder empties.',
    study: 'Retrospective study',
    evidence: 'Gallbladder emptying on imaging',
    pmid: '34874343',
  }],
  ['nafarelin', {
    family: 'Reproductive research',
    summary: 'Nafarelin is a GnRH agonist studied in endometriosis.',
    study: 'Literature review',
    evidence: 'Side effects in endometriosis studies',
    pmid: '1531576',
  }],
  ['kassinin', {
    family: 'Peptide structure',
    summary: 'Kassinin is a twelve-residue tachykinin peptide originally identified in amphibians.',
    study: 'NMR spectroscopy',
    evidence: 'How surroundings affect peptide shape',
    pmid: '11245256',
  }],
  ['argireline', {
    family: 'Skin research',
    summary: 'Argireline is a synthetic hexapeptide modeled on part of the protein SNAP-25.',
    study: 'Randomized trial',
    evidence: 'Wrinkles around the eyes',
    pmid: '23417317',
  }],
  ['melanotan-1', {
    family: 'Pigmentation research',
    summary: 'Afamelanotide is an analogue of alpha-melanocyte-stimulating hormone studied in skin pigmentation.',
    study: 'Randomized trial',
    evidence: 'Repigmentation in vitiligo',
    pmid: '25230094',
  }],
  ['triptorelin', {
    family: 'Reproductive research',
    summary: 'Triptorelin is a GnRH agonist studied for its effects on reproductive hormones.',
    study: 'Phase 3 trial',
    evidence: 'Estradiol suppression in endometriosis',
    pmid: '35947347',
  }],
  ['ghrelin', {
    family: 'Metabolic research',
    summary: 'Ghrelin is a peptide hormone involved in appetite and energy regulation.',
    study: 'Observational study',
    evidence: 'Ghrelin measurements after acute stroke',
    pmid: '25785049',
  }],
  ['vip', {
    family: 'Respiratory research',
    summary: 'Vasoactive intestinal peptide is a signaling peptide. Researchers studied its synthetic form, aviptadil, in respiratory failure.',
    study: 'Randomized trial',
    evidence: 'COVID-19 respiratory failure',
    pmid: '36044317',
  }],
  ['elabela', {
    family: 'Cardiovascular research',
    summary: 'Elabela, also called Apela, is a peptide that binds to the apelin receptor.',
    study: 'Mouse study',
    evidence: 'Heart and kidney function after infarction',
    pmid: '32686917',
  }],
  ['glucagon', {
    family: 'Metabolic research',
    summary: 'Glucagon is a pancreatic peptide hormone involved in blood glucose regulation.',
    study: 'Crossover study',
    evidence: 'Short-term blood glucose response',
    pmid: '39614598',
  }],
  ['histrelin', {
    family: 'Reproductive research',
    summary: 'Histrelin is a GnRH agonist studied in central precocious puberty.',
    study: 'Literature review',
    evidence: 'Pubertal suppression with histrelin implants',
    pmid: '26683629',
  }],
  ['desmopressin', {
    family: 'Kidney research',
    summary: 'Desmopressin is a vasopressin analogue studied for its effects on water balance.',
    study: 'Systematic review',
    evidence: 'Bedwetting in children',
    pmid: '40728007',
  }],
  ['exenatide', {
    family: 'Incretin research',
    summary: 'Exenatide is a GLP-1 receptor agonist studied in type 2 diabetes.',
    study: 'Randomized trial',
    evidence: 'EXSCEL · Cardiovascular events',
    pmid: '28910237',
  }],
  ['octreotide', {
    family: 'Somatostatin research',
    summary: 'Octreotide is a somatostatin analogue studied in neuroendocrine tumors.',
    study: 'Randomized trial',
    evidence: 'PROMID · Metastatic midgut tumors',
    pmid: '19704057',
  }],
  ['lanreotide', {
    family: 'Somatostatin research',
    summary: 'Lanreotide is a somatostatin analogue studied in neuroendocrine tumors of the pancreas and digestive tract.',
    study: 'Randomized trial',
    evidence: 'CLARINET · Progression-free survival',
    pmid: '25014687',
  }],
  ['teriparatide', {
    family: 'Bone research',
    summary: 'Teriparatide corresponds to the first 34 amino acids of human parathyroid hormone.',
    study: 'Randomized trial',
    evidence: 'New vertebral fractures',
    pmid: '11346808',
  }],
  ['terlipressin', {
    family: 'Kidney research',
    summary: 'Terlipressin is a vasopressin analogue studied in hepatorenal syndrome.',
    study: 'Randomized trial',
    evidence: 'CONFIRM · Reversal of type 1 hepatorenal syndrome',
    pmid: '33657294',
  }],
  ['carbetocin', {
    family: 'Reproductive research',
    summary: 'Carbetocin is an oxytocin analogue studied for its effects on uterine contraction after childbirth.',
    study: 'Randomized trial',
    evidence: 'Bleeding after vaginal birth',
    pmid: '29949473',
  }],
  ['goserelin', {
    family: 'Reproductive research',
    summary: 'Goserelin is a GnRH agonist studied for ovarian suppression during chemotherapy.',
    study: 'Randomized trial',
    evidence: 'Ovarian failure at two years',
    pmid: '25738668',
  }],
  ['vasopressin', {
    family: 'Circulatory research',
    summary: 'Vasopressin is a peptide hormone involved in water balance and vascular tone.',
    study: 'Randomized trial',
    evidence: 'VASST · Mortality in septic shock',
    pmid: '18305265',
  }],
  ['angiotensin-ii', {
    family: 'Circulatory research',
    summary: 'Angiotensin II is a peptide hormone that regulates vascular tone and blood pressure.',
    study: 'Randomized trial',
    evidence: 'ATHOS-3 · Vasodilatory shock',
    pmid: '28528561',
  }],
  ['pinealon', {
    family: 'Neuroscience',
    summary: 'Pinealon is a synthetic tripeptide studied in experimental models of neural stress.',
    study: 'Rat study',
    evidence: 'Researchers studied rat offspring after prenatal exposure to elevated homocysteine.',
    pmid: '22567179',
  }],
  ['carnosine', {
    family: 'Dipeptide research',
    summary: 'Carnosine is a dipeptide of beta-alanine and histidine.',
    study: 'Mouse study',
    evidence: 'The authors reported reduced liver injury in a mouse model of methotrexate exposure.',
    pmid: '43108190',
  }],
  ['petrelintide', {
    family: 'Amylin research',
    summary: 'Petrelintide is a long-acting analogue of amylin, a hormone involved in appetite regulation.',
    study: 'Drug development',
    evidence: 'The paper describes the design and stability of petrelintide.',
    pmid: '41217931',
  }],
  ['humanin', {
    family: 'Mitochondrial peptide',
    summary: 'Humanin is a small peptide encoded by mitochondrial DNA. Researchers study how its concentration in blood changes during illness and whether it reflects how cells respond to stress.',
    study: 'Observational cohort',
    evidence: 'Among 140 children with septic shock, humanin levels were higher in those with low platelets and multiple organ failure. The association lost statistical significance after adjustment for age and illness severity.',
    pmid: '37917869',
  }],
  ['kisspeptin-10', {
    family: 'Neuroendocrine signaling',
    summary: 'Kisspeptin-10 is a ten-amino-acid fragment that activates the kisspeptin receptor. This signaling pathway helps regulate reproductive hormones. Researchers also study its role in metabolism.',
    study: 'Mouse study',
    evidence: 'In female mice fed a high-fat diet, researchers observed lower food intake and blood glucose with kisspeptin-10. The study cannot establish the same effects in people.',
    pmid: '41301510',
  }],
  ['ll-37', {
    family: 'Innate immunity',
    summary: 'LL-37 is a peptide that human cells release from a larger protein called hCAP18. It participates in the innate immune response and helps cells communicate during inflammation.',
    study: 'Literature review',
    evidence: 'The authors reviewed how LL-37 interacts with membranes and influences immune cells. These findings describe biological mechanisms and do not establish clinical benefit.',
    pmid: '26556394',
  }],
  ['ara-290', {
    family: 'Tissue protection research',
    summary: 'ARA-290, also called cibinetide, is an investigational peptide derived from erythropoietin. Researchers study its effects on inflammation and tissue injury.',
    study: 'Phase 2 human trial',
    evidence: 'Eight of nine participants with diabetic macular edema completed a 12-week study. Average visual acuity did not improve, although participants reported better scores on a visual function questionnaire.',
    pmid: '32674280',
  }],
  ['apelin-13', {
    family: 'Cardiovascular signaling',
    summary: 'Apelin-13 is a short peptide that activates the apelin receptor, also called APJ. This pathway helps regulate blood vessel tone and heart function.',
    study: 'Literature review',
    evidence: 'Researchers reviewed how apelin-13 may influence inflammation and oxidative stress in vascular disease. The review does not establish that apelin-13 prevents disease in people.',
    pmid: '37716542',
  }],
  ['liraglutide', {
    family: 'GLP-1 receptor agonist',
    summary: 'Liraglutide mimics the gut hormone GLP-1. It increases insulin release when blood glucose rises and affects signals that regulate appetite.',
    study: 'Randomized human trial',
    evidence: 'In SCALE Diabetes, adults with type 2 diabetes and overweight or obesity lost more weight on average with liraglutide than with placebo over 56 weeks.',
    pmid: '26284720',
  }],
  ['mazdutide', {
    family: 'Glucagon and GLP-1 receptor agonist',
    summary: 'Mazdutide activates the glucagon and GLP-1 receptors. Researchers study its effects on metabolism and body weight.',
    study: 'Phase 3 trial',
    evidence: 'GLORY-1 compared two mazdutide groups with placebo in adults with overweight or obesity in China.',
    pmid: '40421736',
  }],
  ['survodutide', {
    family: 'Glucagon and GLP-1 receptor agonist',
    summary: 'Survodutide is an investigational peptide that activates two receptors involved in energy balance. Researchers are studying how this combination affects body weight and liver health.',
    study: 'Phase 2 human trial',
    evidence: 'In adults with overweight or obesity and no diabetes, researchers saw greater average weight loss with survodutide than with placebo over 46 weeks. Gastrointestinal side effects were more common.',
    pmid: '38330987',
  }],
  ['eloralintide', {
    family: 'Amylin receptor agonist',
    summary: 'Eloralintide is an investigational peptide that mimics amylin, a pancreatic hormone involved in the feeling of fullness during a meal.',
    study: 'Phase 2 human trial',
    evidence: 'In a 48-week randomized trial, adults with overweight or obesity who received eloralintide lost more weight on average than those who received placebo. The trial excluded people with type 2 diabetes.',
    pmid: '41207310',
  }],
  ['pramlintide', {
    family: 'Amylin analogue',
    summary: 'Pramlintide is a synthetic version of amylin. It slows the movement of food out of the stomach and helps regulate blood glucose after meals.',
    study: 'Rat study',
    evidence: 'Male rats given pramlintide ate less, mainly because their meals were smaller. This experiment examined feeding behavior in rats and cannot establish the size of an effect in people.',
    pmid: '38493922',
  }],
  ['amylin', {
    family: 'Pancreatic hormone',
    summary: 'Pancreatic beta cells release amylin alongside insulin after a meal. Also called islet amyloid polypeptide, amylin helps regulate blood glucose and signals fullness.',
    study: 'Literature review',
    evidence: 'The authors reviewed how amylin regulates glucose and how it can form deposits in pancreatic islets. The review draws on earlier studies and reports no new clinical trial.',
    pmid: '30919775',
  }],
  ['ghrp-2', {
    family: 'Growth hormone secretagogue',
    summary: 'GHRP-2, also called pralmorelin, is a synthetic peptide that stimulates growth hormone release. Researchers have also studied its effects on other pituitary hormones.',
    study: 'Rat study',
    evidence: 'In rats, GHRP-2 stimulated release of adrenocorticotropic hormone (ACTH). The authors linked most of this response to signaling from the hypothalamus.',
    pmid: '15645295',
  }],
  ['ghrp-6', {
    family: 'Growth hormone secretagogue',
    summary: 'GHRP-6 is a six-residue peptide that activates the ghrelin receptor. Researchers study its effects on growth hormone release and cellular metabolism.',
    study: 'Mouse study',
    evidence: 'In a mouse model of acute kidney injury, researchers studied a hydrogel containing GHRP-6. The results apply to that formulation and model.',
    pmid: '41327290',
  }],
  ['hexarelin', {
    family: 'Growth hormone secretagogue',
    summary: 'Hexarelin, also known as examorelin, is a synthetic peptide that stimulates growth hormone release. Researchers also study how cells respond to it after injury.',
    study: 'Rats and cultured cells',
    evidence: 'Researchers found less cell death in rats after restoring blood flow to the kidneys and in cultured kidney cells after restoring oxygen. Human benefit remains unproven.',
    pmid: '37710348',
  }],
  ['melanotan-2', {
    family: 'Melanocortin receptor agonist',
    summary: 'Melanotan II is a cyclic peptide that activates several melanocortin receptors. These receptors play different roles in pigmentation, appetite and behavior.',
    study: 'Zebrafish study',
    evidence: 'Researchers measured recognition memory and exploratory behavior in zebrafish fed a high-fat diet. The results cannot establish an effect on human cognition.',
    pmid: '37478579',
  }],
  ['nad-plus', {
    family: 'Redox coenzyme',
    summary: 'NAD+ is the oxidized form of nicotinamide adenine dinucleotide. This coenzyme accepts electrons during metabolism and helps cells convert nutrients into usable energy.',
    study: 'Mammalian cells',
    evidence: 'Researchers identified SLC25A51 as a protein that transports NAD+ into mammalian mitochondria. This study did not test whether supplementation slows aging.',
    pmid: '32906142',
  }],
  ['sermorelin', {
    family: 'Growth hormone–releasing hormone analogue',
    summary: 'Sermorelin mirrors the first 29 amino acids of growth hormone–releasing hormone. It signals the pituitary gland to release growth hormone.',
    study: 'Laboratory study',
    evidence: 'Researchers studied how sermorelin breaks down in the lab and tested whether they could detect it in urine samples. The study did not assess clinical outcomes.',
    pmid: '34665524',
  }],
  ['thymosin-alpha-1', {
    family: 'Thymic peptide',
    summary: 'Thymosin Alpha-1 is a 28-amino-acid peptide involved in immune signaling. Researchers study its synthetic form, thymalfasin, in people with low lymphocyte counts.',
    study: 'Randomized pilot trial',
    evidence: 'Among 49 people hospitalized with COVID-19, researchers found no statistically significant difference in clinical recovery between groups at either level of oxygen support.',
    pmid: '36056913',
  }],
  ['glutathione', {
    family: 'Antioxidant tripeptide',
    summary: 'Glutathione helps cells manage oxidative stress. Researchers measure both its reduced form (GSH) and its oxidized form (GSSG) to study this balance.',
    study: 'Case-control study',
    evidence: 'Researchers found lower serum GSH in 87 people with recurrent mouth ulcers than in 90 matched controls. The comparison cannot establish what caused the difference.',
    pmid: '37404670',
  }],
  ['oxytocin', {
    family: 'Peptide hormone',
    summary: 'The hypothalamus produces oxytocin, and the posterior pituitary releases it. The hormone helps coordinate uterine contractions during labor and milk release during lactation.',
    study: 'Clinical review',
    evidence: 'The authors reviewed how oxytocin affects uterine contractions during labor and why clinicians monitor both contractions and fetal heart rate.',
    pmid: '37460365',
  }],
  ['ss-31', {
    family: 'Mitochondria-targeting tetrapeptide',
    summary: 'SS-31, also called elamipretide, binds to cardiolipin in the inner mitochondrial membrane. Researchers study how that interaction affects mitochondrial function.',
    study: 'Open-label extension',
    evidence: 'Ten people with Barth syndrome entered the TAZPOWER extension. Eight reached week 168. Without a placebo group, the extension cannot isolate the effect of elamipretide.',
    pmid: '38602181',
  }],
  ['tesamorelin', {
    family: 'Growth hormone–releasing hormone analogue',
    summary: 'Tesamorelin stimulates growth hormone release. Researchers have studied changes in the distribution of body fat in people living with HIV.',
    study: 'Randomized trial',
    evidence: 'Investigators measured visceral and liver fat in people with HIV and abdominal fat accumulation. The findings apply to that study population.',
    pmid: '25038357',
  }],
  ['cjc-1295-with-dac', {
    family: 'Long-acting GHRH analogue',
    summary: 'The drug affinity complex (DAC) enables this form of CJC-1295 to bind to albumin, extending its time in circulation.',
    study: 'Human study',
    evidence: 'Researchers measured growth hormone and IGF-1 responses in healthy adults. The findings cannot be assigned to the form without DAC.',
    pmid: '16352683',
  }],
  ['pt-141', {
    family: 'Melanocortin receptor agonist',
    summary: 'PT-141, also called bremelanotide, is a cyclic peptide that activates several melanocortin receptors.',
    study: 'Phase 3 trials',
    evidence: 'Two randomized trials studied premenopausal women with hypoactive sexual desire disorder. The clinical results cannot isolate the contribution of individual receptors.',
    pmid: '31599840',
  }],
  ['kpv', {
    family: 'α-MSH fragment',
    summary: 'KPV is the three-residue sequence at the end of α-melanocyte-stimulating hormone. Researchers study how intestinal cells take it up.',
    study: 'Cell and animal models',
    evidence: 'Experiments examined transport through PepT1 in cells and intestinal inflammation in mice. Human efficacy remains uncertain.',
    pmid: '18061177',
  }],
  ['aod-9604', {
    family: 'Growth hormone fragment analogue',
    summary: 'AOD-9604 is a modified fragment of human growth hormone. Researchers have studied its effects on fat metabolism in experimental models.',
    study: 'Review',
    evidence: 'A review of peptides marketed for sports injuries discusses AOD-9604. It reports no new clinical trial outcomes for this compound.',
    pmid: '41966639',
  }],
  ['semax', {
    family: 'ACTH analogue',
    summary: 'Researchers study this synthetic seven-residue peptide in models of nerve signaling and in stroke rehabilitation.',
    study: 'Human study',
    evidence: 'A study of recovery after ischemic stroke tracked motor function, daily activities and blood levels of the protein BDNF.',
    pmid: '29798983',
  }],
  ['selank', {
    family: 'Tuftsin analogue',
    summary: 'Researchers study this synthetic peptide in relation to anxiety and signaling in the nervous system.',
    study: 'Human study',
    evidence: 'Researchers compared phenazepam alone with phenazepam plus Selank. The study did not test Selank alone.',
    pmid: '26356395',
  }],
  ['dsip', {
    family: 'Delta sleep-inducing peptide',
    summary: 'The name reflects an early hypothesis about sleep. The role of this nine-residue peptide remains unresolved. Research use only.',
    study: 'Animal study',
    evidence: 'Researchers first isolated DSIP from rabbit blood in a study of slow-wave sleep. This work cannot establish a sleep benefit in people.',
    pmid: '265572',
  }],
  ['ipamorelin', {
    family: 'Ghrelin receptor agonist',
    summary: 'Ipamorelin is a synthetic pentapeptide. Researchers study its effects on growth hormone release from the pituitary gland.',
    study: 'Preclinical research',
    evidence: 'Experiments in pituitary cells and animal models examined growth hormone release. These measurements cannot establish clinical benefit.',
    pmid: '9849822',
  }],
  ['cagrilintide', {
    family: 'Long-acting amylin analogue',
    summary: 'Cagrilintide mimics amylin, a hormone that signals fullness. It is not a GLP-1, but researchers often study it with semaglutide.',
    study: 'Human trial',
    evidence: 'A 26-week phase 2 trial compared changes in body weight across groups receiving cagrilintide, liraglutide or placebo.',
    pmid: '34798060',
  }],
  ['tirzepatide', {
    family: 'GIP and GLP-1 receptor agonist',
    summary: 'Tirzepatide activates two receptors involved in blood glucose regulation and appetite. Researchers study its effects on weight and metabolism.',
    study: 'Human trial',
    evidence: 'SURMOUNT-1 compared tirzepatide with placebo over 72 weeks in adults with obesity or overweight who did not have diabetes.',
    pmid: '35658024',
  }],
  ['retatrutide', {
    family: 'GIP, GLP-1 and glucagon receptor agonist',
    summary: 'Retatrutide is an investigational peptide that activates three receptors involved in appetite and energy metabolism.',
    study: 'Human trial',
    evidence: 'TRIUMPH-4 evaluated weight change and knee pain in adults with knee osteoarthritis and overweight or obesity.',
    pmid: '43001755',
  }],
  ['tb-500', {
    family: 'Thymosin β4 fragment',
    summary: 'TB-500 contains seven amino acids from thymosin β4. Findings about the full protein may not apply to this fragment. Research use only.',
    study: 'Laboratory and animal models',
    evidence: 'Researchers measured TB-500 and its metabolites in rats and screened them in laboratory wound models. These tests cannot establish healing in people.',
    pmid: '38382158',
  }],
  ['epitalon', {
    family: 'Synthetic tetrapeptide',
    summary: 'Researchers study how this four-residue peptide affects telomeres, the protective structures at the ends of chromosomes.',
    study: 'Cell culture',
    evidence: 'A study of human cell lines found that telomere responses varied by cell type. It did not measure lifespan in people.',
    pmid: '40908429',
  }],
  ['mots-c', {
    family: 'Mitochondrial peptide',
    summary: 'Mitochondrial DNA encodes this 16-residue peptide. Researchers study its role in energy metabolism and insulin sensitivity.',
    study: 'Animal study',
    evidence: 'Researchers studied insulin resistance and diet-related weight changes in mice. These findings cannot establish a benefit in people.',
    pmid: '25738459',
  }],
  ['semaglutide', {
    family: 'GLP-1 receptor agonist',
    summary: 'Researchers study how semaglutide affects blood glucose, body weight and cardiovascular outcomes.',
    study: 'Human trial',
    evidence: 'STEP 1 compared semaglutide with placebo over 68 weeks. Participants had overweight or obesity and did not have diabetes.',
    pmid: '33567185',
  }],
  ['bpc-157', {
    family: 'Gastric pentadecapeptide',
    summary: 'Researchers study this synthetic peptide in models of tendon, ligament and gastrointestinal injury. Research use only.',
    study: 'Animal study',
    evidence: 'Researchers studied Achilles tendon repair in rats. This experiment cannot establish whether BPC-157 improves healing in people.',
    pmid: '14554208',
  }],
  ['ghk-cu', {
    family: 'Copper-binding tripeptide',
    summary: 'This naturally occurring peptide binds copper. Researchers study the complex in skin and hair biology.',
    study: 'Cells and tissue',
    evidence: 'Researchers studied GHK-Cu and hyaluronic acid together in fibroblasts and skin samples. These tests cannot establish a clinical benefit.',
    pmid: '37062921',
  }],
])

// Use the same sentences for the monograph and the plain-text study summaries.
type Result = [subject: string, observation: string]

const studyResults = new Map<string, [Result, Result]>([
  ['38382158', [
    ['TB-500', 'did not significantly improve gap closure compared with the control.'],
    ['Ac-LKKTE', 'was the only breakdown product that significantly improved closure.'],
  ]],
  ['40908429', [
    ['Normal cells', 'showed longer telomeres and higher telomerase activity.'],
    ['Breast cancer cell lines', 'also showed longer telomeres, linked to a different pathway called alternative lengthening of telomeres.'],
  ]],
  ['25738459', [
    ['In aging mice,', 'MOTS-c prevented the decline in insulin sensitivity.'],
    ['In mice fed a high-fat diet,', 'MOTS-c prevented insulin resistance and diet-induced obesity.'],
  ]],
  ['265572', [
    ['Synthetic DSIP', 'significantly increased both delta waves and sleep spindles in rabbit brain recordings.'],
    ['The eight other peptides', 'did not show the same significant increase in both patterns.'],
  ]],
  ['18061177', [
    ['In cultured cells,', 'KPV reduced inflammatory signaling and the release of inflammatory proteins called cytokines.'],
    ['In mice with colitis,', 'KPV reduced the expression of genes for inflammatory cytokines.'],
  ]],
])

function resultSummary(pmid: string) {
  return studyResults.get(pmid)!.map(row => row.join(' ')).join(' ')
}

// Key the interpretation to the publication so a changed PMID cannot inherit it.
export const readings = new Map([
  ['22072637', {
    design: 'Animal study',
    subject: 'Body fat and kidney function',
    details: 'Obese monkeys · Imaging and metabolic measurements',
    finding: 'The researchers reported reduced white fat and improved insulin sensitivity in obese monkeys. They also observed reversible changes in kidney tubule function.',
    limit: 'The kidney findings raise a safety question. The study cannot establish safety or weight loss in people.',
    citation: 'Barnhart et al. · Sci Transl Med · 2011',
  }],
  ['43165142', {
    design: 'Animal study',
    subject: 'Markers of pancreatic inflammation',
    details: 'Mouse model · Pancreatic swelling and serum enzymes',
    finding: 'The researchers observed pancreatic swelling and increased serum amylase and lipase activity in mice exposed to caerulein.',
    limit: 'Caerulein served as a research tool to induce inflammation. The study did not test it as a treatment for pancreatitis.',
    citation: 'Hosomi et al. · J Biochem · 2026',
  }],
  ['37035833', {
    design: 'Animal study',
    subject: 'Learning after short-term sleep loss',
    details: 'Sleep-deprived mice · Learning and hippocampal markers',
    finding: 'The researchers observed an acute learning deficit in sleep-deprived mice given saline. They did not observe that deficit in sleep-deprived mice given GHK.',
    limit: 'The experiment involved mice and short-term sleep loss. It cannot establish cognitive benefits in people or effects of GHK-Cu.',
    citation: 'Rosenfeld et al. · Aging Pathobiol Ther · 2023',
  }],
  ['25890780', {
    design: 'Comparative study',
    subject: 'Ovarian follicle changes',
    details: '12 Holstein cattle · Four-period crossover study',
    finding: 'The authors found no statistically significant difference between gonadorelin and the other regimens in the proportion of dominant follicles that disappeared.',
    limit: 'A small study without a statistically significant difference does not establish equivalence. The outcome concerned cattle.',
    citation: 'Picard-Hagen et al. · Theriogenology · 2015',
  }],
  ['1207728', {
    design: 'Analytical study',
    subject: 'Identifying the two enkephalin sequences',
    details: 'Peptide sequencing and mass spectrometry',
    finding: 'The authors identified two peptides in natural enkephalin that differed at the last amino acid. One ended in leucine and the other in methionine.',
    limit: 'The comparison established molecular identity. It did not measure pain relief or safety in patients.',
    citation: 'Hughes et al. · Nature · 1975',
  }],
  ['1901393', {
    design: 'Literature review',
    subject: 'Hormonal regulation of peptide levels',
    details: 'Hypothalamus and pituitary · Experimental models',
    finding: 'The review described changes in met-enkephalin levels that varied with the hormonal intervention and the pituitary region examined.',
    limit: 'These experiments measured peptide concentrations in tissues. They cannot predict symptom changes in people.',
    citation: 'Tang · Neuroendocrinology · 1991',
  }],
  ['14507421', {
    design: 'Literature review',
    subject: 'Receptor signaling and distribution',
    details: 'Somatostatin receptors · Pharmacology and anatomy',
    finding: 'The review describes how somatostatin receptors transmit signals through G proteins and how receptor distribution varies across tissues.',
    limit: 'The review covers multiple ligands and receptor subtypes. Findings for synthetic analogs cannot be assigned to somatostatin-14 alone.',
    citation: 'Møller et al. · Biochim Biophys Acta · 2003',
  }],
  ['1300740', {
    design: 'Animal study',
    subject: 'Tumor occurrence in rats',
    details: 'Female rats · Long-term radiation exposure model',
    finding: 'The authors reported fewer tumors in exposed rats that received thymogen than in exposed rats that did not.',
    limit: 'This 1992 animal experiment does not establish cancer prevention in people. The abstract provides no absolute tumor counts.',
    citation: 'Anisimov et al. · Vopr Onkol · 1992',
  }],
  ['39518916', {
    design: 'Cell study',
    subject: 'Dendrite growth in cultured neurons',
    details: 'Induced neurons from skin cells of older donors',
    finding: 'The authors reported increased dendrite length with all three peptides tested, including KED. Neither tripeptide changed mitochondrial or lysosomal activity.',
    limit: 'The reported reduction in oxidative DNA damage concerned EDR, a different peptide. The cell study did not measure cognition.',
    citation: 'Kraskovskaya et al. · Int J Mol Sci · 2024',
  }],
  ['12420071', {
    design: 'Intestinal tissue study',
    subject: 'Glucose transport in intestinal tissue',
    details: 'Aged rats · Isolated segments of the small intestine',
    finding: 'The researchers reported increased passive glucose accumulation in tissue from the distal small intestine of rats given Vilon. The pattern differed across intestinal regions.',
    limit: 'The experiment measured transport in isolated tissue. It did not establish an effect on blood glucose in people.',
    citation: 'Khavinson et al. · Bull Exp Biol Med · 2002',
  }],
  ['42134073', {
    design: 'Analytical study',
    subject: 'Measuring angiotensin I in plasma',
    details: 'Human plasma · Ten analytes',
    finding: 'Researchers measured angiotensins I and II alongside eight adrenal steroids. The assay met its validation criteria for all ten analytes.',
    limit: 'The study evaluated assay performance. It did not establish diagnostic accuracy for individual causes of hypertension.',
    citation: 'Yin et al. · J Chromatogr B Analyt Technol Biomed Life Sci · 2026',
  }],
  ['41178473', {
    design: 'Literature review',
    subject: 'Oxidative stress and the B2 receptor',
    details: 'Cell signaling across different tissues',
    finding: 'The authors describe how B2 receptor activation can increase reactive oxygen species in some settings and support antioxidant defenses in others.',
    limit: 'The direction of the response depends on the tissue and timing. The review cannot predict an individual clinical outcome.',
    citation: 'Zhao et al. · Ann Med · 2025',
  }],
  ['21240358', {
    design: 'Laboratory study',
    subject: 'DNA melting temperature',
    details: 'Isolated DNA from calf thymus and mouse liver',
    finding: 'Within a narrow range of peptide-to-DNA ratios, the researchers measured a 3.1 °C increase in DNA melting temperature.',
    limit: 'The experiment measured the thermal stability of isolated DNA. It did not test lung function or disease outcomes.',
    citation: 'Monaselidze et al. · Bull Exp Biol Med · 2011',
  }],
  ['2109679', {
    design: 'Literature review',
    subject: 'Pituitary responses over time',
    details: 'Review of pharmacology and clinical studies',
    finding: 'The authors describe an initial rise in gonadotropin release followed by reversible pituitary desensitization with repeated exposure.',
    limit: 'This 1990 review predates many current treatments and cannot establish their comparative effectiveness.',
    citation: 'Brogden et al. · Drugs · 1990',
  }],
  ['25376170', {
    design: 'Animal study',
    subject: 'Heart rate and drug exposure',
    details: 'Ten horses · Plasma concentrations and heart rate',
    finding: 'The researchers observed transient excitation and an increase in heart rate after intravenous exposure in horses.',
    limit: 'The study describes an acute response in horses. It cannot establish safety or pain relief in people.',
    citation: 'Robinson et al. · J Vet Pharmacol Ther · 2015',
  }],
  ['25674052', {
    design: 'Animal study',
    subject: 'Sensory hair cells in zebrafish',
    details: 'Larval zebrafish · Lateral line model',
    finding: 'Dihexa reduced hair cell loss after exposure to two antibiotics in this model. Blocking hepatocyte growth factor signaling weakened the effect.',
    limit: 'The study measured survival of sensory cells in fish. It did not measure hearing in people.',
    citation: 'Uribe et al. · Front Cell Neurosci · 2015',
  }],
  ['41953732', {
    design: 'Animal study',
    subject: 'Hormone changes during puberty',
    details: '24 ewe lambs · Ages 4 to 10 months',
    finding: 'Plasma neurokinin B and kisspeptin concentrations rose with age as ovarian activity began in both groups of lambs.',
    limit: 'The observations cannot establish whether neurokinin B caused the onset of ovulation or predict pubertal timing in people.',
    citation: 'Szysiak et al. · J Vet Res · 2026',
  }],
  ['42976971', {
    design: 'Literature review',
    subject: 'Neurotensin receptors and pain',
    details: 'Published online in 2026 · 2027 journal issue',
    finding: 'The review describes how signaling through the NTSR1 and NTSR2 receptors can modulate pain responses in preclinical models.',
    limit: 'Most evidence came from preclinical studies. Comparative safety and pain relief in patients remain uncertain.',
    citation: 'Xu et al. · Neurosci Biobehav Rev · 2027',
  }],
  ['34665524', {
    design: 'Analytical study',
    subject: 'Detecting growth hormone–releasing hormone analogs',
    details: 'Four analogs · Laboratory samples',
    finding: 'Researchers identified 19 major metabolites across four analogs and tested a detection method in urine samples fortified with reference compounds.',
    limit: 'The count covers all four analogs. The study did not measure clinical outcomes for sermorelin.',
    citation: 'Memdouh et al. · Drug Test Anal · 2021',
  }],
  ['42932923', {
    design: 'Literature review',
    subject: 'Neural control of breathing',
    details: 'Respiratory rhythm and responses to carbon dioxide',
    finding: 'The review describes how substance P modulates breathing rhythm and responses to carbon dioxide across several brain regions.',
    limit: 'The effects vary across neural circuits. The review does not establish a treatment effect in respiratory disease.',
    citation: 'Parks et al. · Am J Physiol Lung Cell Mol Physiol · 2026',
  }],
  ['31599840', {
    design: 'Phase 3 trials',
    subject: 'RECONNECT · Desire and related distress',
    details: '1,267 premenopausal women randomized · 24 weeks',
    finding: 'In two placebo-controlled trials, women with hypoactive sexual desire disorder reported greater improvement in sexual desire and related distress with bremelanotide than with placebo.',
    limit: 'The analysis of effectiveness included 1,202 participants. Most were White and enrolled in the United States, which limits generalization to other populations.',
    citation: 'Kingsberg et al. · Obstet Gynecol · 2019',
  }],
  ['36404242', {
    design: 'Retrospective study',
    subject: 'Clinical and biochemical measures of puberty',
    details: '48 transgender and gender-diverse young people',
    finding: 'All participants reported suppression of pubertal progression. The difference between formulations in the proportion of hormone tests meeting the suppression threshold was not statistically significant.',
    limit: 'Half the participants also received gender-affirming hormones. Some switched formulations during the study. The comparison cannot establish equivalence.',
    citation: 'Eitel et al. · J Adolesc Health · 2023',
  }],
  ['42438996', {
    design: 'Retrospective study',
    subject: 'Upper gastrointestinal bleeding after coronary intervention',
    details: '334 patients at one center · 69 with bleeding',
    finding: 'Patients who experienced upper gastrointestinal bleeding during dual antiplatelet therapy had higher serum gastrin-17 levels than those without bleeding.',
    limit: 'Medication use affected model performance. This association cannot establish whether gastrin-17 predicts bleeding in other patient groups.',
    citation: 'Yao et al. · Cardiovasc Ther · 2026',
  }],
  ['20053189', {
    design: 'Literature review',
    subject: 'Testosterone suppression in prostate cancer',
    details: 'Review of clinical studies of GnRH antagonists',
    finding: 'The authors described a rapid fall in testosterone with abarelix and degarelix without the initial rise seen with GnRH agonists.',
    limit: 'The review focused on hormone levels and short-term complications. Those outcomes cannot establish a long-term survival advantage.',
    citation: 'Kirby et al. · BJU Int · 2009',
  }],
  ['35489649', {
    design: 'Literature review',
    subject: 'Blood pressure regulation and metabolism',
    details: 'Review of central and peripheral signaling',
    finding: 'The authors described how angiotensin III acts in the brain to influence blood pressure and examined a possible role in metabolic disease.',
    limit: 'The proposed metabolic role remains a research question. The review does not establish a benefit for people with metabolic disease.',
    citation: 'O’Connor et al. · Peptides · 2022',
  }],
  ['39857655', {
    design: 'Electrophysiology study',
    subject: 'Electrical responses in cortical neurons',
    details: 'Rat prefrontal cortex · Pyramidal cells',
    finding: 'Angiotensin IV reduced electrical currents evoked by NMDA in a subset of pyramidal neurons. The effect persisted when researchers isolated the cells from synaptic input.',
    limit: 'The experiment measured currents in rat neurons. It did not measure learning or memory in people.',
    citation: 'Papp et al. · Biomedicines · 2024',
  }],
  ['42776684', {
    design: 'Analytical study',
    subject: 'Measuring anserine and carnosine in food',
    details: 'Chicken, pork, beef and buffalo meat samples',
    finding: 'Among the samples tested, white-feather Nin-Kaset chicken contained the most anserine. Pork contained the most carnosine.',
    limit: 'These measurements describe the foods tested. They do not show how much people absorb or whether consumption affects health.',
    citation: 'Kaewkhow et al. · Methods Protoc · 2026',
  }],
  ['40077698', {
    design: 'Literature review',
    subject: 'Muscle recovery and exercise performance',
    details: 'Narrative review of histidine-containing compounds',
    finding: 'The authors found limited evidence from animal models linking balenine to muscle regeneration and antioxidant defenses.',
    limit: 'The studies differed in their methods and in the compounds they examined. The review could not establish that balenine improves exercise performance in humans.',
    citation: 'Jędrejko et al. · Nutrients · 2025',
  }],
  ['42887002', {
    design: 'Literature review',
    subject: 'Bicarbonate secretion beyond digestion',
    details: 'Review of digestive and kidney physiology',
    finding: 'The authors described how secretin signaling in the pancreas, bile ducts and kidneys may help regulate pH after meals.',
    limit: 'The review examined physiological mechanisms. It cannot establish whether changing secretin signaling improves clinical outcomes.',
    citation: 'Andersen et al. · Annu Rev Physiol · 2026',
  }],
  ['42779250', {
    design: 'Mouse tissue study',
    subject: 'Age and neurokinin A release in the colon',
    details: 'Colon tissue and fecal samples from female mice aged 5 and 22 months',
    finding: 'Colon tissue from older mice released a smaller share of its neurokinin A content than tissue from younger mice, averaging 30% versus 65%.',
    limit: 'The study compared two age groups of mice. It did not validate a stool test for bowel dysfunction in people.',
    citation: 'Miller et al. · Neurogastroenterol Motil · 2026',
  }],
  ['41142490', {
    design: 'Prospective cohort',
    subject: 'Adverse events during ovarian stimulation',
    details: '1,025 women in China · 16 centers',
    finding: 'Investigators recorded adverse events in 124 participants (12.1%). They attributed events in 13 participants (1.3%) to ganirelix.',
    limit: 'Everyone received ganirelix. Without a comparison group, the study cannot establish how much risk the drug added.',
    citation: 'Li et al. · Womens Health Rep (New Rochelle) · 2025',
  }],
  ['34874343', {
    design: 'Retrospective study',
    subject: 'Gallbladder emptying on imaging',
    details: '302 patients · Retrospective scan review',
    finding: 'By 30 minutes, 77.2% of patients had reached the study threshold for a normal gallbladder ejection fraction.',
    limit: 'Researchers analyzed existing scans. A shorter examination would need prospective validation in other patients.',
    citation: 'Vasireddi et al. · Clin Nucl Med · 2022',
  }],
  ['16352683', {
    design: 'Randomized trials',
    subject: 'Growth hormone and IGF-1 levels',
    details: 'Healthy adults aged 21–61 · Two placebo-controlled trials',
    finding: 'Mean growth hormone levels rose for at least six days and mean IGF-1 levels for nine to eleven days after a single administration of long-acting CJC-1295.',
    limit: 'The trials measured hormone levels in healthy adults. They cannot establish long-term health benefits or effects of the version without DAC.',
    citation: 'Teichman et al. · J Clin Endocrinol Metab · 2006',
  }],
  ['36056913', {
    design: 'Randomized pilot trial',
    subject: 'Recovery among patients with COVID-19',
    details: '49 hospitalized patients · Open-label trial',
    finding: 'Neither oxygen-support subgroup showed a statistically significant difference in clinical recovery between thymalfasin and standard care.',
    limit: 'The small groups yielded wide confidence intervals. A change in immune cell counts in one subgroup does not establish faster recovery.',
    citation: 'Shehadeh et al. · J Infect Dis · 2023',
  }],
  ['1531576', {
    design: 'Literature review',
    subject: 'Side effects in endometriosis studies',
    details: 'Review of nafarelin and danazol studies',
    finding: 'The review described hot flashes more often with nafarelin and highlighted weight gain among the androgenic effects of danazol.',
    limit: 'The review discussed how symptoms could affect satisfaction. It did not establish which treatment patients preferred.',
    citation: 'Burry · Am J Obstet Gynecol · 1992',
  }],
  ['37716542', {
    design: 'Literature review',
    subject: 'Vascular signaling and inflammation',
    details: 'Review of vascular disease research',
    finding: 'The authors described links between apelin-13 signaling, lower oxidative stress and reduced inflammation in experimental models.',
    limit: 'These mechanisms do not establish that apelin-13 prevents vascular disease in people.',
    citation: 'Zeng et al. · Curr Probl Cardiol · 2024',
  }],
  ['37460365', {
    design: 'Literature review',
    subject: 'Labor duration and cesarean delivery',
    details: 'Review of labor management trials',
    finding: 'Some approaches shortened labor. Most studies found no difference in cesarean delivery rates between the groups they compared.',
    limit: 'Several trials combined oxytocin with other interventions. Their results cannot isolate the contribution of oxytocin alone.',
    citation: 'Hermesch et al. · Am J Obstet Gynecol · 2024',
  }],
  ['37478579', {
    design: 'Zebrafish study',
    subject: 'Recognition memory and exploratory behavior',
    details: 'Zebrafish · Three weeks of dietary exposure',
    finding: 'Zebrafish on a high-fat diet showed poorer recognition memory and less exploration. Fish that also received melanotan II performed similarly to controls.',
    limit: 'These behavioral tests in fish cannot establish cognitive or emotional effects in people.',
    citation: 'Wekwejt et al. · Biomed Pharmacother · 2023',
  }],
  ['15645295', {
    design: 'Animal and cell study',
    subject: 'Release of adrenocorticotropic hormone (ACTH)',
    details: 'Conscious rats and isolated rat pituitary cells',
    finding: 'GHRP-2 raised circulating ACTH in rats. Researchers detected no increase in ACTH release from isolated pituitary cells.',
    limit: 'The two models differed in their responses. Neither establishes the size or duration of a response in people.',
    citation: 'Hirotani et al. · Naunyn Schmiedebergs Arch Pharmacol · 2005',
  }],
  ['11245256', {
    design: 'NMR spectroscopy',
    subject: 'How surroundings affect peptide shape',
    details: 'Water and a model membrane system',
    finding: 'Kassinin favored an extended chain in water. In a membrane model, the central and C-terminal regions formed a helix.',
    limit: 'The model approximates part of a membrane environment. It cannot show how the peptide acts at a receptor in living tissue.',
    citation: 'Grace et al. · J Biomol Struct Dyn · 2001',
  }],
  ['32674280', {
    design: 'Phase 2 trial',
    subject: 'Diabetic macular edema',
    details: '9 enrolled · 8 completed 12 weeks',
    finding: 'Average visual acuity and central retinal thickness did not improve. Participants reported better scores on a visual function questionnaire.',
    limit: 'The small study had no control group. The questionnaire result cannot establish that cibinetide improved vision.',
    citation: 'Lois et al. · J Clin Med · 2020',
  }],
  ['23417317', {
    design: 'Randomized trial',
    subject: 'Wrinkles around the eyes',
    details: '60 participants in China · 4 weeks',
    finding: 'The researchers reported a response rate of 48.9% with topical Argireline and 0% with placebo on a subjective assessment of wrinkles.',
    limit: 'The percentage describes the assessment response rate. It does not measure the decrease in wrinkle depth or show whether changes lasted.',
    citation: 'Wang et al. · Am J Clin Dermatol · 2013',
  }],
  ['25230094', {
    design: 'Randomized trial',
    subject: 'Repigmentation in vitiligo',
    details: '55 adults · Skin phototypes III to VI',
    finding: 'Participants who received afamelanotide with narrowband UV-B phototherapy regained pigment faster than those who received phototherapy alone.',
    limit: 'Both groups received phototherapy. The trial cannot estimate the effect of afamelanotide alone.',
    citation: 'Lim et al. · JAMA Dermatol · 2015',
  }],
  ['35947347', {
    design: 'Phase 3 trial',
    subject: 'Estradiol suppression in endometriosis',
    details: '300 women in China · 24 centers',
    finding: 'At week 12, more than 98% of each group met the estradiol suppression threshold. The three-month formulation met the noninferiority criterion against the one-month formulation.',
    limit: 'The trial was open label. The primary endpoint measured hormone suppression, which cannot establish equivalent long-term pain relief.',
    citation: 'Li et al. · Adv Ther · 2022',
  }],
  ['25785049', {
    design: 'Observational study',
    subject: 'Ghrelin measurements after acute stroke',
    details: '30 patients · 30 control volunteers',
    finding: 'Urinary acylated ghrelin differed between groups. The researchers found no significant group differences for either form of ghrelin in serum.',
    limit: 'This small comparison did not establish diagnostic accuracy or show whether ghrelin levels changed before the stroke.',
    citation: 'Seyhanli et al. · Int J Clin Exp Med · 2015',
  }],
  ['36044317', {
    design: 'Randomized trial',
    subject: 'COVID-19 respiratory failure',
    details: '196 patients · 10 US hospitals',
    finding: 'The groups did not differ significantly on the primary outcome of survival without respiratory failure at day 60. The odds ratio for aviptadil versus placebo was 1.6 (95% CI 0.86–3.11).',
    limit: 'The confidence interval includes no difference. A separate survival analysis cannot establish a benefit on the combined primary outcome.',
    citation: 'Youssef et al. · Crit Care Med · 2022',
  }],
  ['32686917', {
    design: 'Mouse study',
    subject: 'Heart and kidney function after infarction',
    details: 'Mice · Four weeks of observation',
    finding: 'Mice given Apela had higher left ventricular ejection fractions than controls at two and four weeks. Several markers of kidney injury were lower at four weeks.',
    limit: 'The researchers induced heart injury in mice. The study cannot establish how people recover after a heart attack.',
    citation: 'Pan et al. · J Cell Mol Med · 2020',
  }],
  ['39614598', {
    design: 'Crossover study',
    subject: 'Short-term blood glucose response',
    details: '6 healthy cats · Randomized crossover',
    finding: 'Median blood glucose rose from 101 to 137.5 mg/dL 15 minutes after nasal glucagon. The authors reported no significant change with placebo.',
    limit: 'The cats were healthy. The study did not evaluate recovery from a hypoglycemic episode in diabetic animals or humans.',
    citation: 'Cohen et al. · J Feline Med Surg · 2024',
  }],
  ['26683629', {
    design: 'Literature review',
    subject: 'Pubertal suppression with histrelin implants',
    details: 'Pediatric studies · Central precocious puberty',
    finding: 'The review described suppression of reproductive hormone signaling within a month of implantation. Some studies reported suppression lasting two years.',
    limit: 'Evidence on recovery after implant removal was limited. Predicted adult height is an estimate and may differ from final measured height.',
    citation: 'Eugster · Endocr Dev · 2016',
  }],
  ['40728007', {
    design: 'Systematic review',
    subject: 'Bedwetting in children',
    details: '16 studies · 1,267 participants in this analysis',
    finding: 'The Cochrane review estimated 1.81 fewer wet nights per week with desmopressin than with placebo (95% CI 1.39 to 2.24 fewer).',
    limit: 'The authors rated this estimate as low certainty. Only 16 of the 95 studies in the review contributed to this outcome.',
    citation: 'Hahn et al. · Cochrane Database Syst Rev · 2025',
  }],
  ['28910237', {
    design: 'Randomized trial',
    subject: 'EXSCEL · Cardiovascular events',
    details: '14,752 patients · Median follow-up of 3.2 years',
    finding: 'Cardiovascular death, nonfatal heart attack or nonfatal stroke occurred in 11.4% of the extended-release exenatide group and 12.2% of the placebo group.',
    limit: 'Exenatide met the cardiovascular safety criterion. The trial did not establish superiority over placebo.',
    citation: 'Holman et al. · N Engl J Med · 2017',
  }],
  ['19704057', {
    design: 'Randomized trial',
    subject: 'PROMID · Metastatic midgut tumors',
    details: '85 patients · Interim analysis',
    finding: 'Median time to tumor progression was 14.3 months with long-acting octreotide and 6 months with placebo.',
    limit: 'Only 16 deaths had occurred at this analysis. The study could not establish an overall survival benefit.',
    citation: 'Rinke et al. · J Clin Oncol · 2009',
  }],
  ['25014687', {
    design: 'Randomized trial',
    subject: 'CLARINET · Progression-free survival',
    details: '204 patients · 96-week study',
    finding: 'Median progression-free survival was 18 months with placebo. Fewer than half of the lanreotide group had experienced progression or death by the analysis.',
    limit: 'Most participants had stable disease before enrollment. Results may differ for rapidly progressing tumors.',
    citation: 'Caplin et al. · N Engl J Med · 2014',
  }],
  ['11346808', {
    design: 'Randomized trial',
    subject: 'New vertebral fractures',
    details: '1,637 women · Median observation of 21 months',
    finding: 'Researchers reported new vertebral fractures in 5% and 4% of women in the two parathyroid hormone groups, compared with 14% in the placebo group.',
    limit: 'All participants were postmenopausal and had previous vertebral fractures. The study did not assess prevention of a first vertebral fracture.',
    citation: 'Neer et al. · N Engl J Med · 2001',
  }],
  ['33657294', {
    design: 'Randomized trial',
    subject: 'CONFIRM · Reversal of type 1 hepatorenal syndrome',
    details: '300 adults with cirrhosis',
    finding: 'Verified reversal occurred in 32% of the terlipressin group and 17% of the placebo group. Investigators strongly recommended albumin in both groups.',
    limit: 'The outcome measured kidney function. Serious adverse events included respiratory failure with terlipressin.',
    citation: 'Wong et al. · N Engl J Med · 2021',
  }],
  ['29949473', {
    design: 'Randomized trial',
    subject: 'Bleeding after vaginal birth',
    details: '29,645 women · 10 countries',
    finding: 'Blood loss of at least 500 mL or use of additional uterotonic drugs occurred in 14.5% of the heat-stable carbetocin group and 14.4% of the oxytocin group.',
    limit: 'Carbetocin met the noninferiority criterion for this combined outcome. The study could not confirm noninferiority for blood loss of at least 1,000 mL.',
    citation: 'Widmer et al. · N Engl J Med · 2018',
  }],
  ['25738668', {
    design: 'Randomized trial',
    subject: 'Ovarian failure at two years',
    details: '257 women randomized · 135 with complete outcome data',
    finding: 'Among women with complete data, 8% had ovarian failure after chemotherapy with goserelin, compared with 22% after chemotherapy alone.',
    limit: 'Missing outcomes limit the estimate. The trial enrolled premenopausal women with hormone receptor-negative breast cancer.',
    citation: 'Moore et al. · N Engl J Med · 2015',
  }],
  ['18305265', {
    design: 'Randomized trial',
    subject: 'VASST · Mortality in septic shock',
    details: '778 patients · 28-day endpoint',
    finding: 'Mortality at day 28 was 35.4% with vasopressin and 39.3% with norepinephrine. The difference was not statistically significant.',
    limit: 'Both groups also received conventional vasopressors. The study did not test vasopressin alone.',
    citation: 'Russell et al. · N Engl J Med · 2008',
  }],
  ['28528561', {
    design: 'Randomized trial',
    subject: 'ATHOS-3 · Vasodilatory shock',
    details: '344 randomized · 321 included in the analysis',
    finding: 'At three hours, 69.9% of the angiotensin II group and 23.4% of the placebo group met the blood pressure response criterion without an increase in background vasopressors.',
    limit: 'A short-term blood pressure response does not establish a survival benefit.',
    citation: 'Khanna et al. · N Engl J Med · 2017',
  }],
  ['29798983', {
    design: 'Clinical study',
    subject: 'Recovery after ischemic stroke',
    details: '110 patients · Early or later rehabilitation',
    finding: 'Patients receiving Semax had higher plasma BDNF levels and improved faster on the Barthel Index, a measure of independence in daily activities.',
    limit: 'Rehabilitation timing also influenced recovery. The abstract does not describe random assignment to Semax.',
    citation: 'Gusev et al. · Zh Nevrol Psikhiatr Im S S Korsakova · 2018',
  }],
  ['26356395', {
    design: 'Clinical comparison',
    subject: 'Anxiety and tolerability',
    details: '70 patients · Two treatment groups',
    finding: 'The authors reported earlier improvement on the Hamilton depression scale and fewer adverse effects with Selank plus phenazepam than with phenazepam alone.',
    limit: 'Both groups received phenazepam. This study cannot establish how Selank performs on its own.',
    citation: 'Medvedev et al. · Zh Nevrol Psikhiatr Im S S Korsakova · 2015',
  }],
  ['265572', {
    design: 'Animal study',
    subject: 'Delta waves and sleep spindles',
    details: '58 rabbits including controls',
    finding: resultSummary('265572'),
    limit: 'The study measured brain waves in rabbits. It did not evaluate sleep quality or insomnia in people.',
    citation: 'Schoenenberger and Monnier · Proc Natl Acad Sci U S A · 1977',
  }],
  ['22567179', {
    design: 'Animal study',
    subject: 'Learning and spatial orientation',
    details: 'Rat offspring · Prenatal metabolic stress',
    finding: 'Offspring of rats exposed to Pinealon during pregnancy performed better on spatial learning tasks. Their isolated nerve cells also showed less oxidative damage.',
    limit: 'The study examined a specific prenatal stress model. It cannot establish effects on memory or aging in adults.',
    citation: 'Arutjunyan et al. · Int J Clin Exp Med · 2012',
  }],
  ['38602181', {
    design: 'Open-label extension',
    subject: 'TAZPOWER',
    details: 'Barth syndrome · 10 participants',
    finding: 'Eight participants reached week 168. The authors reported a 96.1 m increase in six-minute walking distance from the start of the extension.',
    limit: 'Everyone in the extension received elamipretide. Without a concurrent control group, the change cannot be attributed to the drug alone.',
    citation: 'Thompson et al. · Genet Med · 2024',
  }],
  ['37404670', {
    design: 'Case-control study',
    subject: 'Glutathione in blood',
    details: '87 patients · 90 matched controls',
    finding: 'People with recurrent minor mouth ulcers had lower serum levels of reduced glutathione and higher levels of oxidized glutathione than healthy controls.',
    limit: 'The comparison cannot show whether these differences preceded the ulcers or whether supplementation affects recurrence.',
    citation: 'Zhang et al. · J Dent Sci · 2023',
  }],
  ['43108190', {
    design: 'Mouse study',
    subject: 'Markers of liver injury',
    details: '30 male mice · Five groups',
    finding: 'In mice exposed to methotrexate, the group receiving carnosine alongside it showed lower liver enzyme activity and less tissue damage than mice receiving methotrexate alone.',
    limit: 'The study examined drug-induced injury in mice. It did not measure liver health or longevity in people.',
    citation: 'Sheikhhayat et al. · Naunyn Schmiedebergs Arch Pharmacol · 2026',
  }],
  ['41217931', {
    design: 'Laboratory study',
    subject: 'Stability of an amylin analogue',
    details: 'Chemical and biological assays',
    finding: 'The authors reported that petrelintide retained biological activity while remaining stable enough for formulation near neutral pH.',
    limit: 'Stability and activity in these tests cannot predict the amount or duration of weight change in people.',
    citation: 'Fischer Munch et al. · J Med Chem · 2025',
  }],
  ['25038357', {
    design: 'Randomized trial',
    subject: 'Visceral fat in adults with HIV',
    details: '50 participants randomized · 6 months',
    finding: 'Mean visceral fat area changed by −34 cm² with tesamorelin and +8 cm² with placebo. The estimated difference was −42 cm² (95% CI −71 to −14).',
    limit: 'Participants had HIV and abdominal fat accumulation. The trial did not establish whether the change reduced long-term health risks.',
    citation: 'Stanley et al. · JAMA · 2014',
  }],
  ['30919775', {
    design: 'Literature review',
    subject: 'Amylin and glucose regulation',
    details: 'Pancreatic function and protein aggregation',
    finding: 'The authors described how beta cells release amylin alongside insulin and how amylin can form aggregates in pancreatic islets.',
    limit: 'This review summarizes earlier work. It provides no new trial comparing native amylin with an analogue.',
    citation: 'Ling et al. · Curr Protein Pept Sci · 2019',
  }],
  ['37062921', {
    design: 'Lab study',
    subject: 'Collagen IV in skin samples',
    details: 'Cultured fibroblasts and isolated skin',
    finding: 'The strongest GHK-Cu and hyaluronic acid combination produced a 25.4-fold increase in the collagen IV signal in cells and a 2.03-fold increase in skin samples.',
    limit: 'The study did not measure visible changes in people. These figures cannot establish the effect of GHK-Cu alone.',
    citation: 'Jiang et al. · J Cosmet Dermatol · 2023',
  }],
  ['38382158', {
    design: 'Lab study',
    subject: 'Wound closure in cultured cells',
    details: 'Fibroblasts · TB-500 and its breakdown products',
    finding: resultSummary('38382158'),
    limit: 'This cell experiment cannot establish whether TB-500 improves wound healing in people.',
    citation: 'Rahaman et al. · J Chromatogr B · 2024',
  }],
  ['25738459', {
    design: 'Mouse study',
    subject: 'Insulin sensitivity',
    details: 'Mice · Aging and high-fat diet models',
    finding: resultSummary('25738459'),
    limit: 'The study examined prevention in mice. It cannot establish whether MOTS-c reverses insulin resistance in people.',
    citation: 'Lee et al. · Cell Metab · 2015',
  }],
  ['40908429', {
    design: 'Cell study',
    subject: 'Telomere length',
    details: 'Normal cells and breast cancer cell lines',
    finding: resultSummary('40908429'),
    limit: 'Telomere length in cultured cells cannot show whether people live longer or whether long-term use is safe.',
    citation: 'Al-Dulaimi et al. · Biogerontology · 2025',
  }],
  ['9849822', {
    design: 'Animal study',
    subject: 'Growth hormone release',
    details: 'Hormone responses in pigs',
    finding: 'Ipamorelin stimulated growth hormone release. ACTH and cortisol levels did not differ significantly from those seen with growth hormone–releasing hormone.',
    limit: 'The comparison measured hormone responses in pigs. It cannot establish long-term safety in humans.',
    citation: 'Raun et al. · Eur J Endocrinol · 1998',
  }],
  ['18061177', {
    design: 'Cells and mice',
    subject: 'Inflammatory signaling',
    details: 'Intestinal cells and two mouse models of colitis',
    finding: resultSummary('18061177'),
    limit: 'These experiments did not measure symptoms or remission in people with inflammatory bowel disease.',
    citation: 'Dalmasso et al. · Gastroenterology · 2008',
  }],
  ['41301510', {
    design: 'Mouse study',
    subject: 'Energy intake and glucose',
    details: 'Female mice · 21 days',
    finding: 'In mice fed a high-fat diet, kisspeptin-10 reduced energy intake, blood glucose and body weight to levels seen in controls fed a standard diet.',
    limit: 'The study followed female mice for three weeks. It did not test whether the changes persisted afterward.',
    citation: 'Sridhar et al. · Biomolecules · 2025',
  }],
  ['41327290', {
    design: 'Mouse study',
    subject: 'Kidney cell survival',
    details: 'Mice with acute kidney injury · GHRP-6 hydrogel',
    finding: 'The researchers reported higher survival of kidney tubule cells under reduced blood flow. They linked the effect to changes in cellular signaling and metabolism.',
    limit: 'The study tested a specific hydrogel. Its findings cannot establish the effects of other GHRP-6 formulations in patients.',
    citation: 'Zhao et al. · J Nanobiotechnology · 2025',
  }],
  ['37710348', {
    design: 'Rats and cells',
    subject: 'Kidney injury after blood flow returns',
    details: 'Rat kidneys and cultured kidney cells',
    finding: 'Hexarelin reduced programmed cell death in rat kidneys after blood flow was interrupted and restored. The researchers saw a similar effect in cultured kidney cells.',
    limit: 'The rats received hexarelin before the injury. The experiment cannot show whether it helps after a human kidney injury.',
    citation: 'Guan et al. · Eur J Med Res · 2023',
  }],
  ['38493922', {
    design: 'Rat study',
    subject: 'Meal size and food intake',
    details: 'Male rats · 1 week',
    finding: 'Rats given pramlintide ate less, mainly because they ate smaller meals. They also gained less weight than control rats over the week.',
    limit: 'This short study measured feeding behavior in male rats. It cannot establish long-term weight changes in people.',
    citation: 'Kern et al. · Peptides · 2024',
  }],
  ['35658024', {
    design: 'Phase 3 trial',
    subject: 'SURMOUNT-1',
    details: '2,539 adults · 72 weeks',
    finding: 'Mean weight change was −15.0% at 5 mg, −19.5% at 10 mg and −20.9% at 15 mg with tirzepatide versus −3.1% with placebo. The treatment-regimen estimand included people who stopped treatment.',
    limit: 'Participants had obesity or overweight with a related condition. The trial excluded people with diabetes.',
    citation: 'Jastreboff et al. · N Engl J Med · 2022',
  }],
  ['43001755', {
    design: 'Phase 3 trial',
    subject: 'TRIUMPH-4',
    details: '445 adults · 68 weeks',
    finding: 'Mean weight change was −20.0% at 9 mg and −23.7% at 12 mg with retatrutide versus −4.6% with placebo. The treatment-policy analysis included treatment changes.',
    limit: 'Participants had painful knee osteoarthritis and a BMI of at least 27. The trial used a different analysis for pain.',
    citation: 'Schnitzer et al. · N Engl J Med · 2026',
  }],
  ['26284720', {
    design: 'Randomized trial',
    subject: 'SCALE Diabetes',
    details: '846 adults · 56 weeks',
    finding: 'Mean weight change was −6.0% and −4.7% in the two liraglutide groups versus −2.0% with placebo. All groups received diet and physical activity guidance.',
    limit: 'Participants had type 2 diabetes and a BMI of at least 27. The abstract does not name an estimand.',
    citation: 'Davies et al. · JAMA · 2015',
  }],
  ['34798060', {
    design: 'Phase 2 trial',
    subject: 'Dose-finding study',
    details: '706 adults · 26 weeks',
    finding: 'Mean weight change ranged from −6.0% to −10.8% across five cagrilintide groups versus −3.0% with placebo. The trial product estimand assumed continued treatment.',
    limit: 'The trial enrolled adults with overweight or obesity without diabetes. The range describes group means, not individual responses.',
    citation: 'Lau et al. · Lancet · 2021',
  }],
  ['38330987', {
    design: 'Phase 2 trial',
    subject: '387 adults enrolled',
    details: '46 weeks',
    finding: 'Mean weight change ranged from −6.2% to −14.9% across four survodutide groups versus −2.8% with placebo. The modified intention-to-treat analysis used the assigned groups.',
    limit: 'Participants had a BMI of at least 27 without diabetes. Only 233 of 386 treated participants completed treatment.',
    citation: 'le Roux et al. · Lancet Diabetes Endocrinol · 2024',
  }],
  ['41207310', {
    design: 'Phase 2 trial',
    subject: '263 adults',
    details: '48 weeks',
    finding: 'Mean weight change ranged from −9% to −20% across six eloralintide groups versus −0.4% with placebo under the efficacy estimand.',
    limit: 'The trial enrolled adults with overweight or obesity and excluded people with type 2 diabetes.',
    citation: 'Billings et al. · Lancet · 2025',
  }],
  ['40421736', {
    design: 'Phase 3 trial',
    subject: 'GLORY-1',
    details: '610 adults · 32 weeks',
    finding: 'Mean weight change was −10.09% and −12.55% in the two mazdutide groups versus +0.45% with placebo. The treatment-policy estimand accounted for early discontinuation and new weight therapies.',
    limit: 'The trial enrolled adults in China with overweight or obesity. Week 32 was the primary assessment in a 48-week trial.',
    citation: 'Ji et al. · N Engl J Med · 2025',
  }],
  ['33567185', {
    design: 'Randomized trial',
    subject: 'STEP 1',
    details: '1,961 adults · 68 weeks',
    finding: 'Mean body weight changed by −14.9% with semaglutide 2.4 mg and −2.4% with placebo under the treatment-policy analysis. Both groups received lifestyle support.',
    limit: 'The trial enrolled adults with overweight or obesity and excluded people with diabetes.',
    citation: 'Wilding et al. · N Engl J Med · 2021',
  }],
  ['14554208', {
    design: 'Animal study',
    subject: 'Achilles tendon injury in rats',
    finding: 'The researchers reported stronger healing tendons and better limb function in rats given BPC-157 than in controls.',
    limit: 'The study cannot establish whether BPC-157 improves tendon healing in people.',
    citation: 'Staresinic et al. · J Orthop Res · 2003',
  }],
  ['37917869', {
    design: 'Observational cohort',
    subject: '140 children with septic shock',
    finding: 'Children with low platelet counts and multiple organ failure had higher blood levels of humanin.',
    limit: 'After adjustment for age and illness severity, the association was no longer statistically significant.',
    citation: 'Atreya et al. · Shock · 2024',
  }],
  ['26556394', {
    design: 'Literature review',
    subject: 'Membranes and immune signaling',
    finding: 'The authors reviewed how LL-37 interacts with cell membranes and helps immune cells respond to signs of injury.',
    limit: 'The review describes biological mechanisms. It does not establish a clinical benefit.',
    citation: 'Xhindoli et al. · Biochim Biophys Acta · 2016',
  }],
  ['32906142', {
    design: 'Cell study',
    subject: 'NAD+ transport in mammalian cells',
    finding: 'Researchers identified SLC25A51 as a protein that carries NAD+ into mitochondria. Cells lacking the protein had less NAD+ in their mitochondria.',
    limit: 'The experiments did not test whether taking NAD+ slows aging in people.',
    citation: 'Luongo et al. · Nature · 2020',
  }],
])

type Props = {
  intro?: Introduction
  record: CompoundRecord
  view: CompoundView
  facts: [string, string][]
  verification: ReactNode
  children: ReactNode
}

// Key each caption to the structure, independently of the featured paper.
const figureTitles = new Map([
  ['semaglutide', 'Semaglutide and its fatty acid side chain'],
  ['bpc-157', 'The 15-residue chain of BPC-157'],
  ['ghk-cu', 'Copper coordination in GHK-Cu'],
  ['somatostatin', 'The disulfide bridge in somatostatin-14'],
  ['tirzepatide', 'The 39-residue chain and fatty acid side chain of tirzepatide'],
  ['retatrutide', 'The 39-residue chain and fatty acid side chain of retatrutide'],
  ['tb-500', 'The acetylated seven-residue fragment TB-500'],
  ['mots-c', 'The 16-residue chain of MOTS-c'],
  ['epitalon', 'The four residues of Epitalon (Ala–Glu–Asp–Gly)'],
  ['semax', 'The seven-residue chain of Semax'],
  ['dsip', 'The nine-residue chain of DSIP'],
  ['selank', 'The seven-residue chain of Selank'],
  ['ipamorelin', 'The five-residue structure of ipamorelin'],
  ['kpv', 'The three residues of KPV (Lys–Pro–Val)'],
  ['ss-31', 'The four-residue structure of elamipretide (SS-31)'],
  ['glutathione', 'The γ-glutamyl linkage in glutathione'],
  ['pt-141', 'The cyclic structure of bremelanotide (PT-141)'],
  ['cagrilintide', 'The disulfide bridge and fatty acid side chain of cagrilintide'],
  ['liraglutide', 'The 31-residue chain and fatty acid side chain of liraglutide'],
  ['oxytocin', 'The disulfide bridge in oxytocin'],
  ['sermorelin', 'The 29-residue chain of sermorelin'],
  ['vesugen', 'The three residues of Vesugen (Lys–Glu–Asp)'],
])

const studyMethods = new Map([
  ['33567185', 'Double-blind comparison with placebo in 1,961 adults over 68 weeks.'],
  ['14554208', 'Researchers compared tendon strength and limb function in treated and control groups.'],
  ['37062921', 'Researchers measured collagen IV after testing GHK-Cu with hyaluronic acid in cells and isolated skin.'],
  ['14507421', 'The authors reviewed the pharmacology and distribution of five receptor subtypes.'],
  ['35658024', 'A randomized trial compared three tirzepatide groups with placebo in 2,539 adults over 72 weeks.'],
  ['43001755', 'TRIUMPH-4 compared retatrutide with placebo in 445 adults with painful knee osteoarthritis over 68 weeks.'],
  ['38382158', 'Researchers compared TB-500 (Ac-LKKTETQ) and its breakdown products by measuring how quickly fibroblasts closed a gap in culture.'],
  ['25738459', 'Researchers assessed insulin sensitivity in mouse models of aging and high-fat feeding.'],
  ['40908429', 'Researchers compared telomere length and maintenance pathways in normal cells and breast cancer cell lines.'],
  ['29798983', 'Researchers compared patients with and without Semax during early or later rehabilitation after stroke. The study included 110 patients.'],
  ['265572', 'Researchers tested nine peptides in a double-blind study of brain activity in 58 rabbits, including controls.'],
  ['26356395', 'Researchers compared 40 patients receiving Selank and phenazepam with 30 receiving phenazepam alone.'],
  ['9849822', 'Researchers measured growth hormone, ACTH and cortisol responses in pigs.'],
  ['18061177', 'Researchers studied inflammatory signaling in cultured cells and in two mouse models of colitis.'],
  ['38602181', 'Ten participants with Barth syndrome entered an open-label extension. Researchers tracked safety and walking distance.'],
  ['37404670', 'Researchers measured serum glutathione in 87 people with recurrent minor mouth ulcers and 90 matched controls.'],
  ['31599840', 'Two 24-week trials randomized 1,267 premenopausal women to bremelanotide or placebo.'],
  ['34798060', 'Researchers followed 706 adults for 26 weeks across five cagrilintide groups, liraglutide and placebo.'],
  ['26284720', 'A trial compared liraglutide with placebo in 846 adults with type 2 diabetes over 56 weeks.'],
  ['37460365', 'The authors reviewed randomized trials comparing oxytocin protocols during labor, sometimes alongside other interventions.'],
  ['34665524', 'Researchers studied the breakdown and detection of four growth hormone–releasing hormone analogs in laboratory samples.'],
  ['39518916', 'Researchers compared three peptides in neurons derived from older donors’ skin cells.'],
])

export function MonographTitle({ intro, record, view, facts, verification, children }: Props) {
  if (!intro) return <div className="mx-auto max-w-6xl">{children}{verification}</div>

  const { slug, compoundingStatus } = record
  const poster = posterStudies.get(slug)
  const reading = poster ?? readings.get(intro.pmid)
  const paper = record.pmids.items.find(item => item.pmid === intro.pmid)
  const approval = view.spec.find(row => row.key === 'approvalStatus')
  const policy = view.spec.find(row => row.key === 'compoundingStatus')
  const identity = (
    <dl className="mt-5 flex flex-wrap justify-between gap-3 border-t border-hairline pt-4 lg:mt-8 lg:pt-6">
      {facts.slice(0, 3).map(([label, value]) => (
        <div key={label}>
          <dt className="text-micro text-ink-muted">{label}</dt>
          <dd className="mt-1 font-scientific text-sm font-medium tabular-nums sm:text-lg">
            {label === 'Formula' ? formulaParts(value).map((part, i) =>
              part.subscript ? <sub key={i}>{part.text}</sub> : part.text
            ) : value}
          </dd>
        </div>
      ))}
    </dl>
  )
  const results = studyResults.get(intro.pmid)
  const methods = poster?.methods ?? studyMethods.get(intro.pmid)
  const caption = poster?.caption ?? (reading && methods && figureTitles.get(slug))
  const portrait = poster?.portrait ?? (caption ? molecularPortrait(record, intro.pmid) : undefined)
  const source = poster?.source.href ?? 'https://pubmed.ncbi.nlm.nih.gov/' + intro.pmid + '/'
  const map = <MonographMap slug={slug} captionId="map-notes" interactive={Boolean(caption)} caption={caption} />
  return (
    <div className="mx-auto max-w-6xl" data-reader={caption ? slug : undefined} data-reading={reading ? 'featured' : undefined}>
      <div className="grid items-center gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className={portrait ? 'contents' : 'min-w-0'}>
          <div className="min-w-0">
            <p className="atlantic-family">{intro.family}</p>
            <h1>{view.name}</h1>
            <p className="text-base leading-relaxed atlantic-summary lg:text-xl">{intro.summary}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <a className="inline-flex min-h-11 items-center hover:underline" href="#record-review">
                Evidence and sources · {record.lastVerified} ↓
              </a>
              <EvidenceFloor claims={catalogClaims({ slug })} loadBearing={isLoadBearing} showDistribution={false} className="atlantic-tier" />
              <a href="#specification" className="relative rounded-sm border border-current/50 px-2 py-1 after:absolute after:inset-x-0 after:-inset-y-3.5 after:content-[''] hover:underline">
                {approval && !approval.unavailable ? approval.display.split(' (')[0] : 'FDA status unresolved'}
              </a>
            </div>
          </div>
          {portrait?.picture}
          {caption && reading ? (
            <div className="study-reading" role="group" aria-label="Featured evidence">
              <div className="study-byline">
                <span className="text-micro"><BookOpen size={16} aria-hidden /> Featured {poster ? 'poster' : 'paper'}</span>
                <span>{reading.design}</span>
              </div>
              <p className="study-subject">{reading.subject}</p>
              <dl className="journal-reading">
                <div>
                  <dt><Microscope size={16} aria-hidden />{reading.design === 'Literature review' ? 'Scope' : 'Methods'}</dt>
                  <dd>{methods}</dd>
                </div>
                <div>
                  <dt><ChartNoAxesColumn size={16} aria-hidden />Finding</dt>
                  <dd>
                    {portrait?.result}
                    {results ? results.map(([subject, observation]) => (
                      <span key={subject} className="study-result"><strong>{subject}</strong> {observation}</span>
                    )) : portrait?.note ?? reading.finding}{' '}
                    <sup><a href={source} className="reader-ref" aria-label={poster ? '[1] Open ' + poster.source.label : '[1] Open cited paper on PubMed, PMID ' + intro.pmid}>[1]</a></sup>
                  </dd>
                </div>
                <div className="study-limit">
                  <dt><Info size={16} aria-hidden />Study limit</dt>
                  <dd>{reading.limit}</dd>
                </div>
              </dl>
              <div className="study-citation">
                <span>[1] {reading.citation}</span>
                <a href={source} title={paper?.title}>{poster ? poster.source.label : <>{(portrait || results) && 'PubMed · '}PMID {intro.pmid}</>} <ArrowUpRight size={15} aria-hidden /></a>
              </div>
              <StudyCorrection pmid={intro.pmid} />
              <div className="journal-jumps">
                {portrait?.compareEstimates && <a href="#estimands">Why estimates differ <ArrowDown size={15} aria-hidden /></a>}
                <a className="study-more" href="#evidence">All research findings <ArrowDown size={15} aria-hidden /></a>
                <a href="#references">References <ArrowDown size={15} aria-hidden /></a>
              </div>
            </div>
          ) : reading ? (
            <div className="study-reading" role="group" aria-label="Featured evidence">
              <div className="study-byline">
                <span className="text-micro">Study focus</span>
                <span>{reading.design}</span>
              </div>
              <p className="study-subject">
                {reading.subject}
                {reading.details && <small>{reading.details}</small>}
              </p>
              <p>{reading.finding}</p>
              <p className="study-limit"><strong>Study limit</strong> {reading.limit}</p>
              <div className="study-citation">
                <span>{reading.citation}</span>
                <a href={source} title={paper?.title}>
                  PMID {intro.pmid} ↗
                </a>
              </div>
              <StudyCorrection pmid={intro.pmid} />
              <a className="study-more" href="#evidence">All research findings ↓</a>
            </div>
          ) : identity}
        </div>
        {reading ? <div className="study-structure">{map}{identity}</div> : map}
      </div>
      <div className="atlantic-notes">
        {!reading && (
          <div>
            <p className="text-micro text-accent">Evidence · {intro.study}</p>
            <p>{intro.evidence}</p>
            <div className="flex flex-wrap gap-x-4 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
              <a href={source} title={paper?.title}>
                PubMed{paper?.year && ' · ' + paper.year} · PMID {intro.pmid} ↗
              </a>
              <a href="#evidence">Research findings ↓</a>
            </div>
          </div>
        )}
        <div>
          <p className="text-micro text-accent">US regulatory status</p>
          <p>{isUnavailable(compoundingStatus) ? compoundingStatus.reason : compoundingStatus.detail}</p>
          {poster && <p>{poster.regulatory}</p>}
          {(slug === 'melanotan-2' || slug === 'll-37') && (
            <p>
              FDA lists {view.name} among withdrawn nominations and describes potential safety risks in its{' '}
              <a href="https://www.fda.gov/drugs/human-drug-compounding/certain-bulk-drug-substances-use-compounding-may-present-significant-safety-risks">compounding safety review ↗</a>.
            </p>
          )}
          <div className="flex flex-wrap gap-x-4 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
            {approval?.source?.href && <a href={approval.source.href}>Drugs@FDA ↗</a>}
            {policy?.source?.href && <a href={policy.source.href}>{policy.source.label === 'FDA drug shortages' ? policy.source.label : policy.label + ' source'} ↗</a>}
            {poster && <a href={poster.policy.href}>{poster.policy.label} ↗</a>}
          </div>
          {poster && <p className="text-small text-ink-muted">Policy checked <time dateTime={record.lastVerified}>{record.lastVerified}</time></p>}
          {!isUnavailable(compoundingStatus) && compoundingStatus.asOf && (
            <p className="text-small text-ink-muted">Policy checked <time dateTime={compoundingStatus.asOf}>{compoundingStatus.asOf}</time></p>
          )}
        </div>
        <div id={caption ? undefined : 'map-notes'}>
          <p className="text-micro text-accent">{caption ? 'Explore the atlas' : 'Reading the map'}</p>
          {slug === 'nad-plus' && <p>PubChem CID 5892 represents nadide. Other protonation states have different charges and masses.</p>}
          {!caption && <p><MapNotes slug={slug} inline /></p>}
          {mapSlugs.has(slug) && <MapCollections slug={slug} />}
          {poster && <p>This map is outside the atlas comparison set until PubChem assigns a CID. <Link className="reference-link" href="/research-atlas/collections/incretins">Incretin maps →</Link></p>}
        </div>
      </div>
      <div className="atlantic-footer">
        {verification}
        <details>
          <summary className="cursor-pointer py-3 text-sm text-accent">Aliases, evidence breakdown &amp; related research</summary>
          <div className="mt-4 rounded-md bg-surface p-4 text-ink sm:p-6">
            <p className="mb-4 text-sm">The evidence floor shows the lowest level of evidence supporting the main research findings. It excludes chemical identity and community presets.</p>
            {children}
          </div>
        </details>
      </div>
    </div>
  )
}
