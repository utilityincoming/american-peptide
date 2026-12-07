import { DEFAULT_BUFFER_PH } from './blend-screen-core'
import { getPeptideBySlug } from './peptides'
import { blendHref, readBlendStateWith, type BlendState } from './blend-state'

export { blend, OVER_FRACTION_HIGHLIGHT } from './blend'
export * from './blend-state'

/** Parses a shared ?blend= state against the full catalog. */
export function readBlendState(search: string): BlendState | null {
  return readBlendStateWith(search, (slug) => getPeptideBySlug(slug) !== undefined)
}

export function componentBlendHref(slugs: string[]) {
  return blendHref({ water: '', ph: String(DEFAULT_BUFFER_PH), rows: slugs.map(slug =>
    ({ slug, name: getPeptideBySlug(slug)?.name ?? slug, mass: '', dose: '' })) })
}
