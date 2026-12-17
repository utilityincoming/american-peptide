import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { floorFilters } from '@/lib/catalog-discovery'

export function FloorOptions() {
  return (
    <>
      <option value="">All evidence tiers</option>
      {floorFilters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </>
  )
}

export default function AtlasHeader({ title, count, children }: {
  title: string
  count: number
  children: React.ReactNode
}) {
  return (
    <header className="mb-3 rounded-xl sm:mb-6 atlantic-band border border-hairline px-4 py-3 sm:p-8">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 text-xs font-semibold tracking-wider text-[var(--hue-mint)] uppercase">
        {title !== 'Research atlas' && (
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2">
              <li><Link href="/research-atlas" className="inline-flex min-h-11 items-center gap-2 hover:underline"><ArrowLeft aria-hidden="true" size={15} /> Research atlas</Link></li>
              <li aria-hidden="true">/</li>
              <li><span aria-current="page">{title}</span></li>
            </ol>
          </nav>
        )}
        <span className="flex items-center gap-2 before:h-0.5 before:w-7 before:bg-[#fc9675]">{count} maps</span>
      </div>
      <h1 className="font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl">{title}</h1>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 sm:mt-4">{children}</div>
    </header>
  )
}
