import { paramountReport as report } from '@/lib/vendor-report'
import Link from 'next/link'

const pdf = 'https://cms.biolongevitylabs.com/wp-content/uploads/2025/02/biol2502210002ARA290-1.pdf'
const bio = 'https://biolongevitylabs.com/faqs'
const paramount = 'https://paramount-online.com/'
const absim = 'https://absimpeptides.com/'
const listing = paramount + 'product/bpc-157-10mg/'
const scans = 'https://pub-cb3d4687564a4e98995db8819c6ff1b7.r2.dev/coa/wm/paramount-peptides/'
const guide = absim + 'blog/how-to-read-peptide-certificate-of-analysis/'
const sermorelin = absim + 'product/sermorelin-10mg/'
const tesamorelin = absim + 'product/tesamorelin-10mg/'
const date = '2026-12-31'
const link = 'inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4'

type Step = [label: string, status: 'Documented' | 'Supplier-stated' | 'Unresolved', finding: string, source: string]
type Trail = { steps: Step[], missing: string }

// This dated document review is independent of the scored, lot-specific checks.
const trails: Record<string, Trail> = {
  'biolongevity-labs': {
    steps: [
      ['Manufacturer', 'Supplier-stated', 'BioLongevity reports US production. The FAQ does not identify the production site for the sample below.', bio],
      ['Testing lab', 'Documented', 'The 2025 PDF names SafeCert. The supplier now names AV Analytics and describes earlier lab relationships. Each attribution belongs to its own date.', pdf],
      ['Certificate', 'Documented', 'The supplier hosts a one-page Ara-290 report. We read the copy without authenticating it with the issuer.', pdf],
      ['Lot match', 'Unresolved', 'The number 2502210002 identifies the report. We could not link it to a production lot on the photographed vial.', pdf],
      ['Distribution', 'Supplier-stated', 'The FAQ describes domestic fulfillment. It does not trace the handoffs for the submitted sample.', bio],
      ['Storefront', 'Documented', 'The public library lists reports by product and batch. Its index alone cannot connect an order to a tested sample.', 'https://biolongevitylabs.com/coa'],
    ],
    missing: 'Which facility made this sample? A batch record naming the facility and an issuer-confirmed report carrying the same lot as the vial would connect those records.',
  },
  'paramount-peptides': {
    steps: [
      ['Manufacturer', 'Supplier-stated', 'Paramount describes US manufacture. The homepage does not identify a production site for a specific lot.', paramount],
      ['Testing lab', 'Documented', 'Accumark’s record identifies Paramount as the client for this BPC-157 sample.', report.url],
      ['Certificate', 'Documented', 'The listing connects two certificate pages through a common sample code.', listing],
      ['Lot match', 'Documented', 'The lot on the listing matches the lab record. No physical vial was available for comparison.', report.url],
      ['Distribution', 'Unresolved', 'The policy describes US shipping and allows carrier changes. It does not identify the dispatch site for a particular unit.', paramount + 'shipping-policy/'],
      ['Storefront', 'Documented', 'The Paramount Peptides lookup link redirected to paramount-online.com during review. A redirect alone cannot establish legal ownership.', 'https://paramountpeptides.com/coa/'],
    ],
    missing: 'Which units came from that production run? Matching vial labels, batch release records and a dispatch manifest would connect a shipment to this lot.',
  },
  'absim-peptides': {
    steps: [
      ['Manufacturer', 'Unresolved', 'The earlier review recorded a manufacturing standards claim. It did not establish a facility for any lot.', absim + 'faq/'],
      ['Testing lab', 'Unresolved', 'The existing record names no independent testing laboratory. We could not recheck the FAQ.', absim + 'faq/'],
      ['Certificate', 'Supplier-stated', 'The indexed guide describes batch-specific reports. We could not inspect the two corresponding certificates.', guide],
      ['Lot match', 'Unresolved', 'We had no accessible report and matching sample label to compare.', absim],
      ['Distribution', 'Unresolved', 'The earlier record lists US delivery. The point of dispatch remains unknown in this review.', absim + 'shipping-policy/'],
      ['Storefront', 'Unresolved', 'The live Sermorelin listing showed an entry declaration. We did not proceed beyond it.', sermorelin],
    ],
    missing: 'How do the two SKUs map to production lots? A supplier cross-reference and a lab-issued report for each lot would let us compare the identifiers.',
  },
}

function ParamountInvestigation() {
  return (
    <section aria-labelledby="certificate-review" className="border-l-2 border-[var(--accent-terra)] bg-fill p-5 md:p-7">
      <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Certificate investigation · 02</p>
      <h3 id="certificate-review" tabIndex={-1} className="mt-2 scroll-mt-24 text-2xl font-semibold">Two pages. One sample.</h3>
      <p className="mt-3 max-w-2xl leading-relaxed">
        Paramount lists a BPC-157 lot. Accumark Labs files the report under a separate sample code.
        On December 31, 2026, we entered that code at Accumark and matched the client, lot, dates and analytical results.
      </p>
      <dl className="my-5 grid gap-5 border-y border-hairline py-5 text-sm sm:grid-cols-2">
        <div><dt>Paramount · Lot</dt><dd className="mt-1 font-mono text-lg font-semibold">{report.lot}</dd></div>
        <div><dt>Accumark · Sample</dt><dd className="mt-1 font-mono text-lg font-semibold">{report.code}</dd></div>
        <div><dt className="font-semibold">Page 1 · Quantity and purity</dt>
          <dd>The sample size field says 10.0 mg. The measured quantity is 11.36 mg. The report gives 99.443% purity for this sample. Those figures answer three different questions.</dd>
        </div>
        <div><dt className="font-semibold">Page 2 · Screening</dt>
          <dd>The second page repeats the sample code. It reports passes for endotoxin and rapid sterility screening. It gives no numerical endotoxin measurement.</dd>
        </div>
      </dl>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-medium text-accent">Follow the sample code</summary>
        <p className="my-3 max-w-2xl text-sm leading-relaxed">
          Start with the lot on the listing. Find it on page 1, then follow the sample code across both pages to the lab record.
          Accumark lists Paramount as the client, receipt on July 2, 2026 and publication on July 7.
          Only certificate availability gains documentary support. One result cannot establish routine independent testing or matching for every batch.
        </p>
      </details>
      <p className="text-sm text-ink-muted">We did not handle or retest a vial. The record cannot identify the contents of another unit.</p>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <a className={link} rel="noopener" href={listing}>Supplier listing ↗</a>
        <a className={link} rel="noopener" href={scans + '71c92dff9bf241c2938276a4bb9f31ed.webp'}>Page 1 ↗</a>
        <a className={link} rel="noopener" href={scans + '6f6606cc9a05400c835306b74318d90e.webp'}>Page 2 ↗</a>
        <a className={link} rel="noopener" href={report.url}>Accumark record ↗</a>
      </div>
    </section>
  )
}

function AbsimInvestigation() {
  return (
    <section aria-labelledby="certificate-review" className="border-l-2 border-[var(--accent-terra)] bg-fill p-5 md:p-7">
      <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Source investigation · 03</p>
      <h3 id="certificate-review" tabIndex={-1} className="mt-2 scroll-mt-24 text-2xl font-semibold">Is that a lot number?</h3>
      <p className="mt-3 max-w-2xl leading-relaxed">
        ABSIM’s September 21, 2026 guide asks readers to compare the batch number on a report with the product listing.
        On December 31 we examined indexed copies of the guide and two listings. Both listings label these identifiers as stock keeping units (SKUs).
      </p>
      <dl className="my-5 grid gap-5 border-y border-hairline py-5 text-sm sm:grid-cols-2">
        <div><dt>Sermorelin · 10 mg</dt><dd className="mt-1 font-mono text-lg font-semibold">SER10<span className="underline decoration-2 underline-offset-4">20260423-01</span></dd></div>
        <div><dt>Tesamorelin · 10 mg</dt><dd className="mt-1 font-mono text-lg font-semibold">TESA10<span className="underline decoration-2 underline-offset-4">20260423-01</span></dd></div>
      </dl>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-medium text-accent">Compare the underlined digits</summary>
        <p className="my-3 max-w-2xl text-sm leading-relaxed">
          The suffix 20260423-01 appears on two different products. A shared suffix alone establishes neither a common lot nor a test date.
          To link a vial to a test, look for an explicit lot field on both the label and a dated report identifying the same compound and issuing lab.
        </p>
      </details>
      <p className="max-w-2xl text-sm text-ink-muted">
        The live Sermorelin page required an age and purchase-purpose declaration. We stopped there.
        We could not inspect a matching certificate for either listing. Its availability remains unresolved.
      </p>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <a className={link} rel="noopener" href={guide}>ABSIM’s guide ↗</a>
        <a className={link} rel="noopener" href={sermorelin}>Sermorelin listing ↗</a>
        <a className={link} rel="noopener" href={tesamorelin}>Tesamorelin listing ↗</a>
      </div>
    </section>
  )
}

function Investigation() {
  return (
    <section aria-labelledby="certificate-review" className="border-l-2 border-[var(--accent-terra)] bg-fill p-5 md:p-7">
      <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Certificate investigation · 01</p>
      <h3 id="certificate-review" tabIndex={-1} className="mt-2 scroll-mt-24 text-2xl font-semibold">Which lot does 99.44% describe?</h3>
      <p className="mt-3 max-w-2xl leading-relaxed">
        The certificate gives a precise purity result for an Ara-290 sample. The missing link is the production lot.
        Can you find the same identifier on the report and the photographed vial?
      </p>
      <dl className="my-5 grid gap-4 border-y border-hairline py-5 text-sm leading-relaxed sm:grid-cols-2">
        <div><dt className="font-semibold">Document</dt><dd>SafeCert Certified Labs · COA 2502210002. The supplier-hosted copy names BioLongevity Labs as the client.</dd></div>
        <div><dt className="font-semibold">Dates</dt><dd>Received February 21, 2025. Reported February 22, 2025. AmericanPeptide reviewed the PDF on December 31, 2026.</dd></div>
        <div><dt className="font-semibold">Reported analysis</dt><dd>The report identifies Ara-290 and lists 99.44% purity. It describes HPLC with UV detection and mass spectrometry.</dd></div>
        <div><dt className="font-semibold">Quantity</dt><dd>The specification lists 15 mg. We found no separate measured mass in the result column. Purity alone cannot establish vial content.</dd></div>
      </dl>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-medium text-accent">Trace the number on page 1</summary>
        <p className="my-3 max-w-2xl text-sm leading-relaxed">
          The accession field and the footer both show 2502210002. They refer to the same report.
          We could not identify a corresponding production lot in the two vial photographs.
          The FAQ names AV Analytics today and explains that earlier reports came from other labs.
          This historical PDF cannot establish who tested a current batch.
        </p>
      </details>
      <p className="max-w-2xl text-sm text-ink-muted">We did not authenticate the PDF with SafeCert, retest the material or verify a current lot. This review adds no points.</p>
      <div className="mt-2 flex flex-wrap gap-x-6">
        <a href={pdf} rel="noopener" className={link}>Read the supplier-hosted PDF ↗</a>
        <a href={bio} rel="noopener" className={link}>Lab history ↗</a>
        <Link href="/catalog/ara-290" className={link}>Ara-290 record →</Link>
      </div>
    </section>
  )
}

export function hasTrail(id: string) {
  return Object.hasOwn(trails, id)
}

export default function PaperTrail({ id }: { id: string }) {
  if (!hasTrail(id)) return null
  const { steps, missing } = trails[id]
  return (
    <section aria-labelledby="paper-trail" className="space-y-5 border-t-2 border-[var(--atlantic-tide)] pt-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Source review · <time dateTime={date}>{date}</time></p>
        <h2 id="paper-trail" tabIndex={-1} className="mt-2 scroll-mt-24 text-3xl font-semibold">The Paper Trail</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Open each step to inspect the evidence. Documented means we saw the cited item. Supplier-stated marks a claim.
          Unresolved means the records we reviewed could not answer the question.
        </p>
      </div>
      <ol className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map(([label, status, finding, source], i) => (
          <li key={label} className="rounded-lg border border-hairline bg-surface px-4">
            <details>
              <summary className="cursor-pointer py-4 font-medium marker:text-accent">
                <span className="mr-2 font-mono text-xs text-ink-subtle">0{i + 1}</span>{label}
                <span className="mt-2 block text-sm text-ink-muted">
                  <span aria-hidden className={`mr-2 inline-block size-2 rounded-full ${status === 'Documented' ? 'bg-[var(--atlantic-tide)]' : status === 'Supplier-stated' ? 'bg-[var(--accent-terra)]' : 'border border-ink-subtle'}`} />
                  {status}
                </span>
              </summary>
              <p className="text-sm leading-relaxed">{finding}</p>
              <a href={source} className={link} rel="noopener">{id === 'absim-peptides' && source !== guide && source !== sermorelin ? 'Attempted source' : 'View source'}<span className="sr-only"> for {label}</span> ↗</a>
            </details>
          </li>
        ))}
      </ol>
      {id === 'biolongevity-labs' && <Investigation />}
      {id === 'paramount-peptides' && <ParamountInvestigation />}
      {id === 'absim-peptides' && <AbsimInvestigation />}
      <div className="max-w-2xl">
        <h3 className="text-xl font-semibold">What remains unknown</h3>
        <p className="mt-2 leading-relaxed text-ink-muted">{missing}</p>
        <Link className={link} href="/vendors#field-guide">Practice with the Vendor Field Guide →</Link>
      </div>
    </section>
  )
}
