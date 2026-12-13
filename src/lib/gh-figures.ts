// Only these records have reviewed PubChem connectivity maps and receptor art.
export const ghSlugs = ['ipamorelin', 'cjc-1295-with-dac', 'cjc-1295-no-dac', 'tesamorelin', 'sermorelin'] as const
export type GhSlug = typeof ghSlugs[number]

export function hasGhFigures(slug: string): slug is GhSlug {
  return ghSlugs.some(id => id === slug)
}
