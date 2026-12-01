export const partnerCode = 'AMERICANPEPTIDE'
export const partnerOrigin = 'https://americanpeptide.net'
export const surfaces = ['monograph', 'calculator', 'coa-decoder', 'resource-hub', 'agent', 'recent'] as const
export type PartnerSurface = typeof surfaces[number]

interface PartnerRoute {
  partnerPath: string
  inPartnerCatalog: boolean
  vialSizesAvailable: readonly string[]
  coaVerified: boolean
  partnerDiscountLabel: string
}

// Product path spellings follow the partner's published listings. Lot-level
// verification and stock sizes require separate evidence from product identity.
const listings: Record<string, string> = {
  'semaglutide': '/us/products/glp-1',
  'tirzepatide': '/us/products/glp-2',
  'retatrutide': '/us/products/glp-3',
  'cagrilintide': '/us/products/cagrilintide',
  'bpc-157': '/us/products/bpc-157',
  'tb-500': '/us/products/tb-500',
  'ghk-cu': '/us/products/ghk-cu',
  'kpv': '/us/products/kpv',
  'll-37': '/us/products/ll-37',
  'sermorelin': '/us/products/sermorelin',
  'ipamorelin': '/us/products/ipamorelin',
  'tesamorelin': '/us/products/tesamorlin',
  'mots-c': '/us/products/mots-c',
  'nad-plus': '/us/products/nad-plus',
  'aod-9604': '/us/products/aod-9604',
  '5-amino-1mq': '/us/products/5-amino-1mq',
  'epitalon': '/us/products/epithalon',
  'pinealon': '/us/products/pinealon',
  'glutathione': '/us/products/glutathione',
  'selank': '/us/products/selank',
  'semax': '/us/products/semax',
  'dsip': '/us/products/dsip',
  'dihexa': '/us/products/dihexa',
  'pt-141': '/us/products/pt-141',
  'melanotan-1': '/us/products/melanotan-i',
  'melanotan-2': '/us/products/melanotan-ii',
  'thymosin-alpha-1': '/us/products/thymosin-alpha-1',
  'ara-290': '/us/products/ara-290',
  'snap-8': '/us/products/snap-8',
  'ahk-cu': '/us/products/ahk-cu',
}

const fallback: PartnerRoute = {
  partnerPath: '/', inPartnerCatalog: false, vialSizesAvailable: [],
  coaVerified: false, partnerDiscountLabel: 'Partner code',
}

export const partnerRoutes: ReadonlyMap<string, PartnerRoute> = new Map(
  Object.entries(listings).map(([slug, partnerPath]) =>
    [slug, { ...fallback, partnerPath, inPartnerCatalog: true }]),
)

export function partnerRoute(slug?: string) {
  return partnerRoutes.get(slug ?? '') ?? fallback
}

export function handoffUrl(surface: PartnerSurface, slug?: string) {
  const listed = partnerRoute(slug).inPartnerCatalog
  const archive = surface === 'coa-decoder'
  const url = new URL(archive ? '/coa' : listed ? '/p/' + slug : '/store', partnerOrigin)
  url.searchParams.set('code', partnerCode)
  if (listed || archive || surface === 'agent' || surface === 'resource-hub' || surface === 'recent') {
    url.searchParams.set('utm_source', 'americanpeptide')
    url.searchParams.set('utm_medium', surface)
    url.searchParams.set('utm_campaign', listed && slug ? slug : archive ? 'coa-archive' : 'store')
  }
  return url.href
}
