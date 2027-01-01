import Link from 'next/link'

const pdf = 'https://cms.biolongevitylabs.com/wp-content/uploads/2025/02/biol2502210002ARA290-1.pdf'
const bio = 'https://biolongevitylabs.com/faqs'
const paramount = 'https://paramount-online.com/'
const absim = 'https://absimpeptides.com/'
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
      ['Testing lab', 'Supplier-stated', 'Paramount describes outside testing. The statement reviewed does not identify the laboratory for a specific sample.', paramount],
      ['Certificate', 'Documented', 'The public lookup accepts a product name or lot number. We inspected the lookup interface only.', paramount + 'coa/'],
      ['Lot match', 'Unresolved', 'No submitted sample or vial label was available to compare with a report in this review.', paramount + 'coa/'],
      ['Distribution', 'Unresolved', 'The policy describes US shipping and allows carrier changes. It does not identify the dispatch site for a particular unit.', paramount + 'shipping-policy/'],
      ['Storefront', 'Documented', 'The Paramount Peptides lookup link redirected to paramount-online.com during review. A redirect alone cannot establish legal ownership.', 'https://paramountpeptides.com/coa/'],
    ],
    missing: 'Who tested the sample, and where did it ship from? Look for a lab-issued report with a matching lot and a dispatch record tied to that shipment.',
  },
  'absim-peptides': {
    steps: [
      ['Manufacturer', 'Unresolved', 'The earlier review recorded a manufacturing standards claim. It did not establish a facility for any lot.', absim + 'faq/'],
      ['Testing lab', 'Unresolved', 'The existing record names no independent testing laboratory. We could not recheck the FAQ.', absim + 'faq/'],
      ['Certificate', 'Supplier-stated', 'The December 16 record describes certificates on product listings. We could not confirm current availability.', absim],
      ['Lot match', 'Unresolved', 'We had no accessible report and matching sample label to compare.', absim],
      ['Distribution', 'Unresolved', 'The earlier record lists US delivery. The point of dispatch remains unknown in this review.', absim + 'shipping-policy/'],
      ['Storefront', 'Unresolved', 'The December 16 check recorded an HTTP 403 response. Our latest attempt also could not retrieve the homepage. This says nothing about access for other visitors.', absim],
    ],
    missing: 'Which records are available today? A dated product listing, an accessible report naming the lab and a matching lot label would let us revisit the earlier claims.',
  },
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
              <a href={source} className={link} rel="noopener">{id === 'absim-peptides' ? 'Attempted source' : 'View source'}<span className="sr-only"> for {label}</span> ↗</a>
            </details>
          </li>
        ))}
      </ol>
      {id === 'biolongevity-labs' && <Investigation />}
      <div className="max-w-2xl">
        <h3 className="text-xl font-semibold">What remains unknown</h3>
        <p className="mt-2 leading-relaxed text-ink-muted">{missing}</p>
        <Link className={link} href="/vendors#field-guide">Practice with the Vendor Field Guide →</Link>
      </div>
    </section>
  )
}
