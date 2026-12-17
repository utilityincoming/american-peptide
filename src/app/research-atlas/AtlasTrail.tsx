import Link from 'next/link'

export type TrailItem = { name: string; href?: string }

// Visible breadcrumb for atlas views. The JSON-LD breadcrumb on each page stays the
// machine-readable copy; this one is for readers. The last item is the current page.
export default function AtlasTrail({ items }: { items: TrailItem[] }) {
  const trail = [{ name: 'Research atlas', href: '/research-atlas' }, ...items]
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 text-sm">
      <ol className="flex flex-wrap items-center gap-x-1.5 text-ink-muted">
        {trail.map((item, i) => {
          const last = i === trail.length - 1
          return (
            <li key={item.name} className="flex min-w-0 items-center gap-x-1.5">
              {last || !item.href
                ? <span aria-current={last ? 'page' : undefined} className="inline-flex min-h-11 items-center wrap-anywhere text-ink">{item.name}</span>
                : <Link className="inline-flex min-h-11 items-center text-accent hover:underline" href={item.href}>{item.name}</Link>}
              {!last && <span aria-hidden="true">/</span>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
