import type { Metadata } from 'next'
import Link from '@/components/HoverPrefetchLink'
import { COMPARISONS } from '@/lib/comparisons'
import { breadcrumbJsonLd } from '@/lib/schema'

const path = '/comparison-guides'
const title = 'Peptide Comparison Guides by Topic'
const description = 'Browse peptide comparisons by research topic. Check which studies involved people, animals or cells, then follow the source papers and compound profiles.'
export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path, type: 'website' },
}

const groups = [...new Set(COMPARISONS.map(c => c.breadcrumb.href))].map(href => {
  const guides = COMPARISONS.filter(c => c.breadcrumb.href === href)
    .sort((a, b) => a.aName.localeCompare(b.aName, 'en'))
  return { id: href.split('/').pop()!, label: guides[0].breadcrumb.label, guides }
})
const list = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: title,
  itemListElement: groups.flatMap(group => group.guides).map((c, i) => ({
    '@type': 'ListItem', position: i + 1, name: c.aName + ' vs ' + c.bName,
    url: 'https://americanpeptide.com/compare/' + c.slug,
  })),
}

export default function ComparisonDirectory() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 text-ink md:px-10 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(list) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd([{ name: title, path }])) }} />
      <p className="text-micro text-accent">{COMPARISONS.length} guides · {groups.length} research topics</p>
      <h1 className="mt-3 font-serif text-4xl tracking-tight md:text-5xl">Peptide comparison guides</h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-ink-muted">
        Start with a research question. Each guide compares two compounds and links to their profiles.
        Check whether researchers tested both compounds in the same study before comparing outcomes.
      </p>
      <Link href="/catalog/compare" className="reference-link mt-4">Choose your own pair in the comparison tool →</Link>
      <nav aria-label="Jump to research topic" className="mt-6 flex flex-wrap gap-2">
        {groups.map(g => <a key={g.id} href={'#' + g.id} className="inline-flex min-h-11 items-center rounded-full border border-hairline px-4 text-sm hover:bg-wash">{g.label} ({g.guides.length})</a>)}
      </nav>
      {groups.map(({ id, label, guides }) => (
        <section key={id} id={id} className="mt-10 scroll-mt-28 border-t border-hairline pt-6">
          <h2 className="font-serif text-3xl">{label}</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {guides.map(c => (
              <li key={c.slug} className="min-w-0 rounded-xl border border-hairline bg-panel p-5 wrap-anywhere">
                <h3 className="text-lg font-semibold text-action">
                  <Link className="hover:underline" href={'/compare/' + c.slug}>{c.aName} vs {c.bName}</Link>
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{c.headline.charAt(0).toUpperCase() + c.headline.slice(1)}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 text-sm">
                  {c.aSlug && <Link className="reference-link" href={'/catalog/' + c.aSlug}>{c.aName} profile</Link>}
                  {c.bSlug && <Link className="reference-link" href={'/catalog/' + c.bSlug}>{c.bName} profile</Link>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
