import { expect, it } from 'vitest'
import { csv, project, query, readScenario, wholesale, turnkey } from './model'
const base = {
  ...wholesale,
  initial_commitment_usd: 300,
  cost: 10,
  price: 20,
  cold: 0,
  desiccant: 0,
  packaging: 0,
  fee: 0,
  fixed: 0,
  disputes: 0,
  retest: 0,
  loss: 0,
  lead: 0,
  buffer: 0,
  reserve: 0,
  volume: [30, ...Array(11).fill(0)],
}
it('accounts for loss and prorated lot testing', () => {
  const result = project({ ...base, cold: 1, retest: 100, loss: 20 })
  expect(result.landed).toBe(15)
  expect(result.margin).toBe(5)
  expect(result.marginPercent).toBe(25)
  expect(project({ ...base, loss: 100 }).landed).toBeNull()
})
it('releases full holdbacks on the exact day even with no further sales', () => {
  const result = project({ ...base, reserve: 100, lag: 31 })
  expect(result.schedule[0]).toMatchObject({ cash: -300, held: 600, withoutReserve: 300 })
  expect(result.schedule[1]).toMatchObject({ released: 580, held: 20, cash: 280 })
  expect(result.schedule[2].released).toBe(20)
  expect(result.breakEven).toBe(2)
  expect(project({ ...base, reserve: 100, lag: 0 }).breakEven).toBe(1)
  expect(project({ ...base, reserve: 100, lag: 365 }).breakEven).toBeNull()
})
it('avoids reorders and break-even without demand', () => {
  const p = project({ ...base, volume: Array(12).fill(0) })
  expect(p.breakEven).toBeNull()
  expect(p.schedule[11]).toMatchObject({ stock: 30, cash: -300, deposits: 0 })
})
it('prepays before delivery, loses unmet demand and identifies the risk window', () => {
  const p = project({ ...base, inventory: 0, lead: 10, skus: 1, lot: 30 })
  expect(p).toMatchObject({ firstShortage: 1, lastShortage: 10, trough: -600 })
  expect(p.schedule[0]).toMatchObject({ missed: 10, shipped: 20, deposits: 300, stock: 10, cash: -200 })
})
it('round trips inputs and exports twelve months', () => {
  expect(readScenario(new URLSearchParams(query(turnkey)))).toEqual(turnkey)
  expect(csv(base).split('\r\n\r\n')[1].split('\r\n')).toHaveLength(13)
})

it('recognizes cash break-even when fractional payments sum to the opening cost', () => {
  const p = project({ ...base, initial_commitment_usd: 3, cost: 0.1, price: 0.1 })
  expect(p.schedule[0].cash).toBeCloseTo(0)
  expect(p.breakEven).toBe(1)
})
