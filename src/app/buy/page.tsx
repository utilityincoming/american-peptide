import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CATEGORIES, PEPTIDES } from '@/lib/peptides'
import { IS_APP_BUILD } from '@/lib/platform'
import { partnerCode } from '@/config/partnerRoutes'
import { RecentPartnerAccess } from '@/components/RecentPartnerAccess'

export const metadata = { title: 'Research partner resources', alternates: { canonical: '/buy' } }

export default async function PartnerResources({ searchParams }: {
  searchParams: Promise<{ compound?: string | string[] }>
}) {
  if (IS_APP_BUILD) notFound()
  const { compound } = await searchParams
  const names = Object.fromEntries(PEPTIDES.filter(p => !p.researchReference).map(p => [p.slug, p.name]))
  const shared = typeof compound === 'string' && Object.hasOwn(names, compound) ? compound : undefined
  return <div className="mx-auto grid max-w-3xl gap-8 px-4 py-12 text-ink">
    <header><h1 className="text-4xl font-semibold">Research partner resources</h1>
      <p className="mt-3 text-ink-muted">Links through americanpeptide.net open Amino Club with the partner code attached. If you finish on another device, enter {partnerCode} at checkout.</p>
    </header>
    <RecentPartnerAccess key={shared} shared={shared} names={names} />
    <section><h2 className="text-xl font-semibold">Reading a third-party COA</h2>
      <dl className="my-4 grid gap-3 sm:grid-cols-3">
        <div><dt className="font-semibold">Lot match</dt><dd>Compare the lot on the vial with the identifier on the report.</dd></div>
        <div><dt className="font-semibold">Lab identity</dt><dd>Use the named laboratory and report number to check the original certificate.</dd></div>
        <div><dt className="font-semibold">Test method</dt><dd>Read the HPLC purity result alongside the mass spectrum used to assess identity.</dd></div>
      </dl><Link className="underline" href="/tools/coa-decoder">Open COA Decoder</Link>
    </section>
    <section><h2 className="text-xl font-semibold">Browse by research category</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">{CATEGORIES.map(c =>
        <li key={c.id}><Link className="underline" href={'/catalog?category=' + c.id}>{c.label}</Link></li>)}</ul>
    </section>
  </div>
}
