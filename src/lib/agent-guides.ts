// Written, cited answers to the two handling questions our own pages suggest.
// Only whole questions match: anything with extra detail goes to the model ladder.
import { PEPTIDES } from './peptides'
import { BASIS_LABEL, fragileNote, labelWindows } from './peptide-stability'
import type { AgentSource } from './agent-source-records'
import type { DirectAnswer } from './agent-direct'

// AgentPrompt may append identifiers in parentheses, such as "(PubChem CID 1)".
const END = String.raw`\s*\??\s*(?:\((?:PubChem CID|UniProt|NCT)\b[^()]*\))?\s*$`
const COA_RE = new RegExp(
  String.raw`^\s*how (?:do|can|should|would) (?:i|you|we) (?:read|interpret|understand|check) (?:an?|the|my) (?:research )?(?:peptide(?:'s|’s)? )?(?:coa|certificate of analysis)(?: for an? (?:research )?peptide)?${END}`, 'i')
const STORAGE_RES = [
  String.raw`^\s*how stable (?:is|are) (.{1,80}?) (?:after|once|when) reconstitut(?:ion|ed)(?: with bacteriostatic water)?,? and how should (?:the solution|it|they) be stored${END}`,
  String.raw`^\s*how (?:do|should) (?:i|you|we) store (?:an? )?reconstituted (.{1,80}?)${END}`,
  String.raw`^\s*how should (?:an? )?reconstituted (.{1,80}?) be stored${END}`,
  String.raw`^\s*how long (?:does|do|is|are|will) (?:an? )?reconstituted (.{1,80}?) (?:last|good|stable)(?: in the (?:fridge|refrigerator)| refrigerated)?${END}`,
].map(source => new RegExp(source, 'i'))
const GENERIC_RE = /^(?:research )?peptides?(?: solutions?| vials?)?$/i

const COA_ANSWER = `A certificate of analysis (COA) reports test results for one lot of material. Work through it in this order:

1. **Match the lot number.** It should be the same on the report and the vial, with a test date. Otherwise the results may describe different material.
2. **See who did the testing.** Look for a named laboratory. If you can, confirm the report with that lab directly.
3. **Check identity.** Mass spectrometry compares the measured mass with the expected mass. A match supports identity, but it doesn't prove the sequence: rearranged amino acids can have the same mass.
4. **Check purity.** HPLC purity is the main peak's share of the total signal. Look for the chromatogram as well as the percentage. High purity alone doesn't show that it's the right peptide.
5. **Look for net peptide content.** The powder also holds water and salts, so 99% purity doesn't mean 99% of the weight is peptide.
6. **Note what's missing.** Purity results say nothing about sterility or bacterial endotoxin. Those need separate tests.

Even a complete COA covers only the sample tested. It doesn't show that a product is safe or approved for use in people.

You can paste a report into the [COA decoder](/tools/coa-decoder) to see which of these results it includes.`

const COA_SOURCES: AgentSource[] = [
  {
    title: 'Certificate of Analysis', label: 'American Peptide · Glossary', url: '/glossary/coa', models: [],
    passage: 'A useful certificate of analysis is specific: it names the product and lot number, the test date and the laboratory, and reports each method with its result.',
  },
]

// The source panel shows research records and our own pages only; the CDC page is linked in the text.
const STORAGE_SOURCES: AgentSource[] = [
  {
    title: 'Designing Formulation Strategies for Enhanced Stability of Therapeutic Peptides in Aqueous Solutions: A Review',
    label: 'PubMed · PMID 36986796', url: 'https://pubmed.ncbi.nlm.nih.gov/36986796/', pmid: '36986796', models: [],
    passage: 'Unfortunately, peptides are often unstable in aqueous solutions, affecting stability and bioactivity.',
  },
]

// Most compounds add nothing here: a warning is only worth printing when it is
// specific, and the silence is what keeps the rare ones legible.
function specifics(slug?: string): string {
  if (!slug) return ''
  const lines: string[] = []
  const fragile = fragileNote(slug)
  if (fragile) {
    const cited = fragile.citations
      .map(citation => `[${BASIS_LABEL[citation.basis].toLowerCase()}](${citation.url})`)
      .join(', ')
    lines.push(`**This one is an exception.** ${fragile.reason} ${fragile.care} (${cited})`)
  }
  const labels = labelWindows(slug)
  if (labels.length) {
    lines.push(
      ['**What approved products say.** Their windows were set for one tested formulation and do not carry over to research material:',
        ...labels.map(label => `- [${label.product}](${label.url}): ${label.window}`)].join('\n'),
    )
  }
  return lines.length ? '\n\n' + lines.join('\n\n') : ''
}

function storageAnswer(name?: string, approved = false, slug?: string): string {
  const opening = name
    ? `There isn't one shelf life to rely on for reconstituted ${name}.`
    : `There isn't one shelf life that fits every reconstituted peptide.`
  return `${opening} It depends on the sequence, concentration, pH, diluent and temperature, so go by stability data for the exact product.

- **Peptides break down faster in water.** They are [often unstable in solution](https://pubmed.ncbi.nlm.nih.gov/36986796/), which is why many are supplied as dry powder.
- **Temperature:** follow the product's instructions. Without them, laboratories commonly keep solutions at 2–8 °C, away from light. Cold slows breakdown but doesn't stop it.
- **Freezing:** avoid repeated freezing and thawing, which can make some peptides clump or lose activity.
- **The 28-day limit is about contamination.** [CDC cites a standard](https://www.cdc.gov/injection-safety/hcp/clinical-safety/index.html) for discarding an opened multi-dose vial within 28 days unless the manufacturer gives another date. It doesn't show that a peptide stays intact for 28 days.
- **Bacteriostatic water has limits.** Its preservative slows bacterial growth. It doesn't make a solution sterile.${specifics(slug)}

A clear solution can still have broken down or be contaminated. Cloudiness, particles or a color change are reasons to discard it.

${approved
    ? `For an FDA-approved ${name} medicine, follow its label and your pharmacist's storage instructions instead.`
    : 'For a prescribed medicine, follow its label and your pharmacist’s storage instructions instead.'}

This is general laboratory information. It doesn't make research material suitable for use in people.`
}

/** Answer one of the handling questions our pages suggest, or null. */
export function guideAnswer(question: string): DirectAnswer | null {
  if (COA_RE.test(question)) return { content: COA_ANSWER, sources: COA_SOURCES }

  for (const re of STORAGE_RES) {
    const subject = re.exec(question)?.[1].trim()
    if (!subject) continue
    if (GENERIC_RE.test(subject)) return { content: storageAnswer(), sources: STORAGE_SOURCES }
    const named = subject.toLowerCase()
    const peptide = PEPTIDES.find(p => p.name.toLowerCase() === named)
      ?? PEPTIDES.find(p => p.aliases?.some(alias => alias.toLowerCase() === named))
    if (peptide) {
      return {
        content: storageAnswer(`[${peptide.name}](/catalog/${peptide.slug})`, peptide.fdaApproved, peptide.slug),
        sources: STORAGE_SOURCES,
      }
    }
  }
  return null
}
