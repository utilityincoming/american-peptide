export function parseBenchNumber(value: string): number {
  if (value.length > 32 || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) return 0
  const number = Number(value)
  return number >= 1e-9 && number <= 1e9 ? number : 0
}

const fields = ['vial', 'dose', 'water'] as const
type BenchInputs = Record<(typeof fields)[number], string>
type BenchState = Partial<BenchInputs> & { compound?: string; mw?: number }

export function parseBenchQuery(search: string): BenchState {
  const params = new URLSearchParams(search)
  const state: BenchState = {}
  for (const field of fields) {
    const raw = params.get(field)
    if (raw !== null) state[field] = parseBenchNumber(raw) ? raw : ''
  }
  const compound = params.get('compound') ?? params.get('pep')
  if (compound && /^[a-z0-9][a-z0-9-]{0,99}$/i.test(compound)) {
    state.compound = compound
    const mw = parseBenchNumber(params.get('mw') ?? '')
    if (mw) state.mw = mw
  }
  return state
}

export function serializeBenchQuery(state: BenchInputs & Pick<BenchState, 'compound' | 'mw'>): string {
  const params = new URLSearchParams()
  if (state.compound) {
    params.set('compound', state.compound)
    if (state.mw) params.set('mw', String(state.mw))
  }
  for (const field of fields) {
    const raw = state[field]
    params.set(field, parseBenchNumber(raw) ? raw : '')
  }
  return params.toString()
}

/** Only transfer supplied, valid values so the receiving preset can fill omitted fields. */
export function calculatorHref(state: BenchState, route = '/tools/reconstitution-calculator'): string {
  const params = new URLSearchParams()
  if (state.compound && /^[a-z0-9][a-z0-9-]{0,99}$/i.test(state.compound)) {
    params.set('compound', state.compound)
    if (parseBenchNumber(String(state.mw))) params.set('mw', String(state.mw))
  }
  for (const field of fields) {
    const value = state[field]
    if (value && parseBenchNumber(value)) params.set(field, value)
  }
  return params.size ? route + '?' + params.toString() : route
}

export function formatBenchValue(value: number, digits = 4, minimum = 0): string {
  if (!Number.isFinite(value) || value < 0) return '—'
  if (value !== 0 && (value < 10 ** -digits || value >= 1e7)) return value.toExponential(3)
  return value.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: minimum })
}
