import Link from 'next/link'
import { CATALOG_COUNT, PEPTIDES } from '@/lib/peptides'
import { base, citation, license, releases, title } from './releases'

const formats = [
  ['JSON', 'application/json'],
  ['CSV', 'text/csv'],
  ['NDJSON', 'application/x-ndjson'],
]
const section = 'border-t border-hairline py-8 space-y-4'
const heading = 'font-serif text-2xl font-semibold text-ink'
const link = 'text-accent underline underline-offset-4'

export function Dataset({ release }: { release: typeof releases[number] }) {
  const { version, count, properties } = release
  const distribution = formats.map(([name, encodingFormat]) => ({
    '@type': 'DataDownload', name, encodingFormat,
    contentUrl: `${base}/${version}/catalog.${name.toLowerCase()}`,
  }))
  const description = `Version ${version} contains ${count} public API records captured for this release, including reference entries outside the browse index. Each record links to a monograph and includes research summaries, identifiers and available chemistry.`
  const schema = {
    '@context': 'https://schema.org', '@type': 'Dataset', name: title,
    creator: { '@type': 'Organization', name: 'AmericanPeptide.com' },
    url: base + '/' + version, description, version, license, distribution,
    dateModified: version.replaceAll('.', '-'),
  }
  return (
    <article className="mx-auto max-w-4xl px-5 py-12 text-ink-muted leading-relaxed md:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <header className="space-y-5 pb-10">
        <Link className="text-sm font-medium text-accent" href="/data">Catalog data · Version {version}</Link>
        <h1 className="font-serif text-4xl font-semibold tracking-tight text-ink md:text-5xl">Peptide catalog dataset</h1>
        <p className="max-w-2xl text-lg">{description}</p>
        <div className="flex flex-wrap gap-3">
          {distribution.map(({ name, contentUrl }) => (
            <a key={name} download className="rounded-lg border border-accent px-4 py-3 font-semibold text-accent hover:bg-fill"
              href={new URL(contentUrl).pathname}>Download {name}</a>
          ))}
        </div>
        <p className="text-sm">JSON contains one array. NDJSON has one record per line. CSV stores arrays as JSON and missing values as <code>null</code>. All files use UTF-8.</p>
      </header>
      <section className={section} id="coverage">
        <h2 className={heading}>Why the record counts differ</h2>
        <dl className="space-y-4">
          <div>
            <dt className="font-semibold text-ink">Download · {count} records</dt>
            <dd>Version {version} preserves the public API records at release. Later additions to the site do not change these files.</dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">Browse · {CATALOG_COUNT} curated entries</dt>
            <dd>The <Link className={link} href="/catalog">catalog</Link> lists the current editorial selection.{' '}
              <Link className={link} href="/compounds#reference-profiles">Additional reference profiles</Link> appear separately in compound lookup.</dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">Site · {PEPTIDES.length} compound profiles</dt>
            <dd>The <a className={link} href="/sitemap.xml">sitemap</a> includes individual profiles for both listed and reference records.
              This count excludes other pages and does not measure how many profiles search engines have indexed.</dd>
          </div>
        </dl>
      </section>
      <section className={section}>
        <h2 className={heading}>Cite this release</h2>
        <blockquote className="break-words border-l-2 border-accent pl-4 text-ink">{citation(version)}</blockquote>
        <p>Original catalog content uses <a className={link} href={license}>CC BY 4.0</a>. Credit the source, link the licence and indicate any changes. Third-party material retains its own terms.</p>
        <Link className={link} href={`/data/attribution?version=${version}`}>Copy plain text, HTML or BibTeX</Link>
      </section>
      <section className={section}>
        <h2 className={heading}>Field dictionary</h2>
        <p>Captured from the Peptide schema in <a className={link} href="/openapi.json">OpenAPI</a>. See <Link className={link} href="/developers">API examples</Link> for live queries.</p>
        <dl className="divide-y divide-hairline">
          {Object.entries(properties).map(([key, field]) => {
            const type = 'items' in field
              ? ('type' in field.items ? field.items.type : field.items.$ref.split('/').pop()) + '[]'
              : Array.isArray(field.type) ? field.type.join(' | ') : field.type
            return <div key={key} className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr]">
              <dt className="font-mono text-sm text-ink">{key}</dt>
              <dd>{field.description} <span className="block font-mono text-xs text-ink-subtle">{type}</span></dd>
            </div>
          })}
        </dl>
      </section>
      <section className={section}>
        <h2 className={heading}>Changelog</h2>
        {releases.map(r => <p key={r.version}><Link href={'/data/' + r.version} className={link}>{r.version}</Link> · {r.change}</p>)}
      </section>
    </article>
  )
}
