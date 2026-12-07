import { describe, it, expect } from 'vitest'
import vectors from './__vectors__/calculator-vectors.json'
import { reconstitute, solveWaterForDraw, u100Scale, type U100Capacity } from './reconstitution'
import { blend } from './blend'
import { matchObservedMass, type MsMatchKind } from './coa-core'

// Checked-in reference vectors (src/lib/__vectors__/calculator-vectors.json,
// computed by hand from the published formulas) plus property tests over
// seeded random inputs: divide-by-zero, negative and non-finite mass and
// volume, and mg/mcg unit consistency between the reconstitution and blend
// calculators. No property-testing dependency: a seeded PRNG keeps every run
// reproducible, and a failure prints its seed and inputs.

const close = (actual: number, expected: number) =>
  expect(actual).toBeCloseTo(expected, 6)

describe('reference vectors', () => {
  it.each(vectors.reconstitute.map((v) => [v.note ?? JSON.stringify(v.in), v] as const))(
    'reconstitute %s',
    (_, v) => {
      const r = reconstitute(v.in)
      for (const [k, want] of Object.entries(v.out)) close(r[k as keyof typeof r], want)
    },
  )

  it.each(vectors.solveWaterForDraw.map((v) => [JSON.stringify(v.in), v] as const))(
    'solveWaterForDraw %s',
    (_, v) => close(solveWaterForDraw(v.in[0], v.in[1], v.in[2]), v.out),
  )

  it.each(vectors.u100Scale.map((v) => [JSON.stringify(v.in), v] as const))('u100Scale %s', (_, v) => {
    const r = u100Scale(v.in[0], v.in[1] as U100Capacity | undefined)
    close(r.draw, v.out.draw)
    expect(r.capacity).toBe(v.out.capacity)
    close(r.fraction, v.out.fraction)
    expect(r.warning).toBe(v.out.warning)
  })

  it.each(vectors.blend.map((v) => [v.note ?? JSON.stringify(v.in), v] as const))('blend %s', (_, v) => {
    const r = blend(v.in.waterMl, v.in.rows)
    expect(r.doses).toBe(v.out.doses)
    close(r.drawMl, v.out.drawMl)
    close(r.units, v.out.units)
    r.components.forEach((c, i) => {
      close(c.deliveredMcg, v.out.delivered[i])
      close(c.overFraction, v.out.over[i])
      expect(c.valid).toBe(v.out.valid[i])
    })
  })

  it.each(vectors.matchObservedMass.map((v) => [v.note, v] as const))('matchObservedMass %s', (_, v) => {
    const r = matchObservedMass(v.in[0] ?? Number.NaN, v.in[1] as number)
    expect({ matched: r.matched, kind: r.kind }).toEqual(v.out)
  })
})

// mulberry32: small, fast, seedable.
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const EDGES = [0, -0, -1, -1e-9, 1e-12, 1e12, Number.NaN, Infinity, -Infinity]
const RUNS = 3000
const SEED = 0x5eed

/** A value from the edge pool one time in four, else a positive value over many magnitudes. */
function anyNumber(r: () => number): number {
  if (r() < 0.25) return EDGES[Math.floor(r() * EDGES.length)]
  return 10 ** (r() * 8 - 3) * (r() < 0.1 ? -1 : 1)
}
const positive = (r: () => number, lo: number, hi: number) => lo + r() * (hi - lo)

function forAll<T>(gen: (r: () => number) => T, check: (x: T) => void) {
  const r = rng(SEED)
  for (let i = 0; i < RUNS; i++) {
    const x = gen(r)
    try {
      check(x)
    } catch (e) {
      throw new Error(`seed ${SEED}, run ${i}, input ${JSON.stringify(x)}: ${(e as Error).message}`)
    }
  }
}

const finiteNonNegative = (n: number) => Number.isFinite(n) && n >= 0

describe('property: reconstitution', () => {
  it('never returns NaN, Infinity or a negative value, whatever the input', () => {
    forAll(
      (r) => ({ vialAmount: anyNumber(r), dose: anyNumber(r), waterMl: anyNumber(r) }),
      (input) => {
        for (const v of Object.values(reconstitute(input))) expect(finiteNonNegative(v)).toBe(true)
      },
    )
  })

  it('draws nothing when vial, dose or water is zero, negative or non-finite', () => {
    forAll(
      (r) => {
        const input = { vialAmount: anyNumber(r), dose: anyNumber(r), waterMl: anyNumber(r) }
        const bad = (['vialAmount', 'dose', 'waterMl'] as const)[Math.floor(r() * 3)]
        input[bad] = EDGES.filter((e) => !(e > 0) || !Number.isFinite(e))[Math.floor(r() * 6)]
        return input
      },
      (input) => {
        const out = reconstitute(input)
        expect(out.volumePerInjectionMl).toBe(0)
        expect(out.unitsPerInjection).toBe(0)
      },
    )
  })

  it('is unit-agnostic: the same mass and dose in mg or mcg draw the same volume', () => {
    forAll(
      (r) => ({ mg: positive(r, 0.5, 60), doseMg: positive(r, 0.05, 5), water: positive(r, 0.5, 5) }),
      ({ mg, doseMg, water }) => {
        const inMg = reconstitute({ vialAmount: mg, dose: doseMg, waterMl: water })
        const inMcg = reconstitute({ vialAmount: mg * 1000, dose: doseMg * 1000, waterMl: water })
        close(inMcg.volumePerInjectionMl, inMg.volumePerInjectionMl)
        expect(inMcg.dosesPerVial).toBe(inMg.dosesPerVial)
      },
    )
  })

  it('solveWaterForDraw round-trips through reconstitute', () => {
    forAll(
      (r) => ({ vial: positive(r, 500, 50000), dose: positive(r, 50, 5000), units: positive(r, 2, 100) }),
      ({ vial, dose, units }) => {
        const water = solveWaterForDraw(vial, dose, units)
        close(reconstitute({ vialAmount: vial, dose, waterMl: water }).unitsPerInjection, units)
      },
    )
  })
})

describe('property: blend', () => {
  const rows = (r: () => number) =>
    Array.from({ length: 1 + Math.floor(r() * 4) }, () => ({ massMg: anyNumber(r), doseMcg: anyNumber(r) }))

  it('never returns NaN or Infinity; doses are whole; invalid rows deliver nothing', () => {
    forAll(
      (r) => ({ water: anyNumber(r), rows: rows(r) }),
      ({ water, rows }) => {
        const out = blend(water, rows)
        for (const v of [out.waterMl, out.doses, out.drawMl, out.units]) expect(finiteNonNegative(v)).toBe(true)
        expect(Number.isInteger(out.doses)).toBe(true)
        for (const c of out.components) {
          expect(Number.isFinite(c.deliveredMcg) && Number.isFinite(c.overFraction)).toBe(true)
          if (!(c.massMg > 0 && c.doseMcg > 0)) {
            expect(c.valid).toBe(false)
            expect(c.deliveredMcg).toBe(0)
          }
        }
      },
    )
  })

  it('splits all the water across the draws, and never under-delivers a valid row', () => {
    forAll(
      (r) => ({
        water: positive(r, 0.5, 5),
        rows: Array.from({ length: 1 + Math.floor(r() * 4) }, () => ({
          massMg: positive(r, 1, 60),
          doseMcg: positive(r, 50, 2000),
        })),
      }),
      ({ water, rows }) => {
        const out = blend(water, rows)
        if (out.doses === 0) return
        close(out.drawMl * out.doses, water)
        for (const c of out.components) expect(c.overFraction).toBeGreaterThanOrEqual(-1e-9)
      },
    )
  })

  it('converts mg to mcg the same way as the reconstitution calculator', () => {
    forAll(
      (r) => ({ massMg: positive(r, 1, 60), doseMcg: positive(r, 50, 5000), water: positive(r, 0.5, 5) }),
      ({ massMg, doseMcg, water }) => {
        const b = blend(water, [{ massMg, doseMcg }])
        const rc = reconstitute({ vialAmount: massMg * 1000, dose: doseMcg, waterMl: water })
        expect(b.doses).toBe(rc.dosesPerVial)
      },
    )
  })
})

describe('property: COA mass match', () => {
  const KINDS: MsMatchKind[] = ['free_base', 'm_plus_h', 'm_plus_2h', 'acetate_salt', 'tfa_salt', 'cu_complex', 'cu_apo_ligand', 'mismatch']

  it('never throws, returns a known kind with finite numbers, and matches only positive finite masses', () => {
    forAll(
      (r) => ({ obs: anyNumber(r), ref: anyNumber(r) }),
      ({ obs, ref }) => {
        const out = matchObservedMass(obs, ref)
        expect(KINDS).toContain(out.kind)
        expect(Number.isFinite(out.deltaDa) && Number.isFinite(out.expectedMass)).toBe(true)
        if (!(obs > 0 && ref > 0 && Number.isFinite(obs) && Number.isFinite(ref))) expect(out.matched).toBe(false)
      },
    )
  })

  it('matches every peptide mass against its own [M+H]+ peak', () => {
    forAll(
      (r) => positive(r, 300, 6000),
      (ref) => {
        const out = matchObservedMass(ref + 1.0078, ref)
        expect(out.matched).toBe(true)
        expect(['m_plus_h', 'free_base']).toContain(out.kind)
      },
    )
  })
})
