const ghSlugs = ['ipamorelin', 'cjc-1295-with-dac', 'cjc-1295-no-dac', 'tesamorelin', 'sermorelin'] as const
export const atlasSlugs = [...ghSlugs, 'bpc-157', 'tb-500', 'ghk-cu', 'mots-c', 'epitalon', 'semax', 'selank', 'dsip', 'pt-141', 'kpv', 'semaglutide', 'tirzepatide', 'retatrutide', 'cagrilintide', 'aod-9604'] as const
export type AtlasSlug = typeof atlasSlugs[number]

export function hasAtlasFigures(slug: string): slug is AtlasSlug {
  return atlasSlugs.some(id => id === slug)
}

export function atlasPath(slug: AtlasSlug) {
  return ghSlugs.some(id => id === slug) ? '/graphics/gh' : '/graphics/atlas'
}

// Diagram sources can differ from the study selected for the homepage.
const vyleesiLabel = 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/210557s000lbl.pdf'
const sources: Record<AtlasSlug, string[]> = {
  'ghk-cu': ['42797253'],
  ipamorelin: ['9849822', '32801950'],
  sermorelin: ['34665524', '39934495'],
  tesamorelin: ['31644039', '39934495'],
  'cjc-1295-with-dac': ['15817669'],
  'cjc-1295-no-dac': ['34665524'],
  'bpc-157': ['27847966', '21030672'],
  'mots-c': ['25738459'],
  epitalon: ['40908429'],
  'tb-500': ['38382158'],
  semax: ['16996037'],
  selank: ['28293190'],
  kpv: ['18061177'],
  semaglutide: ['26308095'],
  tirzepatide: ['30473097'],
  retatrutide: ['35985340'],
  cagrilintide: ['40204768'],
  'aod-9604': ['11713213'],
  dsip: ['16539679'],
  'pt-141': [vyleesiLabel],
}

export function diagramSources(slug: AtlasSlug) {
  return sources[slug].map(id => id === vyleesiLabel
    ? { label: 'FDA label §12.1', href: id }
    : { label: `PMID ${id}`, href: `https://pubmed.ncbi.nlm.nih.gov/${id}/` })
}
