import { notFound } from 'next/navigation'
import Link from 'next/link'
import { base, citation, current, license, releases, title } from '../releases'

export const metadata = {
  title: 'Cite the peptide catalog',
  description: 'Copy a plain text, HTML or BibTeX citation for an American Peptide catalog release and review the CC BY 4.0 attribution terms.',
  alternates: { canonical: base + '/attribution' },
}

export default async function Attribution({ searchParams }: { searchParams: Promise<{ version?: string }> }) {
  const { version = current.version } = await searchParams
  if (!releases.some(r => r.version === version)) notFound()
  const url = base + '/' + version
  const forms = {
    'Plain text': citation(version),
    HTML: `AmericanPeptide.com. <a href="${url}">${title}, version ${version}</a>. <a href="${license}">CC BY 4.0</a>.`,
    BibTeX: `@misc{americanpeptide${version.replaceAll('.', '')},
  author = {{AmericanPeptide.com}},
  title = {{${title}}},
  year = {${version.slice(0, 4)}},
  version = {${version}},
  url = {${url}},
  note = {Version ${version}. CC BY 4.0 (${license})}
}`,
  }
  return (
    <article className="mx-auto max-w-3xl space-y-7 px-5 py-14 text-ink">
      <Link className="text-accent underline" href={'/data/' + version}>Catalog data · {version}</Link>
      <h1 className="font-serif text-4xl font-semibold">Cite the peptide catalog</h1>
      <p>Copy one form below. If you changed the data, add a short description of your changes.</p>
      {Object.entries(forms).map(([name, text]) => <section key={name}>
        <h2 className="mb-3 font-serif text-2xl">{name}</h2>
        <pre tabIndex={0} className="select-all whitespace-pre-wrap break-all rounded-xl border border-hairline bg-fill p-5 text-sm">{text}</pre>
      </section>)}
    </article>
  )
}
