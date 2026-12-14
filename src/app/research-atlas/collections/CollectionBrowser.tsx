'use client'

import { Search } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { mapBase, mapSlugs } from '@/lib/map-comparison'
import { galleryPath } from '@/lib/map-gallery'
import { collectionMatches } from '@/lib/map-guides'
import { pushAtlasView, useAtlasSearch } from '../use-atlas-search'

const path = '/research-atlas/collections'
const guides = [
  { key: 'angiotensins', text: 'Trace how removing residues from either end changes the angiotensin fragments.' },
  { key: 'gnrh-antagonists', text: 'Compare four antagonists studied in ovarian stimulation and prostate cancer.' },
  { key: 'incretins', text: 'Compare GLP-1 receptor agonists and see which also target GIP or glucagon receptors.' },
  { key: 'amylin', text: 'Explore human amylin alongside analogues designed to change its physical properties or duration of action.' },
  { key: 'vasopressin', text: 'Trace the differences between water balance, hemostasis and vascular responses.' },
  { key: 'somatostatin', text: 'Compare cyclic analogues across studies of hormone secretion and neuroendocrine tumors.' },
  { key: 'gnrh', text: 'Explore how timing shapes the pituitary response to seven GnRH receptor agonists.' },
]

export default function CollectionBrowser({ names }: { names: Record<string, string> }) {
  const q = new URLSearchParams(useAtlasSearch()).get('q')?.slice(0, 100) ?? ''
  const groups = collectionMatches(names, q)
  const count = new Set(groups.flatMap(group => group.members)).size
  const featured = guides.filter(guide => groups.some(group => group.key === guide.key))

  function search(value: string) {
    pushAtlasView(value ? path + '?' + new URLSearchParams({ q: value }) : path, true)
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
        <label className="flex min-w-0 flex-auto items-center gap-2 rounded-lg border border-hairline-strong bg-panel px-3 focus-within:border-accent">
          <Search aria-hidden size={18} className="shrink-0 text-ink-muted" />
          <input type="search" aria-label="Search collections by family or compound" placeholder="Family or compound" maxLength={100}
            className="min-h-12 min-w-0 flex-1 text-base" value={q} onChange={e => search(e.target.value)} />
        </label>
        {q && <button className="reference-link" onClick={() => search('')}>Clear search</button>}
        <p role="status" className="text-sm tabular-nums text-ink-muted">
          {groups.length} {groups.length === 1 ? 'collection' : 'collections'} · {count} unique compounds
        </p>
      </div>
      {!groups.length && <p className="my-6">No matching collections. Try a shorter name or clear the search.</p>}
      {featured.length > 0 && (
        <div className="my-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map(({ key, text }) => {
            const group = groups.find(item => item.key === key)!
            return (
              <Link key={key} href={path + '/' + key} className="group overflow-hidden rounded-xl border border-hairline bg-panel hover:border-accent sm:only:col-span-full sm:only:grid sm:only:grid-cols-[35%_1fr]">
                <div className="flex items-center justify-center bg-[#fffcf4]">
                  {group.members.slice(0, 2).map(slug => (
                    <span key={slug} className="relative aspect-[420/280] w-1/2 overflow-hidden">
                      <Image unoptimized src={mapBase(slug) + '-map.svg'} width={420} height={540} alt="" className="absolute -top-[35.714%] w-full" />
                    </span>
                  ))}
                </div>
                <div className="self-center border-t border-hairline p-5 sm:group-only:border-t-0">
                  <span className="reference-label">Comparison guide · {group.members.length} compounds</span>
                  <h2 className="my-2 font-serif text-2xl group-hover:underline">{group.label}&nbsp;→</h2>
                  <p className="text-ink-muted">{text}</p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline py-5">
        <h2 className="font-serif text-2xl">Browse by collection</h2>
        <Link className="reference-link" href={galleryPath}>All {mapSlugs.size} structures →</Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map(({ key, label, members }) => (
          <li key={key}>
            <Link href={galleryPath + '?collection=' + key} className="flex h-full items-center gap-3 rounded-lg border border-hairline bg-panel p-3 hover:border-accent">
              <Image unoptimized src={mapBase(members[0]) + '-thumb.svg'} width={60} height={60} alt="" className="shrink-0 rounded-md" />
              <span className="min-w-0 font-semibold wrap-anywhere">{label}
                <span className="block text-sm font-normal text-ink-muted">{members.length} structures →</span>
                {q.trim() && <span className="mt-1 block text-xs font-normal text-ink-muted">{members.map(id => names[id]).join(' · ')}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
