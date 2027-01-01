import type { Metadata } from 'next'
import { ArrowRight } from 'lucide-react'
import { FeaturedComparison } from '@/components/AtlasDiscovery'
import { HomeSpecimen } from '@/components/AtlanticMolecule'
import HomeSearch from '@/components/HomeSearch'
import Link from '@/components/HoverPrefetchLink'
import { LISTED_PEPTIDES } from '@/lib/peptides'
import { catalogClaims, isLoadBearing } from '@/lib/evidence/from-catalog'
import { computeEvidenceFloor } from '@/lib/evidence/types'
import { HOME_META } from '@/lib/page-meta'

export const metadata: Metadata = {
  title: { absolute: HOME_META.title },
  description: HOME_META.description,
  alternates: { canonical: '/' },
  // Next.js replaces these objects at the route level, so keep the card settings here.
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'AmericanPeptide.com',
    url: '/',
    ...HOME_META,
  },
  twitter: {
    card: 'summary_large_image',
    site: '@USPeptide',
    ...HOME_META,
  },
}

const floors = Object.fromEntries(LISTED_PEPTIDES.map(({ slug }) => [
  slug, computeEvidenceFloor(catalogClaims({ slug }), isLoadBearing)?.floor,
]))

const container = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8'
const textLink = 'inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline'

export default function HomePage() {
  return (
    <div className="home site-shell bg-surface text-ink">
      <section aria-labelledby="home-title" className="atlantic-band relative z-10 border-b border-hairline">
        <div className={`${container} home-intro grid items-center gap-7 py-7 md:grid-cols-[1.03fr_1fr] md:gap-8 lg:gap-14 lg:py-14`}>
          <div className="min-w-0">
            <p className="flex items-center gap-3 text-micro text-accent">
              <span className="h-0.5 w-8 bg-[#ec8668]" />Independent scientific reference
            </p>
            <h1 id="home-title" className="mt-4 font-serif text-[clamp(2rem,8.5vw,3rem)] leading-[1.04] tracking-tight md:text-[clamp(2.25rem,4.2vw,3.75rem)]">
              Research peptides database <span className="text-accent">and comparison tools</span>
            </h1>
            <p className="mt-4 max-w-lg leading-relaxed text-pretty text-ink-muted sm:text-lg">
              Compare structures and trace each profile back to its published studies.
            </p>
            <p className="mt-3 max-w-lg border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-muted">
              We’re an independent reference. We don’t sell peptides, and we’re not connected to the supplier American
              Peptides.{' '}
              <Link className="text-accent underline underline-offset-4" href="/explore#faq">See common questions</Link>
              {' or '}
              <Link className="text-accent underline underline-offset-4" href="/american-peptides">see which site is which</Link>.
            </p>
            <HomeSearch floors={floors}>
              <nav aria-label="Research shortcuts" className="home-links">
                <Link href="/catalog">Browse catalog</Link>
                <Link href="/catalog/compare">Compare peptides <ArrowRight aria-hidden size={16} /></Link>
              </nav>
            </HomeSearch>
          </div>
          <HomeSpecimen />
        </div>
      </section>

      <div className={`${container} space-y-12 py-9 sm:space-y-16 sm:py-12`}>
        <section aria-labelledby="home-guides">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="home-guides" className="font-serif text-2xl sm:text-3xl">Compare peptides</h2>
            <Link href="/comparison-guides" className={textLink}>All guides <ArrowRight size={16} aria-hidden /></Link>
          </div>
          <nav aria-label="Peptide comparison guides" className="grid gap-3 sm:grid-cols-3">
            {[
              ['semaglutide-vs-tirzepatide', 'Semaglutide vs Tirzepatide', 'Clinical trial results'],
              ['bpc-157-vs-tb-500', 'BPC-157 vs TB-500', 'Animal and cell studies'],
              ['retatrutide-vs-tirzepatide', 'Retatrutide vs Tirzepatide', 'Receptor targets and trials'],
            ].map(([slug, label, topic]) => (
              <Link key={slug} href={'/compare/' + slug} className="group rounded-xl border border-hairline p-4 hover:bg-wash">
                <span className="block text-sm text-ink-muted">{topic}</span>
                <span className="mt-1 flex items-center justify-between gap-2 font-semibold text-ink group-hover:underline">
                  {label} <ArrowRight className="size-4 shrink-0" aria-hidden />
                </span>
              </Link>
            ))}
          </nav>
        </section>
        <FeaturedComparison />
      </div>
    </div>
  )
}
