import Link from 'next/link'
import styles from './VendorDirectory.module.css'
import AffiliateDisclosure from '@/components/AffiliateDisclosure'
import VendorOutbound from '@/components/VendorOutbound'
import { LISTED_PEPTIDES } from '@/lib/peptides'
import { COA_LOOKUP, EDITORIAL_BODIES } from '@/lib/vendor-editorial'
import {
  certificateCaveat,
  getVendorsForPeptide,
  isAffiliate,
  shipsToLabel,
  signalEvidence,
  trustScore,
  vendorHref,
  vendorRel,
  vendorTier,
  VENDOR_TIERS,
  type Vendor,
} from '@/lib/vendors'

function catalogEntries(v: Vendor): number {
  return LISTED_PEPTIDES.filter((p) => getVendorsForPeptide(p.slug).includes(v)).length
}

export function shippingLabel(v: Vendor): string {
  return v.shippingRestrictions || shipsToLabel(v) || 'Undocumented'
}

const columns = ['Vendor', 'Score', 'Independent testing', 'Batch COAs', 'Catalog matches', 'Shipping', 'COA lookup']

/** One table in reading order. On small screens each row becomes a labeled record. */
export default function VendorDirectory({ vendors }: { vendors: Vendor[] }) {
  return (
    <>
      <section className="mb-12">
        <h2 id="vendor-comparison" className="scroll-mt-24 text-2xl font-semibold tracking-tight">Compare vendors</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Vendors appear in order of transparency score. Catalog matches count entries in our
          reference associated with a supplier. They do not indicate stock.
        </p>
        {vendors.some(isAffiliate) && <AffiliateDisclosure directory className="my-5 max-w-3xl" />}
        <table aria-labelledby="vendor-comparison" className={styles.directory}>
          <thead>
            <tr>
              {columns.map(label => <th key={label} scope="col">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {vendors.map(v => {
              const caveat = certificateCaveat(v)
              const values = [
                signalEvidence(v, 'thirdPartyTested'),
                v.trust.coaOnFile ? signalEvidence(v, 'perBatchTesting') : 'Undocumented',
                catalogEntries(v),
                shippingLabel(v),
                COA_LOOKUP[v.id] ?? 'Undocumented',
              ]
              return (
                <tr key={v.id}>
                  <th scope="row">
                    <Link className={styles.name} href={`/vendors/${v.id}`}>{v.name}</Link>
                    <a href={vendorHref(v)} target="_blank" rel={vendorRel(v)}
                      aria-label={`Visit ${v.name} (opens in a new tab)`} className={styles.visit}>
                      Visit
                    </a>
                  </th>
                  <td>
                    <span aria-hidden className={styles.label}>{columns[1]}</span>
                    <div>
                      <strong className="text-xl tabular-nums">{trustScore(v)}</strong>/100
                      {caveat && <span className={styles.caveat}>{caveat}</span>}
                    </div>
                  </td>
                  {values.map((value, i) => (
                    <td key={columns[i + 2]}>
                      <span aria-hidden className={styles.label}>{columns[i + 2]}</span>
                      <span>{value}</span>
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold tracking-tight">Vendor testing, coverage and COA access</h2>
        {vendors.map(v => {
          const tier = VENDOR_TIERS.find(t => t.id === vendorTier(v))
          return (
            <article key={v.id} className="grid items-start gap-5 border-t border-hairline py-7 lg:grid-cols-[3fr_2fr] lg:gap-10">
              <div>
                <h3 className="text-2xl font-semibold tracking-tight">{v.name}</h3>
                <p className="mt-2 text-sm font-medium">
                  {[`${trustScore(v)}/100`, certificateCaveat(v), tier?.label].filter(Boolean).join(' · ')}
                </p>
                {v.sourceReview && (
                  <p className="mt-1 text-sm text-ink-subtle">
                    Source reviewed <time dateTime={v.sourceReview.checkedAt}>{v.sourceReview.checkedAt}</time>
                  </p>
                )}
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{EDITORIAL_BODIES[v.id] ?? v.blurb}</p>
                <div className="mt-2 flex flex-wrap gap-x-6 text-sm font-medium text-accent underline-offset-4">
                  <Link href={`/vendors/${v.id}`} className="inline-flex min-h-11 items-center underline">
                    Read review →<span className="sr-only"> for {v.name}</span>
                  </Link>
                  <a href={`/us-peptides#score-${v.id}`} className="inline-flex min-h-11 items-center underline">
                    Explain score<span className="sr-only"> for {v.name}</span>
                  </a>
                </div>
              </div>
              <VendorOutbound vendor={v} />
            </article>
          )
        })}
      </section>
    </>
  )
}
