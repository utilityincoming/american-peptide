import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { mapBase, mapSlugs } from '@/lib/map-comparison'
import { galleryPath } from '@/lib/map-gallery'
import { collections } from '@/lib/map-guides'
import { breadcrumbJsonLd } from '@/lib/schema'

const path = '/research-atlas/collections'
const title = 'Atlas collections'
const description = 'Explore peptide families by signaling pathway, molecular mass and structural features. Compare molecular maps and follow each compound to its monograph.'

export const metadata: Metadata = {
  title, description, alternates: { canonical: path }, openGraph: { title, description, url: path },
}

const guides = [
  { key: 'incretins', text: 'Compare GLP-1 receptor agonists and see which also target GIP or glucagon receptors.' },
  { key: 'amylin', text: 'Explore human amylin alongside analogues designed to change its physical properties or duration of action.' },
  { key: 'vasopressin', text: 'Trace the differences between water balance, hemostasis and vascular responses.' },
  { key: 'somatostatin', text: 'Compare cyclic analogues across studies of hormone secretion and neuroendocrine tumors.' },
  { key: 'gnrh', text: 'Explore how timing shapes the pituitary response to seven GnRH receptor agonists.' },
]

export default function Page() {
  const breadcrumb = breadcrumbJsonLd([{ name: 'Research atlas', path: '/research-atlas' }, { name: title, path }])
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Link className="reference-label hover:underline" href="/research-atlas">← Research atlas</Link>
      <h1 className="reference-heading my-4">{title}</h1>
      <p className="max-w-2xl text-lg text-ink-muted">{description}</p>
      <div className="my-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map(({ key, text }) => {
          const group = collections.find(item => item.key === key)!
          return (
            <Link key={key} href={path + '/' + key} className="group overflow-hidden rounded-xl border border-hairline bg-panel hover:border-accent">
              <div className="flex justify-center bg-[#fffcf4]">
                {group.members.slice(0, 2).map(slug => (
                  <span key={slug} className="relative aspect-[420/280] w-1/2 overflow-hidden">
                    <Image unoptimized src={mapBase(slug) + '-map.svg'} width={420} height={540} alt="" className="absolute -top-[35.714%] w-full" />
                  </span>
                ))}
              </div>
              <div className="border-t border-hairline p-5">
                <span className="reference-label">Comparison guide · {group.members.length} compounds</span>
                <h2 className="my-2 font-serif text-2xl group-hover:underline">{group.label} →</h2>
                <p className="text-ink-muted">{text}</p>
              </div>
            </Link>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline py-5">
        <h2 className="font-serif text-2xl">Browse by collection</h2>
        <Link className="reference-link" href={galleryPath}>All {mapSlugs.size} structures →</Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map(({ key, label, members }) => (
          <li key={key}>
            <Link href={galleryPath + '?collection=' + key} className="flex h-full items-center gap-3 rounded-lg border border-hairline bg-panel p-3 hover:border-accent">
              <Image unoptimized src={mapBase(members[0]) + '-thumb.svg'} width={60} height={60} alt="" className="shrink-0 rounded-md" />
              <span className="font-semibold">{label}<span className="block text-sm font-normal text-ink-muted">{members.length} structures →</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-ink-muted">Research use only. Maps show heavy atom connectivity at independent scales. Compounds may appear in multiple collections.</p>
    </div>
  )
}
