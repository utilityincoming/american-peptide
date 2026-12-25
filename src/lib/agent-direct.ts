// Deterministic-first answers for questions that need no model call. Keep the
// recognizers deliberately narrow: an ambiguous question falls through to the
// provider ladder instead of receiving a guessed calculator input.
import { matchPeptides } from './agent-context'
import { answerSources } from './agent-answer-sources'
import type { AgentSource } from './agent-source-records'
import { peptideMass, sequenceStats } from './amino-acids'
import { chargeAtPH, isoelectricPoint, parseCatalogChain, sanitizeSequence } from './peptide-properties'
import { CANONICAL_CALC_SCOPE_NOTE, computeCostPerDose, computeReconstitution } from './agent-compute'

export interface DirectAnswer {
  content: string
  sources: AgentSource[]
}

const NUMBER = String.raw`(\d+(?:\.\d+)?)`
const WEIGHT_RE = /\b(?:molecular weight|molar mass|mass in da|weight in da)\b/i
const FORMULA_RE = /\b(?:molecular formula|chemical formula|formula of)\b/i
const PROPERTIES_RE = /\b(?:sequence properties|net charge|isoelectric point|\bpI\b|GRAVY|hydropathy)\b/i
const RECONSTITUTION_RE = /\b(?:reconstitut|bacteriostatic|dilut|syringe|draw)\w*\b/i
const COST_RE = /\b(?:cost per dose|doses per vial|vial cost|costs? per dose)\b/i
const RESEARCH_INTENT_RE =
  /\b(?:mechanism|half[- ]?life|safety|side[- ]effects?|interactions?|benefits?|risks?|storage|stability|solubility|efficacy|evidence|studies|study|trial|effect|works|compare|recommended|best)\w*\b/i

function calculatorSource(title: string, url: string, passage: string): AgentSource[] {
  return [{ title, label: 'American Peptide · Calculator', url, passage: passage.slice(0, 600), models: [] }]
}

function catalogAnswer(question: string, content: string): DirectAnswer {
  return { content, sources: answerSources(content, question, [], true) }
}

function numberMatch(text: string, unit: RegExp): number | null {
  const match = unit.exec(text)
  if (!match) return null
  const value = Number(match[1])
  return Number.isFinite(value) && value > 0 ? value : null
}

function reconstitutionAnswer(question: string): DirectAnswer | null {
  if (!RECONSTITUTION_RE.test(question)) return null
  const vialMg = numberMatch(question, new RegExp(`${NUMBER}\\s*mg\\b`, 'i'))
  const doseMcg = numberMatch(question, new RegExp(`${NUMBER}\\s*(?:mcg|µg|ug)\\b`, 'i'))
  const waterMl = numberMatch(question, new RegExp(`${NUMBER}\\s*(?:ml|mL)\\b`, 'i'))
  if (vialMg === null || doseMcg === null || waterMl === null) return null
  const peptide = matchPeptides(question, 1)[0]
  const raw = computeReconstitution({
    vial_mg: vialMg,
    dose_mcg: doseMcg,
    water_ml: waterMl,
    ...(peptide ? { peptide: peptide.name } : {}),
    ...( /\b(?:molar|µM|uM|umol)\b/i.test(question) ? { require_molar: true } : {}),
  })
  const result = JSON.parse(raw) as Record<string, unknown>
  if (typeof result.error === 'string') return null
  const lines = [
    `Deterministic reconstitution for a ${vialMg} mg vial with ${waterMl} mL water:`,
    `- Concentration: ${result.concentrationMcgPerMl} mcg/mL (${result.concentrationMgPerMl} mg/mL)`,
    `- Draw per ${doseMcg} mcg: ${result.drawMl} mL = ${result.drawUnitsU100} units on a U-100 syringe`,
    `- Whole doses per vial: ${result.wholeDosesPerVial}`,
  ]
  if (result.molarConcentrationUmolPerL !== undefined) lines.push(`- Molar concentration: ${result.molarConcentrationUmolPerL} µM`)
  lines.push('', CANONICAL_CALC_SCOPE_NOTE, '[Open the reconstitution calculator](/tools/reconstitution-calculator).')
  const content = lines.join('\n')
  return { content, sources: calculatorSource('Reconstitution calculator', '/tools/reconstitution-calculator', raw) }
}

function costAnswer(question: string): DirectAnswer | null {
  if (!COST_RE.test(question)) return null
  const vialMg = numberMatch(question, new RegExp(`${NUMBER}\\s*mg\\b`, 'i'))
  const doseMcg = numberMatch(question, new RegExp(`${NUMBER}\\s*(?:mcg|µg|ug)\\b`, 'i'))
  if (vialMg === null || doseMcg === null) return null
  const cost = numberMatch(question, /\$(\d+(?:\.\d+)?)/)
  const raw = computeCostPerDose({ vial_mg: vialMg, dose_mcg: doseMcg, ...(cost !== null ? { vial_cost: cost } : {}) })
  const result = JSON.parse(raw) as Record<string, unknown>
  if (typeof result.error === 'string') return null
  const lines = [
    `A ${vialMg} mg vial yields ${result.dosesPerVial} doses at ${doseMcg} mcg each (${result.wholeDosesPerVial} whole doses).`,
  ]
  if (result.costPerDose !== null) lines.push(`At $${cost}, the cost is $${result.costPerDose} per dose.`)
  lines.push('', CANONICAL_CALC_SCOPE_NOTE)
  const content = lines.join('\n')
  return { content, sources: calculatorSource('Cost-per-dose calculator', '/tools/tracker', raw) }
}

/** Resolve a narrow deterministic question, or null to use the model ladder. */
export function directCalculatorAnswer(question: string): DirectAnswer | null {
  const named = matchPeptides(question, 3)
  // Never answer only part of a multi-compound or multi-intent question.
  if (named.length > 1) return null
  if (RESEARCH_INTENT_RE.test(question)) return null
  const calculatorIntents = [WEIGHT_RE, FORMULA_RE, PROPERTIES_RE, RECONSTITUTION_RE, COST_RE]
    .filter((pattern) => pattern.test(question)).length
  if (calculatorIntents !== 1) return null
  if (WEIGHT_RE.test(question) && FORMULA_RE.test(question)) return null
  if ((WEIGHT_RE.test(question) || FORMULA_RE.test(question) || PROPERTIES_RE.test(question)) &&
      /\b(?:dose|protocol|cost|reconstitut|administer|inject|use|using|dosage)\w*\b/i.test(question)) {
    return null
  }
  const peptide = named[0]

  if (peptide && WEIGHT_RE.test(question) && peptide.molecularWeight) {
    return catalogAnswer(
      question,
      `[${peptide.name}](/catalog/${peptide.slug}) has a molecular weight of **${peptide.molecularWeight} Da** (g/mol), from the verified catalog record.`,
    )
  }

  if (peptide && FORMULA_RE.test(question) && peptide.molecularFormula) {
    return catalogAnswer(
      question,
      `The molecular formula of [${peptide.name}](/catalog/${peptide.slug}) is **${peptide.molecularFormula}**, from the verified catalog record.`,
    )
  }

  if (peptide?.sequence && PROPERTIES_RE.test(question)) {
    const chain = parseCatalogChain(peptide.sequence)
    if (chain.codes.length) {
      const stats = sequenceStats(chain.codes)
      const content = [
        `Sequence properties for [${peptide.name}](/catalog/${peptide.slug}) (${chain.codes.length} residues):`,
        `- Average mass: ${stats.mass.toFixed(2)} Da`,
        `- Net charge at pH 7.4: ${chargeAtPH(chain.codes, 7.4, chain).toFixed(2)}`,
        `- Isoelectric point (estimated): ${isoelectricPoint(chain.codes, chain).toFixed(2)}`,
        `- GRAVY: ${stats.gravy.toFixed(2)}`,
        '',
        CANONICAL_CALC_SCOPE_NOTE,
      ].join('\n')
      return catalogAnswer(question, content)
    }
  }

  // A raw single-letter sequence can be answered without a catalog match.
  if (/\b(?:sequence|peptide)\b/i.test(question) && /\b(?:properties|mass|charge|GRAVY|hydropathy)\b/i.test(question)) {
    const candidates = question.match(/\b[ACDEFGHIKLMNPQRSTVWY]{3,}\b/g) ?? []
    if (candidates.length === 1) {
      const candidate = candidates[0]
      const codes = sanitizeSequence(candidate).split('')
      const stats = sequenceStats(codes)
      const content = [
        `Properties for sequence ${codes.join('')} (${codes.length} residues):`,
        `- Average mass: ${peptideMass(codes).toFixed(2)} Da`,
        `- Net charge at pH 7.4: ${chargeAtPH(codes, 7.4).toFixed(2)}`,
        `- Isoelectric point (estimated): ${isoelectricPoint(codes).toFixed(2)}`,
        `- GRAVY: ${stats.gravy.toFixed(2)}`,
        '',
        CANONICAL_CALC_SCOPE_NOTE,
      ].join('\n')
      return { content, sources: calculatorSource('Design Lab', '/tools/design-lab', content) }
    }
  }

  return reconstitutionAnswer(question) ?? costAnswer(question)
}
