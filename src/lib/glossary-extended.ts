// Long-form explainers for /glossary/[slug], keyed by glossary slug.
//
// Each entry adds the context a two-sentence definition leaves out: how the
// concept works, how it is measured, where it shows up in peptide research and
// what it is commonly confused with. Kept apart from glossary.ts so the cards,
// search and offline list that import the glossary never carry this text;
// only the server-rendered term page reads it (via glossary-usage.ts).
//
// Educational reference only: no dosing guidance, no claims beyond the cited
// mainstream literature. A term without an entry here (or with too little) is
// served noindex until one is written; see MIN_INDEXABLE_WORDS.

export const GLOSSARY_EXTENDED: Record<string, string[]> = {
  // ── Dosing & Preparation ──────────────────────────────────────────────────
  reconstitution: [
    'Reconstitution turns a dry, shelf-stable cake into a solution, and from that moment the clock on stability starts. In solution a peptide is exposed to hydrolysis, oxidation, deamidation and microbial contamination, which is why reconstituted material is usually refrigerated and used within a defined window rather than stored like the lyophilized vial.',
    'Two numbers matter: the peptide mass stated on the vial and the diluent volume added. Their ratio sets the concentration, and every later volume measurement depends on getting that arithmetic right. Handling practice also matters for fragile sequences: diluent is typically run gently down the vial wall and the vial swirled rather than shaken, because vigorous agitation and foaming can promote aggregation. Some hydrophobic or highly basic peptides dissolve poorly in water and are reconstituted in a dilute acid such as acetic acid instead.',
  ],
  'bacteriostatic-water': [
    'The benzyl alcohol in bacteriostatic water does not sterilize a solution; it slows the growth of bacteria introduced when a stopper is punctured repeatedly. That is the whole reason it exists: a multi-dose vial is entered many times, and each entry is a contamination risk. Multi-dose vials are commonly labelled for use within 28 days of first puncture.',
    'Benzyl alcohol is not inert in every context. It is avoided in neonates, where large exposures have been associated with toxicity, and a minority of peptides are less stable or less soluble in its presence. Where a preservative is unwanted, sterile water for injection is used instead, with the trade-off that the vial is then treated as single-use.',
  ],
  lyophilization: [
    'Freeze-drying runs in three stages. The solution is first frozen; primary drying then lowers the pressure so ice sublimes directly to vapour; secondary drying warms the product slightly to drive off water still bound to the solid. The result is a porous cake with low residual moisture, which slows the chemical reactions that degrade peptides in solution.',
    'Formulations often include excipients such as mannitol, trehalose or sucrose, which protect the peptide during freezing and give the cake its structure. A tidy, white cake therefore reflects the excipients and the drying cycle, not the purity of the peptide inside: a collapsed or discoloured cake can signal a process problem, but a good-looking one proves nothing about identity or purity, which only analytical testing establishes.',
  ],
  'half-life': [
    'Pharmacologists usually mean elimination half-life: after one half-life 50% of the compound remains, after two 25%, and after four to five half-lives only a few percent, which is why “four to five half-lives” is the rule of thumb for both reaching steady state with repeated dosing and washing a compound out.',
    'Native peptide hormones often have half-lives of minutes because proteases and the kidneys clear them quickly; native GLP-1 lasts roughly two minutes before DPP-4 inactivates it. Drug designers extend this with D-amino acids, unnatural residues at cleavage sites, cyclization, PEGylation, fusion to larger proteins or fatty-acid acylation that binds albumin. Semaglutide’s half-life of about a week is the product of several of these changes together.',
  ],
  bioavailability: [
    'Bioavailability is measured by comparing exposure, typically the area under the plasma concentration–time curve (AUC), after a given route against the same dose given intravenously, which is 100% bioavailable by definition. A subcutaneous peptide might reach well over half of its IV exposure; an oral one often reaches only a small fraction of one percent.',
    'The oral barrier is twofold: stomach acid and digestive proteases break peptides down, and the intestinal lining lets very little of a large, polar molecule through. Oral semaglutide shows how hard the problem is: it is co-formulated with an absorption enhancer (SNAC) that protects it locally in the stomach, and still has an oral bioavailability of around one percent, compensated by a much larger dose than the injectable form.',
  ],
  subcutaneous: [
    'The subcutaneous layer (hypodermis) is mostly fat and connective tissue with a modest blood supply. A compound injected there forms a small depot and is absorbed gradually into capillaries, or, for larger molecules, into lymphatic vessels. That slower uptake smooths out concentration peaks compared with an intravenous dose.',
    'Absorption from a subcutaneous site varies with injection location, local blood flow, temperature, exercise and the formulation itself, which is one reason clinical trials standardize sites. Most approved peptide therapeutics, including insulins and GLP-1 receptor agonists, are given this way because it balances predictable absorption with the practicality of self-administration.',
  ],
  concentration: [
    'Peptide concentration is usually expressed as mass per volume (mg/mL or mcg/mL), while biochemistry papers often use molarity (moles per litre), which accounts for molecular weight. Converting between the two requires the molecular weight: a 1 mg/mL solution of a 1,000 Da peptide is a 1 mM solution, but the same mg/mL of a 4,000 Da peptide is only 0.25 mM.',
    'The stated mass on a research vial is usually gross powder weight, which includes counter-ions such as trifluoroacetate and residual water, so the net peptide content is lower than the label suggests. Concentration errors compound downstream: every volume drawn from the vial inherits them, which is why calculation tools and careful records of vial mass and diluent volume matter.',
  ],

  // ── Peptide Chemistry ─────────────────────────────────────────────────────
  peptide: [
    'There is no sharp line between peptides and proteins. Chains of a few residues are often called oligopeptides, longer ones polypeptides, and the cut-off for “protein” is drawn at different places by different fields. The U.S. FDA uses a regulatory definition: since 2020, chains of more than 40 amino acids are regulated as biologics, while shorter ones remain drugs.',
    'Peptides occupy a middle ground in drug design. They are larger and more selective than most small molecules, so they can mimic natural hormones closely, but smaller and cheaper to make than antibodies. Their weaknesses are short half-life and poor oral absorption, which is why so much peptide chemistry is about stabilizing them. Well-known peptide drugs include insulin, oxytocin, octreotide, leuprolide and the GLP-1 receptor agonists.',
  ],
  'amino-acid': [
    'Each standard amino acid has an amino group, a carboxyl group and a side chain attached to a central carbon. Apart from glycine, that central carbon is chiral, and biology uses almost exclusively the L form. Two further genetically encoded amino acids, selenocysteine and pyrrolysine, extend the standard twenty in specific proteins.',
    'Side chains are grouped by chemistry: hydrophobic (leucine, isoleucine, valine, phenylalanine), polar (serine, threonine, asparagine, glutamine), acidic (aspartate, glutamate), basic (lysine, arginine, histidine), and special cases such as cysteine, which forms disulfide bonds, and proline, which kinks the backbone. Synthetic peptides frequently add non-standard residues, such as Aib (aminoisobutyric acid) or D-amino acids, to resist enzymatic breakdown.',
  ],
  residue: [
    'Because a water molecule is lost each time a peptide bond forms, a residue’s mass is the free amino acid’s mass minus about 18.01 Da. Adding up residue masses and one water for the two free ends gives the mass of a linear peptide, which is exactly the calculation used to predict the molecular weight a mass spectrum should confirm.',
    'Residues are numbered from the N-terminus, so notations such as “Lys26” or “position 8” refer to specific points in the chain. That numbering is how modifications are described: semaglutide carries its fatty-acid side chain on Lys26 and an Aib substitution at position 8, both counted on the native GLP-1 numbering scheme.',
  ],
  'peptide-bond': [
    'The peptide bond has partial double-bond character because electrons are shared between the carbonyl oxygen and the nitrogen. That makes the bond planar and rigid, and it is almost always in the trans arrangement; bonds preceding proline are the main exception, where the cis form also occurs. The rigidity of these planes, with rotation possible only around the neighbouring single bonds, constrains how chains can fold.',
    'Peptide bonds are thermodynamically unstable in water but kinetically slow to break without help. Proteases speed up that hydrolysis enormously, each enzyme preferring particular neighbouring residues, which is why stability engineering often targets the specific bonds a protease would cut. In the lab, forming peptide bonds efficiently requires activating the carboxyl group with coupling reagents.',
  ],
  sequence: [
    'Sequences are written in one-letter code (for example GEPPPGKPADDAGLV for BPC-157) or three-letter code (Gly-Glu-Pro…), always from N-terminus to C-terminus. Terminal modifications are added with prefixes and suffixes, such as “Ac-” for N-terminal acetylation and “-NH2” for a C-terminal amide, and non-standard residues are written in brackets or with conventional abbreviations such as Aib.',
    'The sequence is the primary structure; it determines how a chain folds, which receptors it binds and where proteases can cut it. Because the same letters can describe molecules with different modifications, salt forms or disulfide patterns, a sequence alone does not fully identify a product. Databases pair it with identifiers such as a PubChem CID or UniProt accession, and analytical testing confirms it with mass spectrometry.',
  ],
  'molecular-weight': [
    'Two related figures are reported. Average molecular weight uses the natural mix of isotopes and is what most labels quote. Monoisotopic mass uses only the most abundant isotope of each element (carbon-12, hydrogen-1 and so on) and is what high-resolution mass spectrometry measures for smaller peptides. For a peptide of a few thousand daltons the two can differ by a dalton or more.',
    'Molecular weight converts mass into amount of substance, so it links milligram labels to molar concentrations used in pharmacology. It also depends on form: a peptide supplied as a trifluoroacetate or acetate salt weighs more per molecule of active peptide than the free base, which is why vendors and papers should state which form a mass refers to.',
  ],
  dalton: [
    'The dalton is defined as one twelfth of the mass of a carbon-12 atom, about 1.66 × 10⁻²⁷ kg. It is numerically the same as the older “atomic mass unit” and as grams per mole, so a peptide of 1,000 Da has a molar mass of 1,000 g/mol.',
    'Scale helps place molecules. A single amino acid residue averages roughly 110 Da; small research peptides such as BPC-157 sit around 1.4 kDa; semaglutide is about 4.1 kDa; insulin is about 5.8 kDa; and antibodies are around 150 kDa. Size in daltons is a quick guide to how a molecule is likely to be absorbed, filtered by the kidney and handled in the laboratory.',
  ],
  'gravimetric-analysis': [
    'In peptide work, gravimetric measurement shows up mainly as weighing: determining how much powder is in a vial, or preparing standards for analytical methods. Analytical balances used for this read to 0.1 mg or finer, and microbalances to micrograms, because small absolute errors become large relative errors at the milligram scale typical of research vials.',
    'Weighing a lyophilized peptide gives its gross mass, not the amount of peptide. Lyophilized material also contains counter-ions (often trifluoroacetate or acetate) and some residual water, so the net peptide content is commonly well below 100% of the powder. Net peptide content is determined separately, for example by amino acid analysis or nitrogen determination, and a complete certificate of analysis distinguishes the two figures.',
  ],
  gravy: [
    'GRAVY is calculated by adding up the hydropathy value of every residue, usually on the Kyte–Doolittle scale, and dividing by the sequence length. The result is a single number that summarizes the whole chain; tools such as ExPASy ProtParam report it alongside molecular weight and isoelectric point.',
    'In practice GRAVY is a rough predictor of handling behaviour. Strongly hydrophobic peptides tend to dissolve poorly in water, aggregate and stick to plastic, and may need organic co-solvents or dilute acid to dissolve; strongly hydrophilic ones usually dissolve readily. Because it is an average, GRAVY can hide a hydrophobic stretch inside an otherwise polar sequence, which is why per-residue hydropathy plots are often examined as well.',
  ],
  hydropathy: [
    'The Kyte–Doolittle scale, published in 1982, assigns each amino acid a value from about +4.5 for isoleucine (most hydrophobic) to −4.5 for arginine (most hydrophilic). Other scales exist, built from different experimental measurements, and they broadly agree on which residues are water-loving and which are water-avoiding.',
    'A hydropathy plot slides a window along a sequence and averages the values in each window. Long stretches of high hydropathy suggest regions that bury themselves inside a folded structure or cross a cell membrane, which is how hydropathy analysis has been used to predict transmembrane segments. For short peptides it mainly informs solubility, aggregation risk and how the molecule behaves on reversed-phase HPLC.',
  ],
  'disulfide-bond': [
    'A disulfide forms when the thiol groups of two cysteines are oxidized and joined. The bond can connect cysteines far apart in the sequence, pinning a loop or holding two chains together, as in insulin with its three disulfides. Oxytocin and vasopressin each owe their ring structure to a single disulfide.',
    'Disulfides add synthesis work. With one pair of cysteines, simple air or reagent oxidation usually gives the right product; with several pairs, cysteines can pair incorrectly and produce isomers with the same mass but different structure. Chemists control this with orthogonal cysteine protecting groups that are removed in sequence. Disulfides can also be reduced or scrambled during storage, so they matter for stability as well as synthesis.',
  ],
  'n-terminus': [
    'At physiological pH the free N-terminal amino group is usually positively charged, which affects a peptide’s solubility, isoelectric point and interactions with receptors. It is also a target for aminopeptidases, enzymes that trim residues from this end, so the N-terminus is often where degradation starts.',
    'Modifying the N-terminus is a common stabilization strategy. Acetylation removes the charge and blocks aminopeptidases; adding unnatural residues near the N-terminus prevents cleavage by enzymes such as DPP-4, which removes the first two residues from substrates like GLP-1. Many endogenous peptides carry a pyroglutamate at the N-terminus for the same protective reason.',
  ],
  'c-terminus': [
    'The free C-terminal carboxyl group is usually negatively charged at physiological pH. Converting it to an amide removes that charge, and for many neuropeptides and hormones, such as oxytocin, vasopressin and calcitonin, the amide is required for full biological activity. Carboxypeptidases trim residues from this end, so the C-terminus is also a common site of degradation.',
    'In solid-phase synthesis the C-terminal residue is the first one attached to the resin, and the choice of resin decides how the C-terminus comes out: a Rink amide resin gives an amide, while Wang or 2-chlorotrityl resins give a free acid. Specifying the C-terminal form is therefore part of ordering or describing a synthetic peptide correctly.',
  ],
  acylation: [
    'Acylation broadly means adding an acyl group to a molecule; acetylation is the smallest case. In peptide drug design the term usually refers to lipidation: attaching a fatty acid, often through a spacer, to a lysine side chain. Liraglutide carries a 16-carbon fatty acid on Lys26; semaglutide carries an 18-carbon fatty diacid attached through a longer linker; insulin detemir and insulin degludec use the same principle.',
    'The fatty acid binds reversibly to serum albumin, which circulates for weeks. While bound, the peptide is shielded from proteases and too large to be filtered by the kidney, so it is released slowly and its half-life grows from minutes or hours to days. The trade-off is that the attached chain can alter potency, so acylation sites and linkers are optimized carefully.',
  ],

  // ── Mechanisms & Biology ──────────────────────────────────────────────────
  agonist: [
    'Pharmacology distinguishes two properties of an agonist: affinity (how tightly it binds) and efficacy (how strongly it activates once bound). A full agonist can produce the receptor’s maximal response; a partial agonist produces a lower maximum even at saturating concentrations; an inverse agonist reduces a receptor’s baseline activity, and an antagonist blocks activation without causing any.',
    'Many peptide drugs are engineered agonists of natural hormone receptors: GLP-1 receptor agonists, GHRH analogs and melanocortin agonists all mimic endogenous signals but with longer half-lives or altered selectivity. Newer work also considers biased agonism, where a ligand preferentially activates some downstream pathways of a receptor over others, which may separate desired effects from unwanted ones.',
  ],
  incretin: [
    'The incretin effect was noticed when researchers compared oral glucose with intravenous glucose that produced the same blood-sugar levels: the oral route triggered a much larger insulin response. The difference comes from hormones released by the gut as food passes through, principally GLP-1 from L-cells and GIP from K-cells, which amplify insulin release only when glucose is elevated.',
    'In type 2 diabetes the incretin effect is substantially reduced, which helped motivate incretin-based therapies: DPP-4 inhibitors that protect the body’s own GLP-1 and GIP, and injectable GLP-1 receptor agonists. Later drugs combine targets, such as tirzepatide at GIP and GLP-1 receptors, and investigational triple agonists that add the glucagon receptor.',
  ],
  'glp-1': [
    'GLP-1 is cut from proglucagon in intestinal L-cells and released after meals. Its receptor, a class B G protein-coupled receptor, is found on pancreatic beta cells and also in the brain, stomach and heart, which explains its range of effects on insulin, appetite and gastric emptying. Because insulin release is glucose-dependent, GLP-1 alone carries a low intrinsic risk of hypoglycemia.',
    'Native GLP-1 is inactivated within minutes by DPP-4, so therapeutic agonists are modified to last. Exenatide, approved in 2005, came from exendin-4 in Gila monster venom; liraglutide and semaglutide add fatty-acid chains for albumin binding; dulaglutide fuses GLP-1 analogs to an antibody fragment. Large outcome trials have since examined cardiovascular, kidney and liver endpoints beyond glucose and weight.',
  ],
  gip: [
    'GIP is a 42-amino-acid hormone released by K-cells in the upper small intestine in response to fat and glucose. In healthy people it accounts for a large share of the incretin effect, but in type 2 diabetes the insulin response to GIP is blunted, which once made it look like a poor drug target.',
    'Tirzepatide changed that view. It is a single 39-amino-acid peptide that activates both GIP and GLP-1 receptors, with stronger relative activity at the GIP receptor, and in trials produced larger weight and glucose reductions than selective GLP-1 agonism. How GIP agonism contributes, including possible effects on fat tissue and nausea, remains an active research question; some investigational drugs even pair GLP-1 agonism with GIP receptor antagonism.',
  ],
  secretagogue: [
    'The word comes from secretion and the Greek for “leading”: a secretagogue leads a gland to release its own product. Examples span endocrinology. Sulfonylureas are insulin secretagogues; GHRH analogs, GHRPs and the oral non-peptide MK-677 (ibutamoren) are growth hormone secretagogues.',
    'The distinction from replacement therapy matters. Giving a hormone directly overrides the body’s regulation, while a secretagogue works through it, so the response remains subject to feedback, such as somatostatin restraining GH release. That can preserve natural pulsatility but also makes the effect depend on how responsive the gland still is. Macimorelin, an oral GH secretagogue, is approved in the U.S. as a diagnostic test for adult GH deficiency.',
  ],
  ghrh: [
    'Native GHRH is a 44-amino-acid peptide released from the hypothalamus into the portal blood that feeds the pituitary. It binds GHRH receptors on somatotroph cells, which signal through cAMP to release stored GH and to make more. Somatostatin, also from the hypothalamus, opposes it, and the interplay of the two shapes GH pulses.',
    'The first 29 residues carry the full activity, which is why sermorelin is GHRH(1–29). Later analogs add substitutions that resist DPP-4 and other proteases. Tesamorelin, a stabilized GHRH analog, is FDA-approved to reduce excess abdominal fat in people with HIV-associated lipodystrophy; CJC-1295 adds a reactive group intended to bind albumin and extend its action.',
  ],
  ghrp: [
    'GHRPs were discovered before their receptor’s natural ligand. In the late 1970s and 1980s, chemists modifying enkephalin-like peptides found small synthetic peptides that potently released GH; the receptor was identified in 1996 and its natural ligand, ghrelin, only in 1999. That history is why the ghrelin receptor is formally called the growth hormone secretagogue receptor.',
    'The class includes GHRP-6, GHRP-2, hexarelin and ipamorelin, which differ mainly in selectivity. Some also raise cortisol and prolactin, while ipamorelin has been described as relatively selective for GH. Most have limited or no modern clinical trial data in healthy people, so much of what is known comes from older pharmacology studies and animal work.',
  ],
  'igf-1': [
    'IGF-1 is a 70-amino-acid hormone structurally related to proinsulin. In blood almost all of it is bound to IGF-binding proteins, mainly IGFBP-3 together with an acid-labile subunit, which extends its half-life and regulates how much reaches tissues. It acts through the IGF-1 receptor, a tyrosine kinase that drives cell growth and survival.',
    'Because GH acts largely through IGF-1 and GH itself is pulsatile, a single serum IGF-1 measurement is the standard way to gauge average GH-axis activity, interpreted against age-specific reference ranges. Recombinant IGF-1 (mecasermin) is FDA-approved for severe primary IGF-1 deficiency. Research analogs such as IGF-1 LR3 are modified to bind the binding proteins less, which changes their activity and half-life.',
  ],
  melanocortin: [
    'All five melanocortin receptors are G protein-coupled receptors with distinct roles: MC1R in skin and hair pigmentation; MC2R, which responds only to ACTH, in adrenal cortisol production; MC3R and MC4R in the brain, regulating energy balance, appetite and sexual function; and MC5R in exocrine glands. Their natural agonists are cut from the precursor protein POMC.',
    'Several melanocortin drugs are approved: afamelanotide (an α-MSH analog) for a rare light-sensitivity disorder, bremelanotide (PT-141) for hypoactive sexual desire disorder, and setmelanotide, an MC4R agonist, for specific genetic forms of obesity. Melanotan-2, a non-selective research analog, illustrates the downside of poor selectivity, because activating several receptors at once produces several effects together.',
  ],
  kisspeptin: [
    'Kisspeptins are encoded by the KISS1 gene and processed into several lengths, including kisspeptin-54, -14, -13 and -10, which all share the same active C-terminal end. They act on the kisspeptin receptor (KISS1R, formerly GPR54) on GnRH neurons. In 2003, mutations in this receptor were found to cause failure of puberty, revealing kisspeptin’s gatekeeper role in reproduction.',
    'Kisspeptin neurons integrate signals such as sex-steroid feedback, nutrition and stress, which helps explain why energy deficits can suppress fertility. Research applications include studying puberty disorders and, in clinical studies, using kisspeptin to trigger egg maturation in IVF as a potentially gentler alternative to hCG for women at risk of ovarian hyperstimulation.',
  ],
  'hpg-axis': [
    'The axis runs in three steps. The hypothalamus releases GnRH in pulses; the pituitary responds with LH and FSH; and the gonads respond by producing sex steroids (testosterone, estradiol, progesterone) and gametes. Those steroids feed back on the hypothalamus and pituitary, mostly to restrain the system, with an important positive-feedback exception that triggers ovulation.',
    'Pulsatility is essential. Pulsed GnRH stimulates the pituitary, while continuous exposure desensitizes it, which is how long-acting GnRH agonists such as leuprolide suppress sex hormones in prostate cancer and other conditions. Clinicians assess the axis by measuring LH, FSH and sex steroids together, since the pattern shows where in the chain a problem lies.',
  ],
  bdnf: [
    'BDNF belongs to the neurotrophin family and acts mainly through the TrkB receptor, promoting the survival of neurons, the growth of dendrites and the strengthening of synapses. It is especially active in the hippocampus and cortex, regions central to learning and memory, and its release increases with neural activity and aerobic exercise.',
    'Interpreting BDNF data needs care. BDNF itself is a protein that crosses the blood–brain barrier poorly, so it is not used as a drug, and blood levels largely reflect platelet stores rather than brain levels. Animal studies of peptides such as semax report changes in brain BDNF expression, but such findings describe a mechanism in models and do not by themselves show cognitive effects in people.',
  ],
  angiogenesis: [
    'Angiogenesis differs from vasculogenesis, the formation of vessels from scratch in the embryo. In angiogenesis, endothelial cells of an existing vessel respond to growth signals such as VEGF, break through the surrounding membrane, migrate and proliferate to form a sprout, then mature into a functional vessel supported by pericytes. Oxygen deprivation is a major trigger, through hypoxia-inducible factors.',
    'Too little angiogenesis impairs wound healing and recovery from ischemia; too much feeds tumours and drives diseases such as diabetic retinopathy and wet macular degeneration, which are treated with anti-VEGF drugs. Because the same process can be helpful or harmful, pro-angiogenic claims for regenerative peptides are a mechanistic hypothesis that needs context about tissue and safety.',
  ],
  senolytic: [
    'Cellular senescence is a stress response in which damaged cells stop dividing but resist dying. Senescent cells secrete a mix of inflammatory factors and enzymes known as the senescence-associated secretory phenotype (SASP), and their accumulation with age is associated with tissue dysfunction in animal models. Removing them improved several age-related measures in mice.',
    'First-generation senolytics include the combination of dasatinib and quercetin, fisetin and navitoclax, studied in early human trials with mixed and still preliminary results. A peptide approach, FOXO4-DRI, was reported in 2017 to trigger death of senescent cells in mice by disrupting a FOXO4–p53 interaction. Senomorphics, a related idea, suppress the harmful secretions without killing the cells.',
  ],
  nad: [
    'NAD+ shuttles electrons in metabolism, accepting them as NADH during the breakdown of fuels and delivering them to the mitochondrial electron transport chain. It is also consumed as a substrate by enzymes such as sirtuins, PARPs (which repair DNA) and CD38, so cells must constantly resynthesize it through salvage and synthesis pathways.',
    'Tissue NAD+ levels fall with age in many animal studies, partly as consumption by CD38 rises, which has prompted interest in precursors such as nicotinamide riboside (NR) and nicotinamide mononucleotide (NMN). Human trials show these raise NAD+-related metabolites in blood, while effects on clinical outcomes remain modest or unproven. NAD+ itself is a dinucleotide, not a peptide, but it is catalogued alongside longevity compounds.',
  ],
  cardiolipin: [
    'Cardiolipin is unusual among membrane lipids: it carries four fatty-acid chains instead of two, giving it a cone shape that helps curve the inner mitochondrial membrane into its folds (cristae). It associates tightly with the complexes of the electron transport chain and ATP synthase, helping them assemble into efficient supercomplexes.',
    'Cardiolipin is easily oxidized because of its unsaturated chains, and its damage is linked to mitochondrial dysfunction in heart failure, ischemia and aging models. Barth syndrome, caused by mutations in the TAFAZZIN gene that remodels cardiolipin, is the clearest genetic example; it is the condition in which the cardiolipin-binding peptide elamipretide (SS-31) has been studied most closely.',
  ],
  'dpp-4': [
    'DPP-4 cleaves two amino acids from the N-terminus of peptides whose second residue is alanine or proline. GLP-1 and GIP both have alanine at that position, so DPP-4 inactivates them within minutes. The enzyme exists on cell surfaces in many tissues and as a soluble form in blood.',
    'Two drug strategies follow. DPP-4 inhibitors (the gliptins, such as sitagliptin) block the enzyme so the body’s own incretins last longer. Incretin analogs instead are built to resist it, typically by replacing the vulnerable alanine; semaglutide uses aminoisobutyric acid (Aib) at that position. DPP-4 also processes other peptides, including GHRH, which is why GHRH analogs carry similar protective substitutions.',
  ],
  vegf: [
    'The VEGF family includes VEGF-A, -B, -C, -D and placental growth factor. VEGF-A, made in several splice forms, is the main driver of blood-vessel growth and increases vascular permeability; VEGF-C and -D act mainly on lymphatic vessels through VEGFR3. Low oxygen strongly induces VEGF production through hypoxia-inducible factors.',
    'Blocking VEGF is an established therapy: bevacizumab is used in several cancers, and ranibizumab and aflibercept treat wet age-related macular degeneration and diabetic eye disease. Promoting VEGF signalling for tissue repair is more difficult to do safely, because the same pathway feeds tumour growth and abnormal vessel formation, so pro-angiogenic mechanisms are read with that balance in mind.',
  ],
  'alpha-msh': [
    'α-MSH is naturally both N-terminally acetylated and C-terminally amidated, giving the sequence Ac-SYSMEHFRWGKPV-NH2. Its core His-Phe-Arg-Trp motif is the part that activates melanocortin receptors, and most synthetic melanocortin agonists are built around that motif with substitutions and cyclization to boost potency and stability.',
    'Beyond pigmentation, α-MSH has anti-inflammatory activity in immune cells and acts in the hypothalamus to reduce food intake. Its short C-terminal fragment KPV retains anti-inflammatory activity in experimental models without the pigmentary effects, which is why it is studied separately. Afamelanotide, a more stable α-MSH analog, is approved to increase tolerance of light in erythropoietic protoporphyria.',
  ],
  ampk: [
    'AMPK is a complex of three subunits. When ATP is consumed and AMP and ADP rise, they bind the regulatory subunit and, together with phosphorylation by upstream kinases such as LKB1, switch the enzyme on. Exercise, fasting and low glucose all activate it, as do several drugs indirectly, including metformin.',
    'Once active, AMPK shifts the cell toward producing energy and away from spending it: it increases glucose uptake and fat oxidation, encourages mitochondrial renewal and autophagy, and restrains mTORC1-driven growth and fat synthesis. That position at the centre of energy balance makes it a frequent mechanistic target in metabolic and longevity research, including studies of MOTS-c.',
  ],
  'blood-brain-barrier': [
    'The barrier works through tight junctions that seal the gaps between endothelial cells, efflux pumps such as P-glycoprotein that eject many foreign molecules, and supporting astrocytes and pericytes. Small, fat-soluble molecules, broadly below about 400–500 Da, can diffuse through; larger or charged molecules generally need a dedicated transporter or receptor-mediated transport.',
    'Most peptides are too large and polar to cross in meaningful amounts, so claims of central effects need evidence of brain exposure, not just activity in a dish. Strategies to get around the barrier include intranasal delivery, which may reach the brain partly along olfactory and trigeminal nerves, lipidation, and attaching peptides to carriers that ride receptor-mediated transcytosis.',
  ],
  receptor: [
    'Most peptide hormones bind G protein-coupled receptors (GPCRs), which cross the cell membrane seven times and activate intracellular G proteins. Many metabolic peptide receptors, including those for GLP-1, GIP, glucagon and GHRH, belong to the class B1 (secretin-family) GPCRs, which have a large extracellular domain that grips the peptide. Insulin and IGF-1 instead use receptor tyrosine kinases.',
    'Receptor properties explain many drug features. Selectivity among related receptors determines side-effect profiles; receptor density in a tissue shapes where a drug acts; and prolonged stimulation can cause desensitization or internalization, reducing the response over time. Pharmacology data such as binding affinity and EC50 are always specific to a receptor and an assay.',
  ],
  camp: [
    'cAMP is made from ATP by adenylyl cyclase when a Gs-coupled receptor is activated, and broken down by phosphodiesterases (PDEs), which sets how long the signal lasts. Its main effectors are protein kinase A (PKA), the Epac proteins and certain ion channels, which together change enzyme activity and, over longer periods, gene expression through the transcription factor CREB.',
    'Many peptide receptors use this pathway. GLP-1 and GIP receptors raise cAMP in pancreatic beta cells, amplifying glucose-triggered insulin release; the GHRH receptor uses it in the pituitary; glucagon uses it in the liver to mobilize glucose. Measuring cAMP accumulation in cells is the standard assay for comparing agonist potency at these receptors.',
  ],
  ghrelin: [
    'Ghrelin is unique among peptide hormones in carrying a fatty acid: an octanoyl group attached to serine 3 by the enzyme ghrelin O-acyltransferase (GOAT). That acylation is required for it to activate the ghrelin receptor. Much circulating ghrelin is the unacylated form, whose biological role is still debated.',
    'Blood ghrelin rises before meals and falls after eating, earning it the nickname “hunger hormone”. Besides stimulating GH release and appetite, it influences gastric motility, glucose regulation and reward pathways. Anamorelin, an oral ghrelin receptor agonist, is approved in Japan for cancer cachexia, illustrating the appetite and body-weight side of ghrelin signalling.',
  ],
  'ghs-r1a': [
    'GHS-R1a is unusual in having high constitutive activity: it signals at around half its maximal level even without a ligand. That baseline activity appears physiologically important for growth and appetite regulation, and it means inverse agonists, which suppress the baseline, behave differently from neutral antagonists at this receptor.',
    'Agonists include peptides such as ipamorelin, GHRP-2, GHRP-6 and hexarelin, and non-peptide molecules such as MK-677 and macimorelin. The receptor is found in the pituitary and hypothalamus and in brain regions linked to reward, which is why ghrelin-pathway agonists affect appetite as well as GH. Combining GHS-R1a activation with GHRH-receptor activation produces more GH than either alone.',
  ],
  'nitric-oxide': [
    'Three enzymes make nitric oxide from the amino acid arginine: endothelial NOS (eNOS) in blood vessels, neuronal NOS (nNOS) in nerves, and inducible NOS (iNOS), which immune cells switch on during inflammation. NO diffuses into neighbouring cells and activates soluble guanylate cyclase, raising cGMP, which relaxes smooth muscle and widens blood vessels.',
    'The pathway underlies familiar drugs: nitroglycerin releases NO to relieve angina, and PDE5 inhibitors such as sildenafil prolong the cGMP signal. Its effects depend heavily on amount and source; modest eNOS-derived NO protects vessels, while large iNOS-derived amounts contribute to tissue damage. That context-dependence is worth keeping in mind when reading claims that a peptide “modulates” NO.',
  ],
  'nf-kb': [
    'In resting cells NF-κB is held in the cytoplasm by inhibitor proteins called IκB. Signals such as TNF, IL-1, bacterial products sensed by Toll-like receptors, or cellular stress activate the IKK complex, which tags IκB for destruction. NF-κB then moves to the nucleus and switches on genes for cytokines, adhesion molecules and survival proteins.',
    'Short bursts of NF-κB activity are essential for fighting infection and healing; persistent activation drives chronic inflammatory disease and can help tumours survive. Because it sits at such a central point, many anti-inflammatory effects reported in cell and animal studies, including several attributed to peptides, are described as NF-κB inhibition, which on its own says little about specificity or safety.',
  ],
  collagen: [
    'There are 28 collagen types. Type I dominates skin, tendon and bone; type II is the main collagen of cartilage; type III accompanies type I in skin and blood vessels; type IV forms basement membranes. All share a triple helix built from repeating Gly-X-Y units, where X and Y are often proline and hydroxyproline.',
    'Making collagen requires vitamin C, which the enzymes that hydroxylate proline and lysine depend on, so deficiency produces the fragile tissues of scurvy. In wound repair, fibroblasts first lay down type III collagen, gradually replaced by stronger type I over months. Copper peptide GHK-Cu is studied for effects on collagen synthesis; dietary collagen peptides are a separate topic, broken down in digestion like other proteins.',
  ],
  fibroblast: [
    'Fibroblasts are found in almost every connective tissue and constantly maintain the extracellular matrix, producing collagen, elastin and proteoglycans and secreting enzymes that remodel them. After injury they are drawn to the wound by growth factors such as PDGF and TGF-β, multiply and fill the defect with new matrix.',
    'Some fibroblasts become myofibroblasts, contractile cells marked by α-smooth muscle actin that pull wound edges together. When myofibroblasts persist, the result is excessive scarring or fibrosis, as in liver, lung and heart disease. Laboratory studies of healing peptides commonly measure fibroblast migration, proliferation and collagen output, which are useful signals but early-stage evidence.',
  ],
  mtor: [
    'mTOR works in two complexes. mTORC1 senses amino acids, insulin and growth factor signals and energy status, and when conditions are good it drives protein synthesis and cell growth while suppressing autophagy. mTORC2 regulates insulin signalling through Akt and aspects of cell structure. AMPK restrains mTORC1 when energy is scarce.',
    'The drug rapamycin, first isolated from soil bacteria on Easter Island (Rapa Nui), inhibits mTORC1 and is used clinically to prevent transplant rejection. In 2009 it became the first drug shown to extend lifespan in mice when started late in life, making mTOR one of the most studied targets in aging biology. Human use for longevity remains investigational because of immune and metabolic side effects.',
  ],
  telomere: [
    'Human telomeres consist of thousands of repeats of the sequence TTAGGG bound by a protective protein complex. Ordinary DNA copying cannot fully replicate chromosome ends, so telomeres shorten with each division until cells stop dividing, a limit first described as the Hayflick limit. The enzyme telomerase can rebuild them and is active in stem cells and most cancers.',
    'Telomere length is often measured in white blood cells and declines on average with age, but it varies widely between individuals and between measurement methods, so a single reading says little about one person’s biological age. Because telomerase activation also enables cancer cell immortality, raising telomerase is not automatically beneficial, which is important context for longevity claims.',
  ],
  autophagy: [
    'There are several forms. Macroautophagy wraps cargo in a double membrane, the autophagosome, which fuses with a lysosome; microautophagy engulfs material directly at the lysosome; chaperone-mediated autophagy imports selected proteins one at a time. Selective forms target particular cargo, such as damaged mitochondria in mitophagy.',
    'Yoshinori Ohsumi received the 2016 Nobel Prize in Physiology or Medicine for identifying the genes that control autophagy. It is switched off by active mTORC1 and switched on by nutrient shortage through AMPK and ULK1. Measuring it is difficult, because a rise in autophagy markers such as LC3 can mean either more autophagy or a blockage in clearing it, so careful studies measure flux rather than snapshots.',
  ],
  tlr: [
    'Humans have ten functional TLRs, each tuned to a type of microbial signal. TLR4 detects lipopolysaccharide from Gram-negative bacteria; TLR2 detects bacterial lipoproteins; TLR3 senses double-stranded RNA; TLR7 and TLR8 single-stranded RNA; and TLR9 unmethylated CpG DNA. Some sit on the cell surface, others inside endosomes where they meet ingested microbes.',
    'Most TLRs signal through the adaptor MyD88 to activate NF-κB and inflammatory cytokines, while some also trigger antiviral interferons. TLR agonists are used as vaccine adjuvants to strengthen immune responses, and TLR overactivation is implicated in sepsis and autoimmune disease, so peptides reported to activate or dampen TLR signalling can push the immune response in either direction.',
  ],
  cortisol: [
    'Cortisol is controlled by the hypothalamic–pituitary–adrenal (HPA) axis: CRH from the hypothalamus prompts ACTH release from the pituitary, which stimulates the adrenal cortex. Levels follow a daily rhythm, peaking shortly after waking and falling to a low around midnight, so the time of a measurement matters as much as the value.',
    'Cortisol raises blood glucose, mobilizes energy stores and restrains inflammation; chronically high levels promote muscle breakdown, abdominal fat, insulin resistance and bone loss. For that reason, research on GH secretagogues tracks cortisol alongside GH, since a compound that raises both may produce partly opposing effects.',
  ],
  prolactin: [
    'Prolactin is made by lactotroph cells of the anterior pituitary. Unlike most pituitary hormones, it is mainly held in check by inhibition: dopamine from the hypothalamus continuously suppresses its release, so drugs that block dopamine receptors raise prolactin, and dopamine agonists such as cabergoline lower it.',
    'Persistently high prolactin can suppress the reproductive axis, causing irregular cycles, reduced libido and, in some cases, milk production outside pregnancy. Pituitary tumours called prolactinomas are a common cause. In GH-secretagogue research, prolactin is measured to judge a compound’s selectivity, because unwanted prolactin release is an off-target hormonal effect.',
  ],
  epigenetic: [
    'Epigenetic marks determine which genes are accessible. DNA methylation, usually at CpG sites, tends to silence genes; chemical modifications of histones, such as acetylation and methylation, loosen or tighten how DNA is packaged; and non-coding RNAs fine-tune expression. These marks can be stable across cell divisions yet change with development, environment and age.',
    'Since 2013, “epigenetic clocks” built from methylation at selected CpG sites have estimated biological age more precisely than chronological age alone predicts many outcomes. They are now used as research endpoints in longevity studies, though what a change in clock age means for health remains debated, and different clocks can disagree for the same person.',
  ],
  'insulin-resistance': [
    'Insulin resistance develops in muscle, liver and fat tissue. Muscle takes up less glucose, the liver keeps releasing glucose and making fat despite insulin, and fat tissue releases more fatty acids. The pancreas compensates by secreting more insulin, and type 2 diabetes appears when beta cells can no longer keep up.',
    'The reference method for measuring insulin sensitivity is the hyperinsulinemic–euglycemic clamp, which is laborious, so studies often use estimates such as HOMA-IR from fasting glucose and insulin. Weight loss and exercise improve insulin sensitivity, and incretin-based drugs improve glycemic control through several routes, including weight reduction and enhanced insulin secretion.',
  ],
  'gastric-emptying': [
    'Gastric emptying is measured most rigorously by scintigraphy, in which a meal labelled with a small amount of radioactive tracer is imaged over several hours. Breath tests using labelled carbon and the absorption of acetaminophen taken with a meal are simpler alternatives used in drug trials.',
    'GLP-1 agonists slow emptying most strongly with short-acting agents; with long-acting agents part of the effect wanes over time, a form of tachyphylaxis. The slowing contributes to fullness and to the gastrointestinal side effects of the class, and anesthesia societies have issued guidance on these drugs before procedures because food may remain in the stomach longer than usual.',
  ],
  'pulsatile-release': [
    'Pulsatility lets the body encode information in timing as well as amount. For GH, the largest pulse typically follows the onset of deep sleep, with smaller pulses through the day; the pattern differs between men and women and flattens with age. For GnRH, pulse frequency itself determines whether the pituitary releases more LH or more FSH.',
    'Receptors can lose responsiveness under constant stimulation, so the pauses between pulses preserve sensitivity. This explains why continuous GnRH agonist exposure suppresses the reproductive axis rather than stimulating it, and why researchers care whether a GH-axis compound amplifies natural pulses or creates a constant signal.',
  ],
  'oxidative-stress': [
    'Reactive oxygen species include superoxide, hydrogen peroxide and the highly damaging hydroxyl radical. Cells neutralize them with enzymes such as superoxide dismutase, catalase and glutathione peroxidase, and with molecules such as glutathione. Oxidative stress is the state in which production outpaces these defences.',
    'ROS are not only harmful: at low levels they act as signals, for example in adapting to exercise, and large antioxidant supplement trials have generally failed to show health benefits. Researchers measure oxidative damage with markers such as malondialdehyde for lipids and 8-OHdG for DNA. Mitochondria-targeted peptides aim to limit ROS at its main source rather than scavenge it everywhere.',
  ],
  neuropeptide: [
    'Neuropeptides differ from classical neurotransmitters such as glutamate. They are made from larger precursor proteins, stored in dense-core vesicles, and typically released with higher-frequency firing. They act slowly and over larger distances, usually through G protein-coupled receptors, so they tune how neural circuits behave rather than carrying moment-to-moment signals.',
    'Familiar examples include substance P (pain), neuropeptide Y (appetite and stress), oxytocin and vasopressin (social behaviour and water balance), orexin (wakefulness) and endorphins. Synthetic research neuropeptides such as semax, built from an ACTH fragment, and selank, built from tuftsin, add a Pro-Gly-Pro tail intended to slow their breakdown.',
  ],
  'synaptic-plasticity': [
    'Long-term potentiation was first described in 1973 in the rabbit hippocampus: brief, high-frequency stimulation produced a lasting increase in the strength of synaptic transmission. Many forms depend on NMDA glutamate receptors, which act as coincidence detectors and let calcium in only when both cells are active, triggering changes that add receptors and strengthen the synapse.',
    'Lasting changes require new protein synthesis and are supported by BDNF signalling through TrkB. Because plasticity is measured in brain slices and animal models, peptide studies showing altered LTP or plasticity markers describe a mechanism; whether that translates to improved memory or cognition in people requires separate human evidence.',
  ],
  'immune-modulation': [
    'The immune system can fail by doing too little (immunodeficiency, chronic infection, poor vaccine response) or too much (autoimmunity, allergy, chronic inflammation). Immune modulators aim to move it toward a healthier balance, for example by enhancing T-cell function or by tilting cytokine production away from inflammatory signals.',
    'Thymosin α1 (thymalfasin) is approved in a number of countries outside the U.S. for hepatitis B and as an immune enhancer, though not by the FDA. Measuring immune modulation is complex: changes in a cytokine or cell count in a study do not necessarily mean better clinical outcomes, so trials tie immune markers to concrete endpoints such as infection rates or response to vaccination.',
  ],
  'antimicrobial-peptide': [
    'Most antimicrobial peptides are 12 to 50 residues long, cationic and amphipathic, with charged and water-avoiding faces. Their positive charge draws them to the negatively charged surfaces of bacterial membranes, which they disrupt by forming pores or dissolving patches of membrane. Human examples include the defensins and LL-37, the single human cathelicidin.',
    'Because they attack membranes rather than a single enzyme, AMPs have been thought less prone to resistance than conventional antibiotics, though bacteria can still adapt. Development has been hampered by toxicity to human cells, instability and cost, so few AMPs have reached the clinic; many also modulate immune responses, which may matter as much as direct killing.',
  ],
  glucagon: [
    'Glucagon is a 29-amino-acid peptide cut from the same precursor as GLP-1, but in pancreatic alpha cells rather than the gut. When blood glucose falls it signals through its receptor in the liver to break down glycogen and make new glucose; it also increases fat breakdown and energy expenditure. Injectable and nasal glucagon are used to rescue severe hypoglycemia.',
    'Adding glucagon receptor activity to GLP-1 agonism is an active research direction. The idea is that glucagon’s effects on energy expenditure and liver fat complement GLP-1’s appetite effects, while GLP-1 offsets glucagon’s tendency to raise glucose. Investigational dual agonists include survodutide and mazdutide; retatrutide adds GIP receptor activity as well.',
  ],
  'ac-sdkp': [
    'Ac-SDKP is broken down mainly by angiotensin-converting enzyme (ACE), the same enzyme blocked by ACE-inhibitor blood-pressure drugs. Patients taking ACE inhibitors have markedly higher Ac-SDKP levels, and some of these drugs’ anti-fibrotic effects in animal models appear to depend on it.',
    'It was first identified as a natural inhibitor of blood-stem-cell proliferation and later studied for anti-inflammatory and anti-fibrotic effects in the heart, kidney and lung. Most evidence comes from cell and animal studies, so Ac-SDKP is best seen as a mechanistic link between thymosin β4 biology and tissue repair rather than an established therapy.',
  ],
  ketogenesis: [
    'Ketogenesis takes place in liver mitochondria. When insulin is low and fatty acids are plentiful, as in fasting, prolonged exercise or carbohydrate restriction, the liver converts acetyl-CoA from fat breakdown into acetoacetate and beta-hydroxybutyrate. These ketone bodies travel in the blood and are used for fuel by the brain, heart and muscle.',
    'Mild ketosis is a normal adaptation. Ketoacidosis, in which ketones accumulate to the point of acidifying the blood, is a medical emergency, most often in type 1 diabetes with insulin deficiency. Metabolic drugs that lower insulin or change fat use can shift ketone levels, so ketones are sometimes tracked as a safety or mechanism marker in metabolic trials.',
  ],
  'lipid-metabolism': [
    'Fats are stored as triglycerides in adipose tissue, released as fatty acids by lipolysis, and burned in mitochondria by beta-oxidation. The liver both makes new fat (de novo lipogenesis) and packages lipids into lipoproteins such as VLDL, which become LDL in circulation. Clinical lipid panels measure total cholesterol, LDL, HDL and triglycerides.',
    'Fat stored in the liver and around organs is more closely tied to metabolic disease than fat under the skin. Trials of metabolic peptides therefore often measure liver fat by MRI (proton-density fat fraction), visceral fat, and lipid panels alongside body weight, and these measures are frequent secondary endpoints in GLP-1 and multi-agonist studies.',
  ],

  // ── Identifiers & Standards ───────────────────────────────────────────────
  'cas-number': [
    'A CAS Registry Number has up to ten digits in three groups separated by hyphens, and the final digit is a check digit calculated from the others, which catches many typing errors. The number itself carries no chemical meaning; it is simply assigned in order as substances are registered.',
    'Different forms of the same compound, such as a free base, an acetate salt and a trifluoroacetate salt, can have different CAS numbers, as can mixtures and stereoisomers. That makes CAS numbers useful for precision but a common source of mismatches, and catalogue CAS numbers for research peptides should be checked against authoritative databases rather than copied from vendor pages.',
  ],
  'pubchem-cid': [
    'PubChem separates three record types: a SID identifies a substance as deposited by a particular source, a CID identifies a unique chemical structure after PubChem standardizes those deposits, and an AID identifies a biological assay. Many SIDs from different suppliers can map to one CID.',
    'Because CIDs are defined by structure, different stereoisomers, salts and mixtures receive different CIDs, and very large or poorly defined peptides may be represented incompletely. A CID makes it possible to pull computed properties such as formula, molecular weight and identifiers like InChIKey, but the match between a CID and a catalogued product still needs checking.',
  ],
  uniprot: [
    'UniProt’s knowledgebase has two sections. Swiss-Prot entries are reviewed by curators who summarize function, modifications, structure and literature; TrEMBL entries are generated automatically and unreviewed. A stable accession identifies each entry, and entries record precursor proteins along with the mature peptide chains cut from them.',
    'For peptide research UniProt is mainly useful for natural peptides and their receptors: it shows where a hormone sits within its precursor, which modifications occur in the body, and which receptor proteins it binds. Synthetic analogs with non-natural residues generally are not represented, and their chemistry is better described by PubChem.',
  ],
  coa: [
    'Example report. Lot A lists 98% HPLC peak area and a mass consistent with the reference. The first figure describes the signal under that test. The second supports the proposed identity. Neither result establishes the amount in the vial, sterility or safety. A missing test is an unanswered question.',
    'A useful certificate of analysis is specific: it names the product and lot number, the test date and the laboratory, and reports each method with its result, such as HPLC purity with the chromatogram and mass spectrometry identity with the measured mass. Further tests can include net peptide content, water content, counter-ion content, endotoxin and sterility.',
    'COAs vary greatly in reliability. Warning signs include identical documents across lots, missing chromatograms or spectra, results without a lab or method, and purity figures with no supporting data. Independent third-party testing of a retained sample offers stronger assurance than a vendor’s own document, but a COA always describes one tested batch, not every vial sold.',
  ],
  'molecular-formula': [
    'Formulas are conventionally written in Hill notation: carbon first, then hydrogen, then other elements alphabetically. A formula determines exact and average mass, which is how a measured mass spectrum can be checked against a claimed structure.',
    'A formula is not unique to one molecule. A peptide and its reversed sequence share the same formula, as do many rearranged isomers, so formula and mass can confirm a structure is plausible but cannot prove it alone. Salt forms also change the formula of the material in the vial, which is why formulas for research peptides should state whether they refer to the free peptide or a salt.',
  ],
  smiles: [
    'SMILES strings write atoms as element symbols, with single bonds implied, “=” for double bonds, parentheses for branches and numbers to close rings. A canonical SMILES is a standardized form so one structure gives one string, while isomeric SMILES adds stereochemistry with @ symbols, which matters for peptides built from chiral amino acids.',
    'SMILES is convenient for software but quickly becomes unreadable for peptides: even short sequences produce long strings, and large peptides are better described by their sequence with modifications. InChI and its hashed form InChIKey are complementary identifiers designed for unique, searchable structure representation.',
  ],
  inn: [
    'The WHO INN programme, running since 1950, builds names from common stems that indicate a drug’s class. Peptide drugs often end in “-tide”; GLP-1 analogs in “-glutide”, as in liraglutide and semaglutide; and peptides that stimulate pituitary hormone release in “-relin”, as in tesamorelin and sermorelin.',
    'An INN refers to the active substance regardless of manufacturer or brand. Ozempic, Wegovy and Rybelsus are different branded products all containing semaglutide. In the U.S. the equivalent is the United States Adopted Name (USAN), which usually matches the INN. Many research peptides have only code names or informal names because they never entered formal drug development.',
  ],

  // ── Research & Regulatory ─────────────────────────────────────────────────
  'research-use-only': [
    'In U.S. regulation the RUO label formally applies to in vitro diagnostic products intended for laboratory research, not clinical diagnosis. Chemical suppliers use similar wording more loosely to indicate a product is not a drug, has not been approved and is not intended for people or animals.',
    'The label describes intended use; it does not change what a product is or make human use legal or safe. The FDA has issued warning letters to sellers of “research” peptides that were in practice marketed for human use. An RUO product also carries no assurance of pharmaceutical manufacturing quality, sterility or accurate labelling, which is one reason independent testing matters.',
  ],
  'clinical-phase': [
    'Before Phase 1, sponsors file an Investigational New Drug application with preclinical safety data. Phase 1 studies typically enrol tens of volunteers; Phase 2 hundreds of patients, testing doses and early efficacy; Phase 3 hundreds to thousands, comparing the drug with placebo or standard care. Some programmes also run small Phase 0 microdose studies.',
    'Most candidates that enter human testing never reach approval, with the steepest losses in Phase 2, where efficacy is first tested in patients. A trial’s phase therefore signals how much is known: Phase 1 data mainly describe safety and pharmacokinetics, and positive Phase 2 results frequently fail to replicate in larger Phase 3 trials.',
  ],
  'fda-approved': [
    'Approval is granted for a specific product, indication, population, dose and formulation, based on a New Drug Application (NDA) or Biologics License Application (BLA). Since 2020, peptides of 40 amino acids or fewer are regulated as drugs under NDAs, while longer chains count as proteins and are regulated as biologics. Accelerated approval allows earlier access based on surrogate endpoints, with confirmatory trials required.',
    'Approval of a molecule does not extend to every product containing it. Compounded versions, research-grade material and unapproved salt forms are not FDA-approved products even when the active ingredient matches an approved drug, and approval for one indication does not establish safety or efficacy for others.',
  ],
  'randomized-controlled-trial': [
    'Randomization balances known and unknown factors between groups, so differences in outcomes can be attributed to the treatment. Good trials also conceal allocation, so investigators cannot predict the next assignment, pre-register their primary endpoint and analysis plan, and analyze participants by the group they were assigned to (intention-to-treat).',
    'RCTs have limits. Strict eligibility criteria can make participants unlike typical patients, short trials miss long-term effects, and rare adverse events may only appear after approval. Many research peptides have no RCT evidence in people, which is why an evidence summary should state clearly whether human randomized data exist at all.',
  ],
  placebo: [
    'A placebo should look, feel and, for injections, be given exactly like the active treatment, so participants and investigators cannot tell them apart. Placebo groups often improve substantially through natural recovery, regression to the mean and expectation effects; the nocebo effect describes side effects reported on placebo.',
    'Placebo control is not always ethical: when an effective treatment exists for a serious condition, new drugs are usually compared against it (an active comparator) or added on top of standard care. Reporting the placebo-adjusted difference, rather than the change in the treated group alone, is what makes trial results interpretable.',
  ],
  'double-blind': [
    'Blinding can be single (participants only), double (participants and those running the trial or assessing outcomes) or triple (adding the analysts). Unblinded or open-label trials are prone to bias, especially for subjective outcomes such as pain, mood or quality of life.',
    'Blinding can fail in practice when a drug has noticeable effects. GLP-1 agonists, for example, commonly cause nausea and marked appetite loss, which can let participants guess their assignment. Researchers sometimes ask participants to guess their group at the end of a trial to assess how well blinding held.',
  ],
  endpoint: [
    'Endpoints are classified by importance and type. Hard clinical endpoints, such as death, heart attack or stroke, matter most to patients but need large, long trials. Major adverse cardiovascular events (MACE), a composite of such outcomes, are the primary endpoint of cardiovascular outcome trials; the SELECT trial found semaglutide reduced MACE by 20% in people with obesity and cardiovascular disease.',
    'Surrogate endpoints such as HbA1c, blood pressure or LDL cholesterol change faster but only matter to the extent they predict real outcomes, and some surrogates have misled. Changing endpoints after a trial starts, or highlighting a favourable secondary endpoint when the primary one failed, are warning signs in reading results.',
  ],
  'adverse-event': [
    'Severity is commonly graded with the Common Terminology Criteria for Adverse Events (CTCAE) from Grade 1 (mild) to Grade 5 (death). Separately, investigators judge causality, from unrelated to definitely related to the study drug. An event can be serious without being severe, and vice versa: “serious” refers to outcomes such as hospitalization, not intensity.',
    'Adverse events in trials are coded with a standard dictionary (MedDRA) so they can be compared across studies. After approval, safety monitoring continues through reporting systems such as the FDA Adverse Event Reporting System (FAERS), which can reveal rare effects but cannot alone establish that a drug caused them.',
  ],
  'off-label': [
    'Off-label prescribing is common and sometimes well supported by evidence, particularly in specialties such as oncology and pediatrics where trials in every population are impractical. It is, however, distinct from promotion: manufacturers are generally restricted from marketing their products for unapproved uses.',
    'Off-label use is not the same as research-chemical use. It concerns approved, quality-controlled drugs prescribed by licensed clinicians; buying an unapproved research peptide is a different situation, with no approved product, no labelled dose and no manufacturing assurance.',
  ],
  'orphan-drug': [
    'The U.S. Orphan Drug Act of 1983 created incentives for diseases too rare to attract investment otherwise. Besides seven years of market exclusivity for the approved orphan indication, sponsors can receive tax credits on clinical trial costs and exemption from certain application fees. The EU and Japan run similar programmes with their own criteria.',
    'Designation is not approval: it is granted early, based on the rarity of the disease and a plausible rationale, and many designated drugs never reach the market. A compound described as holding orphan designation should not be read as having proven efficacy.',
  ],
  'wada-prohibited': [
    'WADA’s list is organized into categories. S2 covers peptide hormones, growth factors and related substances, including GH, its releasing factors and secretagogues; S0 covers non-approved substances, any pharmacological substance not approved for human therapeutic use, under which compounds such as BPC-157 are explicitly named. Many of these are prohibited at all times, in and out of competition.',
    'Athletes are strictly liable for any prohibited substance in their samples, regardless of intent or the product’s labelling. Contaminated or mislabelled products add risk: research peptides and supplements are not made to pharmaceutical standards, so a product can contain substances not listed on its label.',
  ],
  'peer-reviewed': [
    'Typical peer review involves two or three reviewers who assess methods, analysis and conclusions, often anonymously, and recommend acceptance, revision or rejection. It is not designed to detect fraud, and reviewers rarely re-analyze raw data, so errors and occasionally fabricated results do get published and are later corrected or retracted.',
    'Preprints, papers posted before peer review on servers such as bioRxiv and medRxiv, speed sharing but have not been checked. Predatory journals, which charge fees while performing little or no review, mimic legitimate journals. Checking where and how a paper was published is part of judging its weight.',
  ],
  'systematic-review': [
    'A good systematic review pre-registers its protocol, for example in PROSPERO, searches several databases comprehensively, screens studies against explicit criteria, assesses each study’s risk of bias and follows reporting standards such as PRISMA. Cochrane reviews are a well-known example of this approach in medicine.',
    'Pooling studies does not fix their flaws. A meta-analysis of small, biased trials produces a precise-looking but biased answer, and high heterogeneity, measured with statistics such as I², means studies disagree too much for a single average to be meaningful. Reviews are also only as current as their search date.',
  ],
  biomarker: [
    'The FDA–NIH BEST resource classifies biomarkers by use: diagnostic, monitoring, pharmacodynamic or response, predictive, prognostic, safety and susceptibility. The same measurement can serve different roles; IGF-1, for example, can monitor GH-axis activity or act as a pharmacodynamic marker of a GH secretagogue.',
    'A biomarker change is not automatically a health benefit. To be accepted as a surrogate endpoint, a marker must reliably predict clinical outcomes across treatments, and several once-trusted markers have failed that test. Reading peptide studies, it helps to ask whether a reported change is in a validated marker or an exploratory one.',
  ],
  'in-vitro': [
    'In vitro experiments range from purified proteins in a test tube to cultured cells and organoids. They allow controlled conditions and mechanistic questions that are impossible in a whole organism, and they are cheap and fast enough to screen many compounds.',
    'Their limits are important for interpreting peptide claims. Concentrations tested in cells often exceed anything achievable in blood; cultured cells lack the absorption, metabolism and immune context of a body; and many effects seen in vitro do not appear in vivo. In vitro results are hypothesis-generating rather than evidence of effects in people.',
  ],
  'in-vivo': [
    'In vivo work typically begins in rodents and may proceed to larger animals before human studies. It shows how a compound is absorbed, distributed and cleared and whether effects seen in cells appear in a whole organism at tolerable doses.',
    'Animal results still translate imperfectly: species differ in receptors, metabolism and disease biology, and doses do not scale simply by body weight. Many interventions that work in mouse models fail in human trials, so in vivo evidence from animals is stronger than cell data but weaker than controlled human studies.',
  ],
  preclinical: [
    'Before a compound may be given to people in the U.S., regulators expect preclinical pharmacology, pharmacokinetics and toxicology data, much of it conducted under Good Laboratory Practice standards. These studies establish a starting dose and identify organs that need monitoring.',
    'A compound can remain “preclinical” indefinitely if no one sponsors human trials. For many research peptides, published literature consists largely of rodent studies from a small number of groups, which is a reason to treat claimed benefits as hypotheses rather than established effects.',
  ],
  'dose-response': [
    'Dose-response curves are usually plotted against the logarithm of dose, giving a characteristic S shape. The ED50 or EC50 marks the dose or concentration giving half the maximal effect and measures potency; the plateau, Emax, measures efficacy. Comparing curves for desired effects and side effects shows a drug’s therapeutic window.',
    'Phase 2 trials test several doses to map this relationship before Phase 3 commits to one or two. Non-monotonic curves, in which effects fall at higher doses, can arise from receptor desensitization or effects at other targets, and they are a reason not to extrapolate beyond studied doses.',
  ],
  pharmacokinetics: [
    'Key PK parameters include Cmax (peak concentration), Tmax (time to peak), AUC (total exposure), clearance, volume of distribution and half-life. Together they describe how much of a compound reaches the blood, how long it stays and how widely it spreads into tissues.',
    'Peptides have characteristic PK. Most are cleared by proteolysis and kidney filtration rather than liver enzymes, so drug–drug interactions through liver metabolism are less common than with small molecules. Modifications such as albumin-binding fatty acids, PEGylation or fusion to larger proteins work mainly by changing clearance and distribution.',
  ],
  pharmacodynamics: [
    'PD is often summarized with concentration–effect models: the effect rises with concentration until it plateaus at Emax, with EC50 marking half-maximal effect. Some drugs show a delay between peak concentration and peak effect, because the effect depends on downstream processes such as gene expression.',
    'For peptides, PD measures range from receptor activation in cells to biomarkers in people, such as glucose and insulin for incretins or IGF-1 for the GH axis. Linking PK to PD lets researchers choose doses and intervals that keep exposure in the useful range.',
  ],
  mash: [
    'MASH is the inflammatory, scarring stage of MASLD (metabolic dysfunction-associated steatotic liver disease), names adopted in 2023 to replace NAFLD and NASH. It is diagnosed by liver biopsy or increasingly estimated with non-invasive tests, and fibrosis stage is the strongest predictor of liver-related outcomes.',
    'Regulatory trials use biopsy endpoints: resolution of steatohepatitis without worsening fibrosis, or improvement in fibrosis by at least one stage. Resmetirom became the first FDA-approved MASH treatment in 2024, and semaglutide received accelerated approval for MASH with moderate to advanced fibrosis in 2025.',
  ],
  hsdd: [
    'HSDD is defined by persistent or recurrent lack of sexual thoughts, fantasies or desire causing marked distress, not explained by another medical condition, medication or relationship problems. Later DSM editions folded the female diagnosis into female sexual interest/arousal disorder, but HSDD remains the term used in drug labels and trials.',
    'Two drugs are FDA-approved for HSDD in premenopausal women: flibanserin, a daily oral tablet approved in 2015, and bremelanotide, an as-needed injection approved in 2019. Bremelanotide acts on melanocortin receptors in the brain, while flibanserin acts on serotonin receptors.',
  ],

  // ── Dosing & handling (additional terms) ─────────────────────────────────
  intranasal: [
    'The nasal cavity offers a large, well-supplied surface, but practical limits are tight: only around a hundred microlitres per nostril can be given before liquid runs out or down the throat, and mucociliary clearance sweeps material away within minutes. Large peptides cross the mucosa poorly, so formulations sometimes include absorption enhancers.',
    'Approved intranasal peptide products include desmopressin and salmon calcitonin, showing the route can work. Delivery to the brain along olfactory and trigeminal nerve pathways is supported mainly by animal studies and remains difficult to quantify in humans.',
  ],
  intramuscular: [
    'Common intramuscular sites include the deltoid, the outer thigh (vastus lateralis) and the gluteal muscles. Muscle tolerates larger volumes than the subcutaneous layer, which makes it suitable for depot formulations that release drug over weeks.',
    'Several long-acting peptide products are given intramuscularly, including depot forms of octreotide and leuprolide, where microspheres slowly release the peptide. Faster initial absorption is not guaranteed: it depends on the formulation as much as on the route.',
  ],
  'water-for-injection': [
    'Water for Injection is defined by pharmacopeias such as the USP, which set limits for conductivity, organic carbon and bacterial endotoxins; it is produced by distillation or an equivalent purification process. Sterile Water for Injection is WFI that has been packaged and sterilized for direct use.',
    'Because WFI contains no preservative, any microbes introduced when a vial is opened can grow. For that reason it is typically used for preparations that are used promptly or for peptides incompatible with benzyl alcohol, with remaining solution discarded rather than stored for repeated use.',
  ],
  'peptide-stability': [
    'Chemical degradation pathways in peptides are well characterized. Asparagine, especially next to glycine, deamidates; methionine, cysteine and tryptophan oxidize; aspartate can form cyclic intermediates that cleave or isomerize the chain; and some sequences form diketopiperazines at the N-terminus. Physical instability includes aggregation, adsorption to surfaces and precipitation.',
    'Formulation scientists control these with pH, buffers, antioxidants, excipients and storage conditions, and establish shelf life through real-time and accelerated stability studies. Research-grade peptides rarely come with such data, so conservative handling, minimal time in solution, protection from light and avoiding freeze-thaw cycles, is the practical safeguard.',
  ],
  'freeze-thaw': [
    'Damage during freezing comes partly from ice itself and partly from freeze concentration: as water crystallizes, the peptide, salts and buffer are concentrated in the shrinking liquid phase, and some buffers shift pH sharply as they crystallize. These conditions encourage aggregation and chemical degradation.',
    'Dividing a solution into single-use aliquots means each portion is thawed only once. Lyophilized powder is far less sensitive, which is why freeze-thaw concerns apply mainly to reconstituted solutions and to stock solutions in laboratories.',
  ],
  'insulin-syringe': [
    'The U-100 scale means 100 units per millilitre, so 10 units equal 0.1 mL regardless of what the syringe contains. Insulin syringes come in 0.3, 0.5 and 1 mL sizes; smaller barrels have finer graduations and are easier to read accurately at small volumes.',
    'The units marked on the syringe measure volume, not the amount of a peptide. How much peptide a given number of units contains depends entirely on the solution’s concentration, which is set at reconstitution. Confusion between syringe units and peptide amounts is a common source of large errors.',
  ],
  diluent: [
    'Diluent choice depends on the peptide and on how the solution will be used. Bacteriostatic water suits solutions entered repeatedly; sterile water for injection or sodium chloride 0.9% suit single use; and dilute acetic acid helps dissolve some basic or hydrophobic sequences that resist water.',
    'Diluents can also interact with peptides. Benzyl alcohol can reduce the stability of certain proteins, salt can cause some peptides to precipitate, and pH influences degradation rates. Where a manufacturer specifies a diluent, that specification reflects testing and takes precedence over generic advice.',
  ],
  hplc: [
    'Peptides are usually analyzed by reversed-phase HPLC on a C18 column, eluting with a gradient of water and acetonitrile containing a little trifluoroacetic acid, with UV detection around 214–220 nm, where the peptide bond absorbs. More hydrophobic molecules elute later.',
    'HPLC purity is a relative measure: the main peak’s share of the total area detected at that wavelength. It can miss impurities that co-elute with the main peak or absorb weakly, and it does not measure water, salts or net peptide content. Mass spectrometry can supply additional evidence about identity. A chromatogram helps readers assess the reported result in context.',
  ],
  'mass-spectrometry': [
    'For peptides, electrospray ionization (ESI) produces multiply charged ions, so a spectrum shows a series of peaks at different mass-to-charge ratios that software deconvolutes into the molecular mass. MALDI-TOF typically yields singly charged ions and is common for quick checks. High-resolution instruments measure mass to within a few parts per million.',
    'For example, changing the order of two amino acids leaves a peptide’s total mass unchanged. The intact mass alone cannot distinguish those sequences. Tandem mass spectrometry can provide additional information about the order of residues through the masses of fragments. The strength of the identification depends on how much of the sequence the data cover.',
  ],
  'cyclic-peptide': [
    'Cyclization can be head-to-tail, side chain to side chain (for example a lactam bridge between lysine and aspartate, as in bremelanotide), side chain to terminus, or via disulfide bonds, as in octreotide and linaclotide. Stapled peptides use synthetic linkers to lock a helix in place.',
    'Nature uses cyclic peptides widely; cyclosporine, an immunosuppressant from a fungus, is cyclic and unusually able to be absorbed orally, which has made it a model for designing cell-permeable peptides. Cyclization adds synthetic steps and can create side products, so purity analysis needs to distinguish the cyclic product from linear precursors.',
  ],
  acetylation: [
    'In human cells, N-terminal acetylation is one of the most common protein modifications: most proteins are acetylated at their N-terminus by N-terminal acetyltransferase enzymes as they are made. Among bioactive peptides, α-MSH and thymosin β4 carry natural N-terminal acetyl groups.',
    'Removing the positive charge of the free amine changes how a peptide interacts with membranes and receptors, so acetylation can raise or lower activity. Synthetic sequences mark it with the prefix “Ac-”, and an acetylated and a non-acetylated version of the same sequence are distinct compounds with different masses.',
  ],
  amidation: [
    'In the body, amidation is carried out by the enzyme peptidylglycine α-amidating monooxygenase (PAM), which converts a C-terminal glycine into an amide on the preceding residue. A large share of bioactive peptide hormones and neuropeptides is amidated, including oxytocin, vasopressin, calcitonin, GHRH and many others.',
    'For some peptides the amide is essential: removing it can cut receptor activity dramatically. Synthetic sequences mark it with the suffix “-NH2”, and the amidated and free-acid versions differ in mass by about one dalton, a difference mass spectrometry can detect.',
  ],
  'protecting-group': [
    'In Fmoc-based synthesis, the temporary Fmoc group on the backbone amine is removed with a mild base (piperidine) before each coupling, while side chains carry acid-labile groups such as tBu, Trt, Boc and Pbf that survive repeated deprotection and come off only in the final acid cleavage. This orthogonality is what makes stepwise synthesis possible.',
    'Special protecting groups are used for selective chemistry, such as Acm on cysteine to control which pairs form disulfide bonds. Incomplete removal leaves adducts with characteristic mass shifts, and reactive fragments released during cleavage can attach to sensitive residues unless scavengers are added to the cleavage mixture.',
  ],
  resin: [
    'Classic resins are polystyrene beads cross-linked with about 1% divinylbenzene, which swell in synthesis solvents so reagents can reach the growing chains; PEG-based resins swell in a wider range of solvents and can improve synthesis of difficult sequences. Loading, in millimoles of attachment sites per gram, sets how much peptide a batch of resin can make.',
    'A linker on the resin determines cleavage conditions and the C-terminal form. 2-chlorotrityl resins allow very mild cleavage that keeps side-chain protection intact, useful for making protected fragments that are later joined into longer peptides.',
  ],
  tfa: [
    'TFA is used both to cleave peptides from the resin and as an additive in HPLC purification, so purified peptides typically end up as trifluoroacetate salts, with TFA paired to basic residues and the N-terminus. The counter-ion can make up a substantial fraction of the powder’s weight, often 10% or more for peptides rich in basic residues.',
    'Residual TFA can affect cell-based experiments and is undesirable in clinical products, so pharmaceutical peptides are usually converted to acetate or hydrochloride salts by ion exchange. Counter-ion content is one reason net peptide content is lower than gross weight.',
  ],
  'deletion-sequence': [
    'Coupling efficiency compounds across a synthesis. At 99% efficiency per step, a 40-residue peptide yields only about two thirds full-length product, with the rest made up of deletion and other impurities; at 98% the share drops to under half. Difficult sequences, often hydrophobic stretches that aggregate on the resin, lower efficiency further.',
    'Deletion sequences are hard to remove because they closely resemble the target, differing by a single residue, and can elute near it in HPLC. Mass spectrometry identifies them by mass differences matching a missing amino acid. Capping unreacted chains after each coupling makes truncated impurities easier to separate.',
  ],
  'isoelectric-point': [
    'The pI depends on the ionizable groups in a peptide: the N- and C-termini and the side chains of aspartate, glutamate, histidine, cysteine, tyrosine, lysine and arginine. A peptide rich in lysine and arginine has a high pI and is positively charged at neutral pH; one rich in aspartate and glutamate has a low pI.',
    'Formulators keep solution pH away from the pI to improve solubility, and dissolving a stubborn peptide in mildly acidic or basic solution exploits the same principle. Calculated pI values are estimates, since the local environment shifts how groups ionize, and terminal modifications such as amidation or acetylation change the result.',
  ],
  'd-amino-acid': [
    'D-amino acids are used both to resist degradation and to shape structure, since they favour different backbone turns. Approved and research peptides containing them include octreotide (D-Phe, D-Trp), desmopressin (D-Arg), leuprolide (D-Leu) and GHRPs such as GHRP-6 (D-Trp) and ipamorelin (D-2-naphthylalanine and D-Phe).',
    'Swapping every residue to the D form and reversing the sequence gives a “retro-inverso” peptide, which can partly mimic the side-chain layout of the original while resisting proteases. D-amino acids occur in nature too, for example in bacterial cell walls and some animal venoms.',
  ],
  pegylation: [
    'PEG chains bind water and occupy a large volume. This can slow filtration by the kidneys and reduce the access of enzymes that break down the peptide. Approved PEGylated products include pegfilgrastim, peginterferons and pegcetacoplan, a PEGylated cyclic peptide used for rare blood and eye disorders.',
    'Drawbacks include reduced activity when PEG blocks the binding site, possible accumulation of PEG in tissues with long-term use, and antibodies against PEG, which some people have even before treatment. Fatty-acid acylation is a common alternative for small peptides.',
  ],
  spps: [
    'Bruce Merrifield introduced solid-phase synthesis in 1963 and received the 1984 Nobel Prize in Chemistry for it. Two chemistries dominate: Fmoc/tBu, now the standard, which uses mild base for each deprotection and acid at the end; and the older Boc/Benzyl method, which requires stronger acids such as hydrogen fluoride for final cleavage.',
    'SPPS works best up to roughly 50 residues; beyond that, cumulative coupling losses and aggregation make direct synthesis difficult, and longer chains are often assembled from fragments, for example by native chemical ligation. Coupling reagents, solvents and automated or microwave-assisted synthesizers determine how efficiently difficult sequences can be made.',
  ],
  'binding-affinity': [
    'The dissociation constant (Kd) is the concentration at which half the receptors are occupied at equilibrium; lower values mean tighter binding. Ki is derived from competition experiments, and IC50 is the concentration that inhibits a response by half, which depends on assay conditions and can be converted to Ki with the Cheng–Prusoff equation.',
    'Binding and function are separate: a compound can bind tightly but activate weakly, as with partial agonists. Values depend on species, cell system and assay, so affinities from different papers are not directly comparable. Selectivity is often expressed as the ratio of affinities at two receptors.',
  ],
}
