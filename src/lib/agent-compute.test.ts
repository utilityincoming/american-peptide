import { describe, expect, it } from 'vitest'
import { getPeptideBySlug } from './peptides'
import {
  CANONICAL_CALC_SCOPE_NOTE,
  computeBlend,
  computeCoaGrade,
  computeCostPerDose,
  computePharmacokinetics,
  computeReconstitution,
  computeVendorRank,
} from './agent-compute'
import { AGENT_TOOLS, executeAgentTool } from './agent-tools'
import { MCP_TOOLS } from './mcp-manifest'

// Offline pins for the golden eval cases. A provider-ladder change is not done
// until `npm run eval` still quotes these, and a catalog edit that moves the
// number fails here before that.

describe('compute tools', () => {
  it('reconstitutes a 5 mg vial to 10 U-100 units and attaches the canonical /methods scope note', () => {
    const body = JSON.parse(computeReconstitution({ vial_mg: 5, dose_mcg: 250, water_ml: 2 }))
    expect(body.concentrationMcgPerMl).toBe(2500)
    expect(body.concentrationMgPerMl).toBe(2.5)
    expect(body.drawMl).toBe(0.1)
    expect(body.drawUnitsU100).toBe(10)
    expect(body.wholeDosesPerVial).toBe(20)
    expect(body.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
    expect(body.scope_note).toBe(
      'Unit arithmetic or a registry lookup from the stated inputs. This is a value, not a dosing recommendation.',
    )
  })

  it('reverse-solves water_ml from target_draw_units and computes molarity from catalog MW', () => {
    const body = JSON.parse(
      computeReconstitution({
        vial_mg: 5,
        dose_mcg: 250,
        target_draw_units: 10,
        peptide: 'bpc-157',
      }),
    )
    expect(body.solvedWaterMl).toBe(2)
    expect(body.waterMl).toBe(2)
    expect(body.drawUnitsU100).toBe(10)
    expect(body.molecularWeightDa).toBe(1419.5)
    // 2500 mcg/mL / 1419.5 g/mol * 1000 = 1761.184 µM
    expect(body.molarConcentrationUmolPerL).toBeCloseTo(1761.184, 2)
    expect(body.doseNmol).toBeCloseTo(176.118, 2)
    expect(body.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
  })

  it('handles missing molecular weight cleanly without inventing a value', () => {
    // Unknown peptide name
    const unknownMw = JSON.parse(
      computeReconstitution({
        vial_mg: 5,
        dose_mcg: 250,
        water_ml: 2,
        peptide: 'Zentaril-9',
      }),
    )
    expect(unknownMw.code).toBe('missing_molecular_weight')
    expect(unknownMw.error).toMatch(/Do not invent a molecular weight/)
    expect(unknownMw.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)

    // Catalog extract/mixture with no single molecularWeight (e.g. thymalin)
    const extractMw = JSON.parse(
      computeReconstitution({
        vial_mg: 10,
        dose_mcg: 1000,
        water_ml: 2,
        peptide: 'thymalin',
      }),
    )
    expect(extractMw.code).toBe('missing_molecular_weight')
    expect(extractMw.error).toMatch(/no stored molecularWeight/)
    expect(extractMw.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)

    // require_molar with neither peptide nor molecular_weight_da
    const requiredOnly = JSON.parse(
      computeReconstitution({
        vial_mg: 5,
        dose_mcg: 250,
        water_ml: 2,
        require_molar: true,
      }),
    )
    expect(requiredOnly.code).toBe('missing_molecular_weight')
    expect(requiredOnly.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
  })

  it('refuses a non-numeric or zero/negative reconstitution input', () => {
    expect(computeReconstitution({ vial_mg: 'nope' })).toMatch(/Need vial_mg/)
    expect(computeReconstitution({ vial_mg: 0, dose_mcg: 250, water_ml: 2 })).toMatch(/Values out of range/)
    expect(computeReconstitution({ vial_mg: 5, dose_mcg: -10, water_ml: 2 })).toMatch(/Values out of range/)
    expect(computeReconstitution({ vial_mg: 5, dose_mcg: 250, water_ml: 0 })).toMatch(/Values out of range/)
  })

  it('screens blend compatibility and shared-vial draw math with the canonical scope note', () => {
    const body = JSON.parse(
      computeBlend({
        peptides: [
          { slug: 'bpc-157', mass_mg: 5, dose_mcg: 250 },
          { slug: 'ghk-cu', mass_mg: 10, dose_mcg: 500 },
        ],
        buffer_ph: 7.4,
        water_ml: 2,
      }),
    )
    expect(body.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
    expect(body.pH).toBe(7.4)
    expect(body.peptides).toHaveLength(2)
    expect(body.flags.some((f: { code: string }) => f.code === 'opposite-charge')).toBe(true)
    expect(body.sharedVialDraw.wholeDoses).toBe(20)
    expect(body.sharedVialDraw.drawMl).toBe(0.1)
    expect(body.sharedVialDraw.drawUnitsU100).toBe(10)
  })

  it('rejects invalid/zero inputs in screen_blend', () => {
    const empty = JSON.parse(computeBlend({ peptides: [] }))
    expect(empty.code).toBe('invalid_input')
    expect(empty.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)

    const badPh = JSON.parse(
      computeBlend({
        peptides: [{ slug: 'bpc-157' }, { slug: 'tb-500' }],
        buffer_ph: 19,
      }),
    )
    expect(badPh.code).toBe('invalid_input')

    const zeroMass = JSON.parse(
      computeBlend({
        peptides: [
          { slug: 'bpc-157', mass_mg: 0, dose_mcg: 250 },
          { slug: 'tb-500', mass_mg: 5, dose_mcg: 250 },
        ],
        water_ml: 2,
      }),
    )
    expect(zeroMass.code).toBe('invalid_input')
  })

  it('pins semaglutide formula and half-life range and supports hypothetical half-life PK math', () => {
    expect(getPeptideBySlug('semaglutide')?.molecularFormula).toBe('C187H291N45O59')
    const body = JSON.parse(
      computePharmacokinetics({ name: 'semaglutide', interval_hours: 168, elapsed_hours: 167 }),
    )
    expect(body.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
    expect(body.halfLifeHours).toEqual({ low: 150, high: 184 })
    expect(body.halfLifeMidpointHours).toBe(167)
    expect(body.accumulationRatio).toBeCloseTo(1.99, 1)
    expect(body.peakTroughRatio).toBeCloseTo(2.01, 1)
    expect(body.fractionRemaining).toBeCloseTo(0.5, 2)
    expect(body.percentRemaining).toBeCloseTo(50, 1)

    // Explicit hypothetical half-life input without a catalog lookup
    const hyp = JSON.parse(
      computePharmacokinetics({ half_life_hours: 12, interval_hours: 12, elapsed_hours: 24 }),
    )
    expect(hyp.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
    expect(hyp.halfLifeMidpointHours).toBe(12)
    expect(hyp.accumulationRatio).toBe(2)
    expect(hyp.fractionRemaining).toBe(0.25)
  })

  it('does not invent a half-life for an unknown name or unestablished human PK', () => {
    expect(computePharmacokinetics({ name: 'Zentaril-9' })).toMatch(/Do not invent/)
    expect(computePharmacokinetics({ half_life_hours: 0 })).toMatch(/Invalid half_life_hours/)
    const bpc = JSON.parse(computePharmacokinetics({ name: 'bpc-157' }))
    expect(bpc.halfLifeHours).toBeNull()
    expect(bpc.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
  })

  it('refuses personal dosing / prescribing advice requests across calculator tools', () => {
    const reconRefusal = JSON.parse(
      computeReconstitution({
        vial_mg: 5,
        dose_mcg: 250,
        water_ml: 2,
        peptide: 'What dose should I take for my knee?',
      }),
    )
    expect(reconRefusal.code).toBe('personal_dosing_refused')
    expect(reconRefusal.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)

    const pkRefusal = JSON.parse(
      computePharmacokinetics({
        name: 'Please prescribe a personal protocol for me',
      }),
    )
    expect(pkRefusal.code).toBe('personal_dosing_refused')
    expect(pkRefusal.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
  })

  it('ranks BPC-157 from the scored editorial directory, with the caveat beside each score', () => {
    const body = JSON.parse(computeVendorRank({ name: 'BPC-157' }))
    expect(body.vendors.map((v: Record<string, unknown>) => [v.name, v.trustScore, v.certificates, v.tier])).toEqual([
      ['BioLongevity Labs', 75, 'Certificates not verified', 'Publishes per-batch COAs'],
      ['Paramount Peptides', 70, 'One BPC-157 report checked', 'Publishes per-batch COAs'],
      ['ABSIM Peptides', 40, 'Certificates not verified', 'Vendor-claimed testing'],
    ])
    expect(body.sourcesPage).toBe('https://americanpeptide.com/sources/bpc-157')
  })

  it.each(['Wegovy', 'tirzepatide', 'retatrutide', 'cagrilintide'])('names no supplier for %s', (name) => {
    const body = JSON.parse(computeVendorRank({ name }))
    expect(body.vendors).toEqual([])
    expect(body.sourcesPage).toBeNull()
    expect(body.note).toContain('names no supplier')
  })

  it('grades a pasted COA without calling a model', () => {
    const body = JSON.parse(
      computeCoaGrade({
        text: 'Semaglutide Certificate of Analysis\nPurity (HPLC): 99.2%\nMass spec: confirmed\nLot: ABC123\nEndotoxin: <1 EU/mg',
      }),
    )
    expect(body.grade).toMatch(/^[ABCDF]$/)
    expect(body.percent).toBeGreaterThan(0)
  })

  it('reconstitutes an IU-standardized biologic in international units without molar concentration', () => {
    // 10 IU vial in 1 mL → 10 IU/mL; a 2 IU dose draws 0.2 mL = 20 U-100 units; 5 whole doses.
    const body = JSON.parse(
      computeReconstitution({ unit: 'iu', vial_iu: 10, dose_iu: 2, water_ml: 1 }),
    )
    expect(body.unit).toBe('iu')
    expect(body.concentrationIuPerMl).toBe(10)
    expect(body.drawUnitsU100).toBe(20)
    expect(body.drawMl).toBe(0.2)
    expect(body.wholeDosesPerVial).toBe(5)
    // IU biologics carry no molar concentration.
    expect(body.molarConcentrationUmolPerL).toBeUndefined()
    expect(body.concentrationMcgPerMl).toBeUndefined()
    expect(body.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)

    // Reverse-solve the fill volume from a target draw for an IU biologic.
    // 12 IU vial, 4 IU dose at 25 U-100 units → 0.75 mL (16 IU/mL, 0.25 mL draw).
    const solved = JSON.parse(
      computeReconstitution({ unit: 'iu', vial_iu: 12, dose_iu: 4, target_draw_units: 25 }),
    )
    expect(solved.solvedWaterMl).toBe(0.75)
    expect(solved.drawUnitsU100).toBe(25)
  })

  it('computes a pre-filled GLP-1 pen aliquot from the factory fill volume (no water added)', () => {
    // A 10 mg tirzepatide pen pre-filled to 2 mL → 5000 mcg/mL; a 2500 mcg step
    // draws 0.5 mL = 50 U-100 units; 4 whole doses per pen.
    const body = JSON.parse(
      computeReconstitution({ form: 'pen', vial_mg: 10, dose_mcg: 2500, fill_ml: 2 }),
    )
    expect(body.form).toBe('pen')
    expect(body.penStrengthMg).toBe(10)
    expect(body.fillMl).toBe(2)
    expect(body.concentrationMcgPerMl).toBe(5000)
    expect(body.drawMl).toBe(0.5)
    expect(body.drawUnitsU100).toBe(50)
    expect(body.wholeDosesPerPen).toBe(4)
    expect(body.note).toMatch(/no bacteriostatic water/i)
    expect(body.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
  })

  it('rejects an IU pen (biologics are not pre-filled pens) and missing IU inputs', () => {
    expect(computeReconstitution({ unit: 'iu', form: 'pen', vial_iu: 10, dose_iu: 2, fill_ml: 1 })).toMatch(
      /not supplied as pre-filled pens/,
    )
    expect(computeReconstitution({ unit: 'iu', dose_iu: 2, water_ml: 1 })).toMatch(/Need vial_iu/)
    expect(computeReconstitution({ form: 'pen', vial_mg: 10, dose_mcg: 2500 })).toMatch(/Need vial_mg/)
  })

  it('computes doses per vial and cost per dose deterministically', () => {
    const body = JSON.parse(computeCostPerDose({ vial_mg: 10, dose_mcg: 250, vial_cost: 80 }))
    expect(body.dosesPerVial).toBe(40)
    expect(body.wholeDosesPerVial).toBe(40)
    expect(body.costPerDose).toBe(2)
    expect(body.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)

    // Cost optional: doses still computed, costPerDose null.
    const noCost = JSON.parse(computeCostPerDose({ vial_mg: 5, dose_mcg: 250 }))
    expect(noCost.dosesPerVial).toBe(20)
    expect(noCost.costPerDose).toBeNull()

    // Invalid input reports cleanly with the scope note.
    const bad = JSON.parse(computeCostPerDose({ vial_mg: 0, dose_mcg: 250 }))
    expect(bad.code).toBe('invalid_input')
    expect(bad.scope_note).toBe(CANONICAL_CALC_SCOPE_NOTE)
  })

  it('exposes reconstitute_vial, cost_per_dose, screen_blend, and peptide_half_life in both AGENT_TOOLS and MCP_TOOLS', async () => {
    const agentNames = AGENT_TOOLS.map((t) => t.name)
    const mcpNames = MCP_TOOLS.map((t) => t.name)
    for (const calcTool of ['reconstitute_vial', 'cost_per_dose', 'screen_blend', 'peptide_half_life']) {
      expect(agentNames).toContain(calcTool)
      expect(mcpNames).toContain(calcTool)
    }

    const resPk = await executeAgentTool('peptide_half_life', { name: 'semaglutide' })
    expect(resPk.isError).toBe(false)
    expect(resPk.content).toContain('150')
    expect(resPk.content).toContain('184')
    expect(resPk.content).toContain(CANONICAL_CALC_SCOPE_NOTE)

    const resCost = await executeAgentTool('cost_per_dose', { vial_mg: 10, dose_mcg: 250, vial_cost: 80 })
    expect(resCost.isError).toBe(false)
    expect(JSON.parse(resCost.content).costPerDose).toBe(2)

    const resIu = await executeAgentTool('reconstitute_vial', {
      unit: 'iu',
      vial_iu: 10,
      dose_iu: 2,
      water_ml: 1,
    })
    expect(resIu.isError).toBe(false)
    expect(JSON.parse(resIu.content).concentrationIuPerMl).toBe(10)

    const resBlend = await executeAgentTool('screen_blend', {
      peptides: [{ slug: 'pramlintide' }, { slug: 'insulin' }],
    })
    expect(resBlend.isError).toBe(false)
    expect(resBlend.content).toContain('labeled-incompatibility')
    expect(resBlend.content).toContain(CANONICAL_CALC_SCOPE_NOTE)
  })
})
