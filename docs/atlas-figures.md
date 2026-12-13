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
