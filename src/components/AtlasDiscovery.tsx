import { AtlanticMolecule } from './AtlanticMolecule'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { mapBase, mapHref, mapSlugs } from '@/lib/map-comparison'
import { mapEntry } from '@/lib/map-entries'
import { galleryPath } from '@/lib/map-gallery'
import { collections } from '@/lib/map-guides'
import Link from './HoverPrefetchLink'

const families = ['histidine', 'angiotensins', 'gnrh-antagonists', 'neuropeptides']
const isomers = ['anserine', 'balenine']

// Crop to the connectivity panel at y=100…380 of each 420 × 540 Atlas export.
function Structure({ slug }: { slug: string }) {
  return (
    <span className="relative mx-auto block aspect-[420/280] w-full max-w-[300px] overflow-hidden">
      <Image unoptimized src={mapBase(slug) + '-map.svg'} width={420} height={540} alt={`Molecular connectivity map of ${mapEntry(slug).name}`} className="absolute -top-[35.714%] w-full" />
    </span>
  )
}

export function FeaturedComparison() {
  const pair = isomers.map(mapEntry)
  return (
    <section aria-labelledby="isomer-title" className="grid items-center gap-7 border-t border-hairline pt-10 md:grid-cols-2 lg:gap-14">
      <div>
        <p className="reference-label">Isomer comparison</p>
        <h2 id="isomer-title" className="mt-3 font-serif text-3xl leading-tight tracking-tight text-balance sm:text-4xl">Same mass. Different molecules.</h2>
        <p className="mt-3 max-w-md leading-relaxed text-ink-muted">
          Anserine and balenine share a molecular mass of {pair[0].mass} Da. The circled methyl carbon attaches to a different nitrogen in each histidine ring.
        </p>
        <div className="mt-4 flex flex-wrap gap-x-6 text-sm font-semibold text-accent">
          <Link href={mapHref(isomers)} className="inline-flex min-h-11 items-center gap-2 hover:underline">
            Compare the isomers <ArrowRight size={16} aria-hidden />
          </Link>
          <Link href="/explore" prefetch={false} className="inline-flex min-h-11 items-center hover:underline">Explore structures and evidence</Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {pair.map(entry => (
          <figure key={entry.slug} className="min-w-0 text-center">
            <AtlanticMolecule entry={entry} />
            <figcaption className="font-medium">{entry.name}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

export function AtlasFamilies() {
  return (
    <section aria-labelledby="families-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="families-title" className="font-serif text-3xl font-medium tracking-tight">Explore by family</h2>
        <div className="flex flex-wrap gap-x-5 text-sm font-semibold text-accent">
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/collections">All {collections.length} collections</Link>
          <Link className="inline-flex min-h-11 items-center gap-1 hover:underline" href={galleryPath}>All {mapSlugs.size} structures <ArrowRight size={15} aria-hidden /></Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-5">
        {families.map(key => {
          const { label, members } = collections.find(group => group.key === key)!
          return (
            <Link key={key} href={galleryPath + '?collection=' + key} className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-hairline bg-panel hover:border-accent">
              <span className="border-b border-hairline bg-[#fffcf4] py-1"><Structure slug={members[0]} /></span>
              <span className="flex flex-1 flex-col justify-between gap-2 p-3 sm:p-4">
                <span className="font-serif text-lg leading-tight tracking-tight wrap-anywhere group-hover:text-accent sm:text-xl">{label}</span>
                <span className="flex items-center justify-between text-sm text-ink-muted">
                  {members.length} structures <ArrowRight className="text-accent" size={16} aria-hidden />
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
