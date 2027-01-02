import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import JsonLd from '@/components/JsonLd'
import { CATALOG_COUNT, CATALOG_FDA_APPROVED_COUNT } from '@/lib/peptides'
import {
  NAME_GUIDE_DESCRIPTION,
  NAME_GUIDE_FAQS,
  NAME_GUIDE_PATH,
  NAME_GUIDE_TITLE,
  NAME_GUIDE_UPDATED,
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
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: NAME_GUIDE_TITLE,
    description: NAME_GUIDE_DESCRIPTION,
  },
}

const READINGS = [
  {
    title: 'A company',
    body: 'American Peptide is this company. We keep a public catalog of research peptides, with structures, identifiers, and the studies behind each profile.',
  },
  {
    title: 'A class of compounds',
    body: 'In ordinary speech the plural usually means peptides under study or in use: hormones, analogs, and short chains with a sequence someone can check.',
  },
  {
    title: 'A U.S. context',
    body: 'People also use the phrase for U.S. rules, U.S. trials, or a seller who ships from the United States. Those are separate questions.',
  },
]

const CHECKS = [
  {
    href: '/catalog',
    label: 'Start with the compound',
    detail: `${CATALOG_COUNT} profiles. ${CATALOG_FDA_APPROVED_COUNT} carry a U.S. approval flag. Approval is a label fact, not a research finding.`,
  },
  {
    href: '/status',
    label: 'Separate the U.S. rules',
    detail: 'Federal pathways, pharmacy notes, and shipping limits. Informational tracking, not legal advice.',
  },
  {
    href: '/learn/evidence-hierarchy',
    label: 'Read the study setting',
    detail: 'A cell result, an animal result, and a human trial do not answer the same question.',
  },
  {
    href: '/tools/coa-decoder',
    label: 'Match the certificate to the lot',
    detail: 'Identity and purity are different results. A certificate belongs to one lot.',
  },
]

export default function AmericanPeptidesPage() {
  return (
    <div className="site-shell bg-surface text-ink">
      <JsonLd
        data={webPageJsonLd({
          url: URL,
          name: NAME_GUIDE_TITLE,
          description: NAME_GUIDE_DESCRIPTION,
          dateModified: NAME_GUIDE_UPDATED,
        })}
      />
      <JsonLd data={breadcrumbJsonLd([{ name: 'American peptides', path: NAME_GUIDE_PATH }])} />
      <JsonLd data={faqPageJsonLd([...NAME_GUIDE_FAQS])} />

      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm text-ink-subtle transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="text-sm text-ink">American peptides</span>
      </header>

      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-micro text-accent">American Peptide · updated {NAME_GUIDE_UPDATED}</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
          What are American peptides?
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-muted">
          The phrase is doing too much work. It can name this company, a class of compounds,
          or a question about the United States. This page is our reading of it.
        </p>

        <section aria-labelledby="three-readings" className="mt-10">
          <h2 id="three-readings" className="font-serif text-2xl">Three readings</h2>
          <ul className="mt-5 space-y-4">
            {READINGS.map((reading) => (
              <li key={reading.title} className="rounded-xl border border-hairline p-4">
                <h3 className="font-semibold">{reading.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-muted">{reading.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="this-company" className="mt-10">
          <h2 id="this-company" className="font-serif text-2xl">American Peptide is the company on this site</h2>
          <p className="mt-3 leading-relaxed text-ink-muted">
            We publish chemistry, sequences, and cited notes so a reader can check a claim
            against its source. The Peptide Agent answers from PubChem, PubMed,
            ClinicalTrials.gov, and UniProt. Nothing here is a shop, a prescription, or a
            dosing protocol.
          </p>
          <p className="mt-3 leading-relaxed text-ink-muted">
            If a page says a compound is approved, that flag comes from a U.S. label record.
            If a page says a study measured something, the citation is the study. Those
            statements stay apart on purpose.
          </p>
        </section>

        <section aria-labelledby="the-compounds" className="mt-10">
          <h2 id="the-compounds" className="font-serif text-2xl">The compounds are not one category</h2>
          <p className="mt-3 leading-relaxed text-ink-muted">
            A catalog entry can be an approved medicine, a trial compound, or a research
            peptide with a published sequence and little human evidence. The name on a vial
            does not tell you which of those you have. The sequence, the identifier, and the
            study setting do.
          </p>
          <p className="mt-3 leading-relaxed text-ink-muted">
            Search often mixes a shopping question with a science question. This site answers
            the science question: what the molecule is, what a paper actually measured, and
            which U.S. rule applies. It does not take orders.
          </p>
        </section>

        <section aria-labelledby="how-to-read" className="mt-10">
          <h2 id="how-to-read" className="font-serif text-2xl">How we read the phrase</h2>
          <p className="mt-3 leading-relaxed text-ink-muted">
            A useful answer starts with the molecule, then the evidence, then the rule that
            applies. Origin claims and seller names come last, and only when a source
            actually supports them.
          </p>
          <ul className="mt-5 divide-y divide-hairline border-y border-hairline">
            {CHECKS.map((step) => (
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

        <section aria-labelledby="made-here" className="mt-10">
          <h2 id="made-here" className="font-serif text-2xl">Made in America is a manufacturing claim</h2>
          <p className="mt-3 leading-relaxed text-ink-muted">
            Shipping from the United States does not show U.S. manufacture. A vial can be
            filled or labeled here with peptide made elsewhere. We do not verify where any
            seller makes its peptides. When we score a supplier, the score follows the
            testing evidence and buyer-protection policies that supplier publishes.
          </p>
          <p className="mt-3">
            <Link href="/us-peptides" className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">
              See the U.S. sourcing standard
            </Link>
          </p>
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
          Research reference only, not a medical device or medical advice. Other businesses
          use similar names. If you placed an order, use the seller named on your receipt.
        </p>
      </article>
    </div>
  )
}
