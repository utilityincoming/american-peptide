import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import JsonLd from '@/components/JsonLd'
import { CATALOG_COUNT } from '@/lib/peptides'
import {
  NAME_GUIDE_CHECKED,
  NAME_GUIDE_DESCRIPTION,
  NAME_GUIDE_FAQS,
  NAME_GUIDE_PATH,
  NAME_GUIDE_SITES,
  NAME_GUIDE_TITLE,
  type NameGuideSite,
} from '@/lib/name-guide'
import { breadcrumbJsonLd, faqPageJsonLd, webPageJsonLd } from '@/lib/schema'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'
const URL = `${SITE}${NAME_GUIDE_PATH}`

export const metadata: Metadata = {
  title: NAME_GUIDE_TITLE,
  description: NAME_GUIDE_DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: NAME_GUIDE_TITLE,
    description: NAME_GUIDE_DESCRIPTION,
    url: URL,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: NAME_GUIDE_TITLE,
    description: NAME_GUIDE_DESCRIPTION,
  },
}

const NEXT_STEPS = [
  { href: '/catalog', label: 'Browse research peptides', detail: `${CATALOG_COUNT} catalog profiles with identifiers and cited evidence.` },
  { href: '/research', label: 'Ask the Peptide Agent', detail: 'Citation-backed answers grounded in PubChem, PubMed, ClinicalTrials.gov and UniProt.' },
  { href: '/tools/coa-decoder', label: 'Decode a certificate', detail: 'Read identity, purity and lot matching on a certificate of analysis.' },
  { href: '/us-peptides', label: 'Compare scored suppliers', detail: 'A public 100-point standard for suppliers this site actually reviews.' },
]

function SiteAddress({ site }: { site: NameGuideSite }) {
  if (!site.href) return site.address
  if (site.href.startsWith('http')) {
    return (
      <a href={site.href} rel="noopener noreferrer" className="text-accent underline underline-offset-4">
        {site.address}
      </a>
    )
  }
  return (
    <Link href={site.href} className="text-accent underline underline-offset-4">
      {site.address}
    </Link>
  )
}

export default function AmericanPeptidesNameGuidePage() {
  return (
    <div className="site-shell bg-surface text-ink">
      <JsonLd
        data={webPageJsonLd({
          url: URL,
          name: NAME_GUIDE_TITLE,
          description: NAME_GUIDE_DESCRIPTION,
          dateModified: NAME_GUIDE_CHECKED,
        })}
      />
      <JsonLd data={breadcrumbJsonLd([{ name: 'Name guide', path: NAME_GUIDE_PATH }])} />
      <JsonLd data={faqPageJsonLd([...NAME_GUIDE_FAQS])} />

      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href="/" className="text-sm text-ink-subtle transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="text-sm text-ink">Name guide</span>
      </header>

      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-micro text-accent">Name guide · checked {NAME_GUIDE_CHECKED}</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
          Looking for American Peptides?
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-muted">
          Several unrelated sites use a similar name. AmericanPeptide.com is an independent
          research-peptide reference. It does not sell peptides, and it is not the American
          Peptides store.
        </p>

        <section aria-labelledby="name-map" className="mt-10">
          <h2 id="name-map" className="font-serif text-2xl">Which site is which</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Use the address, not the similar wording. If you already placed an order, contact
            the seller on your receipt.
          </p>
          <ul className="mt-5 space-y-3 md:hidden">
            {NAME_GUIDE_SITES.map((site) => (
              <li key={site.name} className="rounded-xl border border-hairline p-4">
                <h3 className="font-semibold">{site.name}</h3>
                <p className="mt-1 text-sm">
                  <SiteAddress site={site} />
                </p>
                <p className="mt-2 text-sm text-ink-muted">{site.role}</p>
                <p className="mt-1 text-sm text-ink-muted">{site.note}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 hidden overflow-x-auto rounded-xl border border-hairline md:block">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Similarly named peptide sites and what each one is
              </caption>
              <thead>
                <tr className="border-b border-hairline bg-wash text-ink-muted">
                  <th scope="col" className="px-4 py-3 font-medium">Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Where it lives</th>
                  <th scope="col" className="px-4 py-3 font-medium">What it is</th>
                </tr>
              </thead>
              <tbody>
                {NAME_GUIDE_SITES.map((site) => (
                  <tr key={site.name} className="border-b border-hairline last:border-0 align-top">
                    <th scope="row" className="px-4 py-3 font-semibold text-ink">{site.name}</th>
                    <td className="px-4 py-3 text-ink-muted">
                      <SiteAddress site={site} />
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      <p>{site.role}</p>
                      <p className="mt-1">{site.note}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="stay-here" className="mt-10">
          <h2 id="stay-here" className="font-serif text-2xl">If you wanted research peptides, not a store</h2>
          <p className="mt-2 leading-relaxed text-ink-muted">
            This catalog covers research peptides as compounds: sequences, masses, aliases and
            the studies behind each profile. Start with a name, an alias or a sequence.
          </p>
          <ul className="mt-5 divide-y divide-hairline border-y border-hairline">
            {NEXT_STEPS.map((step) => (
              <li key={step.href}>
                <Link href={step.href} className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent">
                  <span>
                    <span className="block font-semibold">{step.label}</span>
                    <span className="mt-1 block text-sm text-ink-muted">{step.detail}</span>
                  </span>
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-accent" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="name-faq" className="mt-10">
          <h2 id="name-faq" className="font-serif text-2xl">Common questions</h2>
          <dl className="mt-5 space-y-5">
            {NAME_GUIDE_FAQS.map((faq) => (
              <div key={faq.q}>
                <dt className="font-semibold">{faq.q}</dt>
                <dd className="mt-1 leading-relaxed text-ink-muted">{faq.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="mt-10 text-xs leading-relaxed text-ink-muted">
          Research reference only, not a medical device or medical advice. Names and addresses
          above describe public sites as checked on {NAME_GUIDE_CHECKED}. They are not a review,
          a ranking, or an offer for sale.
        </p>
      </article>
    </div>
  )
}
