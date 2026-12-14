import Link from 'next/link'
import { notFound } from 'next/navigation'
import { collections } from '@/lib/map-guides'
import { galleryPath } from '@/lib/map-gallery'
import { mapEntry } from '@/lib/map-entries'
import { breadcrumbJsonLd } from '@/lib/schema'
import Comparison from './Comparison'

const guides = [
  {
    key: 'incretins',
    description: 'All seven compounds activate the GLP-1 receptor. Four also activate the GIP receptor, the glucagon receptor, or both.',
    heading: 'Why two dual agonists differ',
    detail: 'Tirzepatide pairs GLP-1 receptor activity with GIP receptor activity. Survodutide pairs it with glucagon receptor activity. GLP-1 and GIP are incretin hormones. Glucagon belongs to a separate signaling pathway.',
    profiles: [
      ['semaglutide', 'GLP-1'], ['liraglutide', 'GLP-1'], ['tirzepatide', 'GLP-1 + GIP'],
      ['exenatide', 'GLP-1'], ['mazdutide', 'GLP-1 + glucagon'],
      ['survodutide', 'GLP-1 + glucagon'], ['retatrutide', 'GLP-1 + GIP + glucagon'],
    ],
    initial: ['tirzepatide', 'survodutide'],
  },
  {
    key: 'amylin',
    description: 'Amylin is a peptide hormone released alongside insulin. Compare the human hormone with four analogues studied for their effects on satiety and glucose regulation.',
    heading: 'One hormone, different designs',
    detail: 'Pramlintide is an analogue of human amylin. Cagrilintide and eloralintide were designed for longer activity. A structural map alone cannot establish how long a compound acts or which receptors it activates.',
    profiles: [
      ['amylin', 'Human hormone'], ['pramlintide', 'Amylin analogue'],
      ['cagrilintide', 'Long-acting analogue'], ['eloralintide', 'Long-acting analogue'],
      ['petrelintide', 'Long-acting analogue'],
    ],
    initial: ['amylin', 'pramlintide'],
  },
]

type Props = { params: Promise<{ key: string }> }

export const dynamicParams = false
export function generateStaticParams() {
  return guides.map(({ key }) => ({ key }))
}

async function guideFor({ params }: Props) {
  const { key } = await params
  const guide = guides.find(item => item.key === key)
  const group = collections.find(item => item.key === key)
  if (!guide || !group) notFound()
  return { ...guide, title: group.label, path: '/research-atlas/collections/' + key }
}

export async function generateMetadata(props: Props) {
  const { title, description, path } = await guideFor(props)
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path } }
}

export default async function Page(props: Props) {
  const { title, description, key, path, heading, detail, profiles, initial } = await guideFor(props)
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Research atlas', path: '/research-atlas' },
    { name: 'Atlas collections', path: '/research-atlas/collections' },
    { name: title, path },
  ])
  const entries = profiles.map(([slug, profile]) => {
    const { name, path, cid, mass, formula } = mapEntry(slug)
    return { slug, name, path, cid, mass, formula, profile }
  })
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="grid items-center gap-6 pb-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <Link className="reference-label hover:underline" href="/research-atlas/collections">← Atlas collections</Link>
          <Link className="ml-3 text-sm text-accent hover:underline" href={galleryPath + '?collection=' + key}>View in gallery →</Link>
          <h1 className="reference-heading my-4">{title}</h1>
          <p className="text-lg text-ink-muted">{description}</p>
        </div>
        <table className="w-full text-left text-sm">
          <caption className="pb-3 text-left font-serif text-xl">Compound profiles</caption>
          <thead className="reference-label"><tr><th className="pb-2">Monograph</th><th className="pb-2">{key === 'incretins' ? 'Receptor targets' : 'Type'}</th></tr></thead>
          <tbody>
            {entries.map(entry => (
              <tr key={entry.slug} className="border-t border-hairline">
                <th className="py-2 pr-2"><Link className="text-accent hover:underline" href={'/catalog/' + entry.slug}>{entry.name}</Link></th>
                <td>{entry.profile}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Comparison key={key} entries={entries} initial={initial} />
      <div className="grid gap-6 border-t border-hairline py-7 md:grid-cols-2">
        <section>
          <h2 className="font-serif text-2xl">{heading}</h2>
          <p className="mt-2 text-ink-muted">{detail}</p>
        </section>
        <section>
          <h2 className="font-serif text-2xl">How to read the maps</h2>
          <p className="mt-2 text-ink-muted">PubChem supplies the structures. Follow each monograph for studies and sources. Molecular mass and receptor count cannot establish potency, safety or clinical benefit.</p>
        </section>
      </div>
      <p className="text-sm text-ink-muted">Research use only. AmericanPeptide does not provide medical advice.</p>
    </div>
  )
}
