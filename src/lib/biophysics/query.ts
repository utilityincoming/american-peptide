import { parseComparisonIds } from '../comparison-ids'

export function analyticalQuery(search: string) {
  const params = new URLSearchParams(search)
  function number(key: string, min: number, max: number, fallback: number) {
    const raw = params.get(key)
    const n = raw && /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN
    return Number.isFinite(n) && n >= min && n <= max ? n : fallback
  }
  const charge = number('z', 1, 5, 1)
  const seq = params.get('seq') ?? ''
  return {
    ids: [
      ...new Set(parseComparisonIds(params.get('ids') ?? '').filter((id) => /^[a-z0-9-]{1,100}$/.test(id))),
    ],
    ph: Math.round(number('ph', 0, 14, 7.4) * 10) / 10,
    peak: number('peak', 0.000001, 1e9, 0),
    z: Number.isInteger(charge) ? charge : 1,
    neutral: params.get('unit') === 'Da',
    seq: /^[ACDEFGHIKLMNPQRSTVWY]{1,512}$/.test(seq) ? seq : '',
  }
}

export function writeQuery(search: string, updates: Record<string, string>) {
  const params = new URLSearchParams(search)
  for (const [key, value] of Object.entries(updates)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  return params.toString()
}
