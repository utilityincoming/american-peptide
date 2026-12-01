import { DEFAULT_BUFFER_PH } from './blend-screen'
import { getPeptideBySlug } from './peptides'

export { blend, OVER_FRACTION_HIGHLIGHT } from './blend'

export interface BlendRow { slug: string; name: string; mass: string; dose: string }
export interface BlendState { water: string; ph: string; rows: BlendRow[] }

function validNumber(value: unknown) {
  return typeof value === 'string' && (value === '' || (/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) && value.length <= 32 && Number.isFinite(Number(value))))
}

export function readBlendState(search: string): BlendState | null {
  const p = new URLSearchParams(search)
  const encoded = p.get('blend')
  if (!encoded || encoded.length > 8000) return null
  try {
    const data = JSON.parse(encoded)
    if (!validNumber(data.water) || !validNumber(data.ph) || Number(data.ph) > 14 ||
        !Array.isArray(data.rows) || data.rows.length < 2 || data.rows.length > 10) return null
    const rows: BlendRow[] = []
    for (const r of data.rows) {
      if (!r || typeof r.slug !== 'string' || typeof r.name !== 'string' || r.name.length > 160 ||
          !validNumber(r.mass) || !validNumber(r.dose) ||
          (r.slug && r.slug !== 'insulin' && !getPeptideBySlug(r.slug))) return null
      rows.push({ slug: r.slug, name: r.name, mass: r.mass, dose: r.dose })
    }
    return { water: data.water, ph: data.ph, rows }
  } catch { return null }
}

export function blendHref(state: BlendState) {
  return '/tools/blend-calculator?' + new URLSearchParams({ blend: JSON.stringify(state) })
}

export function componentBlendHref(slugs: string[]) {
  return blendHref({ water: '', ph: String(DEFAULT_BUFFER_PH), rows: slugs.map(slug =>
    ({ slug, name: getPeptideBySlug(slug)?.name ?? slug, mass: '', dose: '' })) })
}
