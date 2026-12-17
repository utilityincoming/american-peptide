// Carries the atlas view a reader came from into a monograph, so they can return to the
// exact comparison, topic or trial with filters intact. The value is a same-site path and
// is only honoured under /research-atlas/, so the parameter cannot become an open redirect.

export const returnParam = 'from'

const views: [RegExp, string][] = [
  [/^\/research-atlas\/compare(\?|$)/, 'map comparison'],
  [/^\/research-atlas\/questions(\?|$)/, 'research question'],
  [/^\/research-atlas\/network(\?|$)/, 'research network'],
  [/^\/research-atlas\/gallery(\?|$)/, 'gallery'],
  [/^\/research-atlas\/timeline(\?|$)/, 'research timeline'],
  [/^\/research-atlas\/collections\/[a-z0-9-]+(\?|$)/, 'collection'],
  [/^\/research-atlas\/collections(\?|$)/, 'collections'],
  [/^\/research-atlas\/?(\?|$)/, 'research atlas'],
]

export function returnTarget(value: string | null | undefined) {
  if (!value || value.length > 600 || !value.startsWith('/research-atlas') || value.startsWith('//')) return null
  let url: URL
  try {
    url = new URL(value, 'https://americanpeptide.com')
  } catch {
    return null
  }
  if (url.origin !== 'https://americanpeptide.com') return null
  const href = url.pathname + (url.search.length > 1 ? url.search : '')
  const view = views.find(([pattern]) => pattern.test(href))
  return view ? { href, label: view[1] } : null
}

export function returnHref(target: string, from: string) {
  const back = returnTarget(from)
  if (!back) return target
  const [path, hash] = target.split('#')
  return path + (path.includes('?') ? '&' : '?') + returnParam + '=' + encodeURIComponent(back.href) + (hash ? '#' + hash : '')
}

export function compareNames(href: string, names: Record<string, string>) {
  const ids = new URL(href, 'https://americanpeptide.com').searchParams.get('ids')?.split(',') ?? []
  const known = ids.map(id => names[id]).filter(Boolean)
  return known.length === 2 ? known.join(' vs ') : null
}
