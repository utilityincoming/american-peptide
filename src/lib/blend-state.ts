// Shareable blend-calculator state. No catalog import, so the client page can
// use it with the slim catalog its server wrapper passes.

export interface BlendRow { slug: string; name: string; mass: string; dose: string }
export interface BlendState { water: string; ph: string; rows: BlendRow[] }

function validNumber(value: unknown) {
  return typeof value === 'string' && (value === '' || (/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) && value.length <= 32 && Number.isFinite(Number(value))))
}

/** Parses a shared ?blend= state; rows must name a slug isKnownSlug accepts (or none). */
export function readBlendStateWith(search: string, isKnownSlug: (slug: string) => boolean): BlendState | null {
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
          (r.slug && r.slug !== 'insulin' && !isKnownSlug(r.slug))) return null
      rows.push({ slug: r.slug, name: r.name, mass: r.mass, dose: r.dose })
    }
    return { water: data.water, ph: data.ph, rows }
  } catch { return null }
}

export function blendHref(state: BlendState) {
  return '/tools/blend-calculator?' + new URLSearchParams({ blend: JSON.stringify(state) })
}
