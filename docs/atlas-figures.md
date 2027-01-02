# Atlantic illustration standard

Each illustrated record has a square thumbnail and three 420 × 540 figures. Use the same order on monographs and in downloads. The catalog record supplies the name, mass, formula, PubChem CID and retrieval dates.

## 01 / Structure

Use PubChem 2D heavy-atom connectivity. Rotate the principal axis horizontally with the first heavy atom on the left, preserving handedness in the drawing. The orientation does not identify the N-terminus. Each map fits its own frame. Label it “Not to scale” and show the mass in Da. Omit hydrogens, bond order and stereochemistry. Carbon is navy, nitrogen blue, oxygen red, sulfur ochre and copper brown. For GHK-Cu, distinguish the anionic deposit from the neutral catalog mass. Dashed contacts show copper coordination.

To rebuild, place the PubChem V2000 files from `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/{CID}/SDF?record_type=2d` in one directory as `{CID}.sdf`. From the repo root run `node --experimental-strip-types scripts/atlas-maps.mjs /path/to/files`. The generator checks the CID and elemental counts. Review any differences against the deposit before committing. The build uses checked-in SVGs and makes no PubChem request for artwork.

## 02 / Mechanism

Use a navy background and label the specific model or target. Match the mechanism status in the homepage atlas. Established describes a known interaction, proposed describes a hypothesis, and unresolved identifies an open question. Never infer a direct receptor interaction from a gene-expression study. Include a visible reference or monograph path and the source URL in SVG metadata. Keep the research-use notice and status visible after rasterization.

## 03 / Evidence

Use saved ClinicalTrials.gov studies and PubMed citations. Assign each study to its highest listed phase. Each dot represents one citation, capped at 40. Show both retrieval dates. Counts describe search coverage and do not measure efficacy. Cite the selected paper separately from the mechanism, particularly for related compounds.

## Checks

Run `npm test` and the catalog smoke check against a production build. Review each new SVG and PNG at phone and desktop sizes. Check line breaks, legend spacing, readable source labels, and whether a proposed pathway could be mistaken for a clinical outcome.

## Source review on 2026-12-13

The 20 homepage selections matched 19 distinct MED records in Europe PMC by PMID and title. Both CJC entries cite the same human study, which only studied the long-acting analog. The table separates each selected publication from the source for the illustration. Numbers in the last two columns are PMIDs unless otherwise indicated. The review used bibliographic records, available abstracts and the FDA label. It did not independently reproduce the experiments.

| Compound | PubChem CID | Heavy atoms / bonds | Homepage | Diagram evidence and boundary |
| --- | ---: | ---: | --- | --- |
| GHK-Cu | 139035031 | 25 / 24 | 37062921 | 42797253 covers copper coordination. Three additional contacts appear dashed. |
| Tesamorelin | 16137828 | 361 / 363 | 25038357 | 31644039 identifies the analog. 39934495 describes the receptor pathway. |
| BPC-157 | 9941957 | 100 / 103 | 20225319 | 27847966 and 21030672 describe different preclinical models. |
| Epitalon | 219042 | 27 / 26 | 40908429 | 40908429 reports cell-line findings only. |
| Ipamorelin | 9831659 | 52 / 55 | 10496658 | 9849822 and 32801950 support secretagogue activity and receptor identity. |
| TB-500 | 62707662 | 62 / 61 | 38382158 | 38382158 distinguishes the acetylated fragment and its metabolites. Actin binding remains proposed for the fragment. |
| MOTS-c | 146675088 | 153 / 158 | 36687680 | 25738459 describes preclinical AMPK signaling. |
| CJC-1295 with DAC | 91971820 | 258 / 261 | 16352683 | 15817669 describes albumin conjugation and pituitary activity in rats. |
| CJC-1295 without DAC | 56841945 | 238 / 240 | 16352683, related only | 34665524 distinguishes the forms analytically. The pathway is proposed. |
| Sermorelin | 16132413 | 236 / 238 | 18046908, commentary | 34665524 identifies the analog. 39934495 describes the receptor pathway. |
| Semax | 9811102 | 57 / 60 | 16996037 | 16996037 measures expression in rats. |
| Selank | 11765600 | 53 / 55 | 28293190 | 28293190 measures transcription in IMR-32 cells. |
| DSIP | 68816 | 60 / 61 | 16539679 | 16539679 reviews an unresolved hypothesis. |
| PT-141 | 9941379 | 74 / 78 | 31599840 | [FDA label §12.1](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/210557s000lbl.pdf) supports receptor agonism. The clinical pathway remains uncertain. |
| KPV | 125672 | 24 / 24 | 18061177 | 18061177 reports cellular uptake and mouse findings. |
| Semaglutide | 56843331 | 291 / 296 | 28266779 | 26308095 describes GLP-1 receptor agonism. |
| Tirzepatide | 166567236 | 341 / 350 | 40353578 | 30473097 describes dual agonism. Matching symbols do not imply equal potency. |
| Retatrutide | 171390338 | 335 / 343 | 37366315 | 35985340 describes triple agonism. The compound remains investigational. |
| Cagrilintide | 171397054 | 309 / 316 | 34798060 | 40204768 describes binding to amylin and calcitonin receptors. |
| AOD-9604 | 71300630 | 126 / 128 | 41966639 | 11713213 reports changes in receptor expression in mice and argues against direct β3 activation. |

The GHK-Cu deposit describes C14H21CuN6O4− at 400.90 Da. The catalog describes neutral C14H22CuN6O4 at 401.91 Da. Other formulas matched. The SDF and catalog masses agree to the lower reported precision for tesamorelin (5136 and 5135.9), sermorelin (3357.9 and 3358) and KPV (342.43 and 342.4).

The incretin pages keep their interactive sequence views, compact receptor panels and separate trial downloads. The atlas uses the same target sets for its portrait downloads. Maps use catalog masses, including the label values for semaglutide (4113.58 Da) and tirzepatide (4813.53 Da). The PubChem SDFs report 4114 and 4813 respectively.

For an independent connectivity check, read the V2000 atom and bond blocks directly from PubChem. Drop hydrogens, numbering the remaining atoms from zero in file order. Encode each pair of indices smaller first as `i-j`. Sort pairs lexicographically, keeping type 6 contacts from `PUBCHEM_NONSTANDARDBOND` separate. Join the three comma-separated lists of element symbols, ordinary edges and contacts with `|` and hash the UTF-8 string with SHA-256. The tests reconstruct this signature from SVG colors and path endpoints for each map and thumbnail. Update the expected signatures only from reviewed deposits.

## Side-by-side molecular maps

For the standalone NAD+ monograph, use CID 5892 and run `node --experimental-strip-types scripts/atlas-maps.mjs /path/to/files --monograph-only`. This map depicts the nadide record, including both phosphorus atoms. It is outside the Atlas comparison set.

Thumbnails whose heavy-atom radius would fall below 0.72 in the 100×100 plate are a coarse schematic of that same fitted layout: fewer marks, at least 2.15 units across, with the full atom count kept on `data-atoms`. The 420×540 map remains the deposit. Connectivity hashes cover full plates only.

The comparison view at `/research-atlas/compare` combines 20 existing illustrated records with the 80 structure-only entries in `src/lib/atlas-expansion.ts`. For the latter, use the same PubChem input format and run `node --experimental-strip-types scripts/atlas-maps.mjs /path/to/files --expanded`. The thumbnails and downloadable SVGs use the existing map generator. No new receptor or pathway assignments are implied.

The highest registered phase filter uses the saved ClinicalTrials.gov records. It describes the available study records, not evidence quality, efficacy or approval. Mass bars share one linear scale. The molecular maps are independently fitted to their frames.

## Maps without a PubChem CID

`data/structures/enicepatide.sdf` is a V2000 file drawn from the structure named in WHO Recommended INN List 95 (C226H345FN48O67, 342 heavy atoms, 351 bonds). Run `node --experimental-strip-types scripts/atlas-maps.mjs data/structures --pending` to rebuild its map. The figure says "CID pending" and cites the PubChem substance record. It stays outside the atlas comparison set and never supports the Chemistry verified badge. Move it to the PubChem path once a CID exists, and check connectivity against the deposit.

## Catalog 2D structures

The separate structure card uses the original 600 × 600 PubChem PNG from `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/{CID}/PNG?image_size=600x600`. The CID filename under `public/structures` follows the verified catalog identity. Keep the reviewed Apelin-13 WebP and custom sequence diagrams separate. Live compound search can request structures outside the catalog.

When adding or replacing an image, check the compound, molecular form and depiction against the PubChem record. Record the SHA-256 of the original file under its catalog slug in `src/components/structure-digests.json`. Run `npx vitest run src/components/specimen-rendering.test.ts src/lib/atlas-expansion.test.ts` to check identity, file integrity, dimensions and map legends.
