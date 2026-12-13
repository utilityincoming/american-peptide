const ghSlugs = ['ipamorelin', 'cjc-1295-with-dac', 'cjc-1295-no-dac', 'tesamorelin', 'sermorelin'] as const
export const atlasSlugs = [...ghSlugs, 'bpc-157', 'tb-500', 'ghk-cu', 'mots-c', 'epitalon', 'semax', 'selank', 'dsip', 'pt-141', 'kpv'] as const
export type AtlasSlug = typeof atlasSlugs[number]

export function hasAtlasFigures(slug: string): slug is AtlasSlug {
  return atlasSlugs.some(id => id === slug)
}

export function atlasPath(slug: AtlasSlug) {
  return ghSlugs.some(id => id === slug) ? '/graphics/gh' : '/graphics/atlas'
}
