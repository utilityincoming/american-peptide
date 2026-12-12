export const fields = {
  initial_commitment_usd: 'Initial commitment ($)',
  inventory: 'Inventory share (%)',
  skus: 'Active SKUs',
  cost: 'Landed cost / vial ($)',
  price: 'Wholesale price ($)',
  cold: 'Cold chain ($)',
  desiccant: 'Desiccant ($)',
  packaging: 'Packaging ($)',
  loss: 'Transit loss (%)',
  retest: 'Retest / lot ($)',
  lot: 'Units / lot',
  fee: 'Processing (%)',
  fixed: 'Fixed fee ($)',
  reserve: 'Reserve (%)',
  lag: 'Release lag (days)',
  disputes: 'Disputes (%)',
  lead: 'Lead time (days)',
  buffer: 'Safety stock (days)',
}
export type Key = keyof typeof fields
export type Scenario = Record<Key, number> & { volume: number[] }
export const wholesale: Scenario = {
  initial_commitment_usd: 10000,
  inventory: 100,
  skus: 5,
  cost: 20,
  price: 52,
  cold: 2.5,
  desiccant: 0.25,
  packaging: 1,
  loss: 2,
  retest: 250,
  lot: 100,
  fee: 3.5,
  fixed: 0.3,
  reserve: 10,
  lag: 90,
  disputes: 1,
  lead: 30,
  buffer: 10,
  volume: Array.from({ length: 12 }, (_, i) => 80 + 20 * i),
}
export const turnkey = { ...wholesale, initial_commitment_usd: 25000, inventory: 60 }
export const keys = Object.keys(fields) as Key[]
export function bounds(key: Key | 'volume') {
  const integer = ['skus', 'lot', 'lag', 'lead', 'buffer', 'volume'].includes(key)
  const min = key === 'cost' ? 0.01 : ['lot', 'skus'].includes(key) ? 1 : 0
  const max = ['inventory', 'loss', 'fee', 'reserve', 'disputes'].includes(key)
    ? 100
    : ['lag', 'lead', 'buffer'].includes(key)
      ? 3650
      : 1000000
  return { min, max, step: integer ? 1 : 0.01 }
}
export function normalize(key: Key | 'volume', n: number) {
  const { min, max, step } = bounds(key)
  return Math.min(max, Math.max(min, step === 1 ? Math.round(n) : Math.round(n * 100) / 100))
}
export function readScenario(params: URLSearchParams) {
  const scenario = { ...wholesale }
  for (const key of keys) {
    const value = params.get(key)
    if (value?.trim() && Number.isFinite(Number(value))) scenario[key] = normalize(key, Number(value))
  }
  const ramp = params.get('volume')?.split(',')
  if (ramp?.length === 12 && ramp.every((v) => v.trim() && Number.isFinite(+v)))
    scenario.volume = ramp.map((v) => normalize('volume', +v))
  return scenario
}
export function query(s: Scenario) {
  return new URLSearchParams(Object.entries(s).map(([k, v]) => [k, String(v)])).toString()
}

export function project(s: Scenario) {
  const yieldRate = 1 - s.loss / 100
  const handling = s.cold + s.desiccant + s.packaging
  const landed = yieldRate ? (s.cost + handling + s.retest / s.lot) / yieldRate : null
  const margin = landed === null ? null : s.price * (1 - (s.fee + s.disputes) / 100) - s.fixed - landed
  const marginPercent = margin !== null && s.price ? (100 * margin) / s.price : null
  // Uniform demand per SKU. Order whole lots per SKU, with the opening
  // inventory already paid for and tested in proportion to its size.
  const opening = Math.floor((s.initial_commitment_usd * s.inventory) / 100 / s.cost)
  const batch = s.lot * s.skus
  let hasSales = false
  let stock = opening,
    pending = 0,
    held = 0
  const start = -s.initial_commitment_usd - (opening * s.retest) / s.lot
  let cash = start,
    trough = start,
    breakEven: number | null = null
  const arrivals = new Map<number, number>(),
    releases = new Map<number, number>()
  const demand = Array.from({ length: 360 }, (_, day) => {
    const units = s.volume[Math.floor(day / 30)],
      d = day % 30
    return Math.floor(((d + 1) * units) / 30) - Math.floor((d * units) / 30)
  })
  const cumulative = [0]
  for (const units of demand) cumulative.push(cumulative.at(-1)! + units)
  const forecast = (end: number) =>
    cumulative[Math.min(end, 360)] + Math.ceil((Math.max(0, end - 360) * s.volume[11]) / 30)
  let firstShortage: number | null = null,
    lastShortage: number | null = null
  const schedule = s.volume.map((requested, index) => {
    const month = index + 1
    let shipped = 0,
      revenue = 0,
      expenses = 0,
      deposits = 0,
      reserved = 0,
      released = 0,
      received = 0
    const previous = cash
    for (let day = index * 30; day < month * 30; day++) {
      const delivery = arrivals.get(day) ?? 0
      stock += delivery
      received += delivery
      pending -= delivery
      const due = releases.get(day) ?? 0
      held -= due
      released += due
      cash += due
      const need = forecast(day + s.lead + s.buffer + 1) - cumulative[day] - stock - pending
      if (need > 0) {
        const order = Math.ceil(need / batch) * batch
        const payment = order * (s.cost + s.retest / s.lot)
        deposits += payment
        cash -= payment
        trough = Math.min(trough, cash)
        if (s.lead) {
          arrivals.set(day + s.lead, order)
          pending += order
        } else {
          stock += order
          received += order
        }
      }
      const units = Math.min(stock, demand[day])
      if (units < demand[day]) {
        firstShortage ??= day + 1
        lastShortage = day + 1
      }
      stock -= units
      shipped += units
      const sales = units * yieldRate * s.price
      const fees = units * (handling + yieldRate * s.fixed) + (sales * (s.fee + s.disputes)) / 100
      const hold = s.lag ? (sales * s.reserve) / 100 : 0
      if (hold) releases.set(day + s.lag, hold)
      held += hold
      reserved += hold
      expenses += fees
      revenue += sales
      cash += sales - fees - hold
      trough = Math.min(trough, cash)
    }
    hasSales ||= revenue > 0
    // Match the displayed cent balance when fractional fees leave a rounding residue.
    if (Math.round(cash * 100) >= 0 && hasSales && breakEven === null) breakEven = month
    return {
      month,
      requested,
      shipped,
      missed: requested - shipped,
      received,
      stock,
      pending,
      revenue,
      expenses,
      deposits,
      reserved,
      released,
      held,
      net: cash - previous,
      cash,
      withoutReserve: cash + held,
    }
  })
  return {
    start,
    opening,
    landed,
    margin,
    marginPercent,
    trough,
    breakEven,
    firstShortage,
    lastShortage,
    schedule,
  }
}
export function csv(s: Scenario) {
  const rows = project(s).schedule
  return [
    'input,value',
    ...keys.map((k) => k + ',' + s[k]),
    ...s.volume.map((n, i) => `volume_${i + 1},${n}`),
    '',
    Object.keys(rows[0]).join(','),
    ...rows.map((r) =>
      Object.values(r)
        .map((n) => Number(n.toFixed(2)))
        .join(','),
    ),
  ].join('\r\n')
}
