// Reconstitution dilution math — the single source of truth shared by the
// reconstitution calculator and the beta (GLP-1 pen / reverse-solve) calculator.
//
// Pure and unit-agnostic: the caller passes the vial mass and target dose in the
// SAME unit (mcg for mg-vials, or IU for IU-dosed biologics). The function
// derives the concentration, the draw volume, and the U-100 syringe units.
//
// U-100 scale: 100 units = 1 mL, so one unit is 0.01 mL. `concentrationPerTick`
// is the amount per 0.1 mL (ten units), which is the granularity the syringe
// barrel is labeled with.

export interface ReconInput {
  /** Peptide mass in the vial, in the dose unit (mcg or IU). */
  vialAmount: number
  /** Target amount per administration, in the same unit as `vialAmount`. */
  dose: number
  /** Reconstitution (bacteriostatic water) volume, in mL. */
  waterMl: number
}

export interface ReconResult {
  /** Concentration of the reconstituted solution, amount per mL. */
  concentrationPerMl: number
  /** Concentration per 0.1 mL (ten U-100 units) — the barrel's tick scale. */
  concentrationPerTick: number
  /** Volume to draw for one dose, in mL. */
  volumePerInjectionMl: number
  /** Volume to draw expressed as U-100 syringe units (100 units = 1 mL). */
  unitsPerInjection: number
  /** Whole doses obtainable from the vial (rounded down). */
  dosesPerVial: number
}

export const MCG_PER_MG = 1000
export const U100_UNITS_PER_ML = 100

export const mgToMcg = (mg: number) => mg * MCG_PER_MG
export const mlToU100Units = (ml: number) => ml * U100_UNITS_PER_ML
export const u100UnitsToMl = (units: number) => units / U100_UNITS_PER_ML

function positiveFinite(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

export type U100Capacity = 30 | 50 | 100

export function u100Scale(units: number, selectedCapacity?: U100Capacity) {
  const draw = positiveFinite(units)
  const capacity = selectedCapacity ?? (draw <= 30 ? 30 : draw <= 50 ? 50 : 100)
  const warning = draw > capacity ? 'overflow' : draw > 0 && draw < 5 ? 'precision' : null
  return { draw, capacity, fraction: Math.min(1, draw / capacity), warning }
}

export function reconstitute(input: ReconInput): ReconResult {
  const vial = positiveFinite(input.vialAmount)
  const dose = positiveFinite(input.dose)
  const water = positiveFinite(input.waterMl)
  const concentrationPerMl = positiveFinite(vial / water)
  const volumePerInjectionMl = positiveFinite(dose / concentrationPerMl)
  const unitsPerInjection = positiveFinite(mlToU100Units(volumePerInjectionMl))
  return {
    concentrationPerMl,
    concentrationPerTick: concentrationPerMl / 10,
    volumePerInjectionMl: unitsPerInjection ? volumePerInjectionMl : 0,
    unitsPerInjection,
    dosesPerVial: positiveFinite(Math.floor(vial / dose)),
  }
}

/** Solve for the diluent volume that gives the requested U-100 draw. */
export function solveWaterForDraw(vialAmount: number, dose: number, drawUnits: number): number {
  return positiveFinite(
    (positiveFinite(vialAmount) / positiveFinite(dose)) * u100UnitsToMl(positiveFinite(drawUnits)),
  )
}
