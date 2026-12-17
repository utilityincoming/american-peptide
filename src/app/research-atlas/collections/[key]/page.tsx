import Link from 'next/link'
import { notFound } from 'next/navigation'
import { collections } from '@/lib/map-guides'
import { galleryPath } from '@/lib/map-gallery'
import { mapEntry } from '@/lib/map-entries'
import { breadcrumbJsonLd } from '@/lib/schema'
import Comparison from './Comparison'
import AtlasTrail from '../../AtlasTrail'
import { returnHref } from '@/lib/return-trail'

const guides = [
  {
    key: 'angiotensins',
    description: 'Follow the fragments of angiotensin I and see how removing residues from either end changes the structure.',
    heading: 'Two ways to make a seven-residue peptide',
    detail: 'Angiotensin II contains eight residues. Removing its first aspartate yields angiotensin III. Removing its last phenylalanine instead yields angiotensin-(1-7). Compare the two fragments to see why length alone cannot identify a peptide.',
    profiles: [
      ['angiotensin-i', 'Precursor · 1–10'], ['angiotensin-ii', 'Residues 1–8'], ['angiotensin-iii', 'Residues 2–8'],
      ['angiotensin-iv', 'Residues 3–8'], ['angiotensin-1-7', 'Residues 1–7'],
    ],
    initial: ['angiotensin-iii', 'angiotensin-1-7'],
  },
  {
    key: 'gnrh-antagonists',
    description: 'Compare four peptide GnRH antagonists across reproductive endocrinology and prostate cancer research.',
    heading: 'One receptor, different endpoints',
    detail: 'These antagonists block pituitary GnRH receptors. Ovarian stimulation studies track premature luteinizing hormone surges. Prostate cancer studies often measure testosterone suppression. Similar structures alone cannot predict either outcome.',
    profiles: [
      ['cetrorelix', 'Ovarian stimulation'], ['ganirelix', 'Ovarian stimulation'],
      ['degarelix', 'Prostate cancer'], ['abarelix', 'Prostate cancer · discontinued in the US'],
    ],
    initial: ['cetrorelix', 'ganirelix'],
  },
  {
    key: 'vasopressin',
    description: 'Compare vasopressin with two analogues studied for their effects on water balance, hemostasis and vascular tone.',
    heading: 'Why the endpoints differ',
    detail: 'Desmopressin has relative V2 selectivity. Its studies may measure water retention or release of von Willebrand factor. Terlipressin studies in hepatorenal syndrome evaluate changes in kidney function after vasoconstriction. These endpoints answer different questions.',
    profiles: [
      ['vasopressin', 'Native hormone'], ['desmopressin', 'V2-preferring analogue'], ['terlipressin', 'Vasoconstrictor analogue'],
    ],
    initial: ['desmopressin', 'terlipressin'],
  },
  {
    key: 'somatostatin',
    description: 'Explore somatostatin and two cyclic analogues used in research on hormone secretion and neuroendocrine tumors.',
    heading: 'Hormone control and tumor growth',
    detail: 'Acromegaly studies often measure growth hormone or IGF-1. Neuroendocrine tumor studies may track symptoms or time to progression. Check the population, endpoint and formulation before comparing findings.',
    profiles: [
      ['somatostatin', 'Native hormone'], ['octreotide', 'Cyclic analogue'], ['lanreotide', 'Cyclic analogue'],
    ],
    initial: ['octreotide', 'lanreotide'],
  },
  {
    key: 'gnrh',
    description: 'Compare gonadorelin with six gonadotropin-releasing hormone analogues studied across reproductive endocrinology and oncology.',
    heading: 'Timing changes the response',
    detail: 'Pulsatile GnRH stimulates pituitary gonadotropin release. Sustained agonist exposure can produce an initial rise followed by suppression. The formulation and study time point matter when interpreting hormone measurements.',
    profiles: [
      ['gonadorelin', 'Native GnRH sequence'], ['goserelin', 'Analogue'], ['nafarelin', 'Analogue'],
      ['histrelin', 'Analogue'], ['leuprolide', 'Analogue'], ['triptorelin', 'Analogue'], ['buserelin', 'Analogue'],
    ],
    initial: ['goserelin', 'histrelin'],
  },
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
          <AtlasTrail items={[{ name: 'Atlas collections', href: '/research-atlas/collections' }, { name: title }]} />
          <Link className="inline-flex min-h-11 items-center text-sm text-accent hover:underline" href={galleryPath + '?collection=' + key}>View in gallery →</Link>
          <h1 className="reference-heading my-4">{title}</h1>
          <p className="text-lg text-ink-muted">{description}</p>
        </div>
        <table className="w-full text-left text-sm">
          <caption className="pb-3 text-left font-serif text-xl">Compound profiles</caption>
          <thead className="reference-label"><tr><th className="pb-2">Monograph</th><th className="pb-2">{key === 'incretins' ? 'Receptor targets' : 'Type'}</th></tr></thead>
          <tbody>
            {entries.map(entry => (
              <tr key={entry.slug} className="border-t border-hairline">
                <th className="py-2 pr-2"><Link className="inline-flex min-h-11 items-center text-accent hover:underline" href={returnHref('/catalog/' + entry.slug, path)}>{entry.name}</Link></th>
                <td>{entry.profile}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Comparison key={key} entries={entries} initial={initial} path={path} />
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
      <nav aria-label="Other comparison guides" className="mb-6 flex flex-wrap gap-2">
        {collections.filter(group => group.key !== key && guides.some(guide => guide.key === group.key)).map(group => (
          <Link key={group.key} className="reference-link" href={'/research-atlas/collections/' + group.key}>{group.label} →</Link>
        ))}
      </nav>
      <p className="text-sm text-ink-muted">Research use only. AmericanPeptide does not provide medical advice.</p>
    </div>
  )
}
