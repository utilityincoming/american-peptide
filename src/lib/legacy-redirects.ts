// Legacy /commerce/**/*.jsp URLs → their current equivalent, in one place.
//
// americanpeptide.com once hosted a JSP storefront (the former American
// Peptide Company), and its /commerce/…/*.jsp URLs still arrive from old links,
// citations and bookmarks. Each one gets a permanent (301) redirect to the
// closest page that exists today, never a 404 and never a guessed page:
//
//   1. LEGACY_REDIRECTS: exact legacy paths with a known equivalent. Add
//      entries from real traffic (Search Console's "Not found" report, or
//      404s in the logs), not from guesses about what the old site had.
//   2. Otherwise, a path segment or query value that names a catalog compound
//      by slug or alias (".../bpc-157.jsp", "?name=Ozempic") goes to that
//      compound's monograph.
//   3. Otherwise /catalog: the current home of what the storefront listed.
//
// Paths under /commerce that are not .jsp are not legacy URLs: they 404.
// Served by src/app/commerce/[...path]/route.ts; tested in legacy-redirects.test.ts.

import { PEPTIDES } from './peptides'

/** Exact legacy path (lowercase, no query) → current path. */
export const LEGACY_REDIRECTS: Readonly<Record<string, string>> = {}

export const LEGACY_FALLBACK = '/catalog'

const normalize = (s: string) =>
  s.toLowerCase().replace(/\.jsp$/, '').replace(/[\s_+]+/g, '-').replace(/[^a-z0-9-]/g, '')

let index: Map<string, string | null> | null = null
function compoundIndex(): Map<string, string | null> {
  if (index) return index
  index = new Map()
  for (const p of PEPTIDES) {
    if (p.unlisted) continue
    for (const name of [p.slug, p.name, ...(p.aliases ?? [])]) {
      const key = normalize(name)
      if (key.length < 3) continue
      // Punctuation folding can turn two distinct names into the same alias.
      index.set(key, index.has(key) && index.get(key) !== p.slug ? null : p.slug)
    }
  }
  return index
}

/** True for a legacy storefront URL this module answers. */
export function isLegacyPath(pathname: string): boolean {
  return /^\/commerce\/(?:.+\/)?[^/]+\.jsp$/i.test(pathname)
}

/**
 * The current path for a legacy URL, or null when it is not one. Always a page
 * that exists: an explicit map entry, a catalog monograph, or /catalog.
 */
export function resolveLegacyPath(pathname: string, search = ''): string | null {
  if (!isLegacyPath(pathname)) return null
  const exact = LEGACY_REDIRECTS[pathname.toLowerCase()]
  if (exact) return exact

  const idx = compoundIndex()
  const segments = pathname.split('/').slice(2).map((s) => {
    try { return decodeURIComponent(s) } catch { return '' }
  })
  const values = [...new URLSearchParams(search).values()]
  const matches = new Set<string>()
  for (const candidate of [...segments.reverse(), ...values]) {
    const slug = idx.get(normalize(candidate))
    if (slug === null) return LEGACY_FALLBACK
    if (slug) matches.add(slug)
  }
  return matches.size === 1 ? '/catalog/' + [...matches][0] : LEGACY_FALLBACK
}
