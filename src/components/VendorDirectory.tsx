import Link from 'next/link'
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

/** Compare table and per-vendor blocks shared by /vendors and /us-peptides. */
export default function VendorDirectory({ vendors }: { vendors: Vendor[] }) {
  return (
    <>
      <section className="mb-8">
        <h2 id="vendor-comparison" className="mb-2 text-xl font-semibold">
          Compare vendors
        </h2>
        <p className="mb-4 text-sm leading-relaxed text-ink-subtle">
          Coverage counts public catalog entries with a source card. A match does not guarantee stock.
        </p>
        {vendors.some(isAffiliate) && <AffiliateDisclosure className="mb-4" />}
        <div className="max-w-full overflow-x-auto rounded-xl border border-hairline" tabIndex={0} role="region" aria-labelledby="vendor-comparison">
          <table aria-labelledby="vendor-comparison" className="w-full min-w-[46rem] text-left text-xs leading-relaxed">
            <colgroup>
              <col />
              <col />
              <col />
              <col />
              <col />
              <col className="w-[220px]" />
              <col />
            </colgroup>
            <thead className="bg-fill text-ink-subtle">
              <tr>
                {['Vendor', 'Score', 'Independent testing', 'Batch COAs', 'Catalog entries', 'Shipping', 'COA lookup'].map((label) => (
                  <th key={label} scope="col" className="p-3 font-medium">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vendors.map((v) => {
                const shipping = shippingLabel(v)
                return (
                  <tr key={v.id} className="border-t border-hairline align-top">
                    <th scope="row" className="p-3 font-semibold">
                      <Link href={`/vendors/${v.id}`} className="text-accent hover:underline">
                        {v.name}
                      </Link>
                      <a
                        href={vendorHref(v)}
                        target="_blank"
                        rel={vendorRel(v)}
                        className="mt-1 block text-xs font-medium text-accent underline underline-offset-2"
                      >
                        Visit
                      </a>
                    </th>
                    <td className="p-3 tabular-nums">
                      {trustScore(v)}/100
                      {certificateCaveat(v) && (
                        <span className="block text-ink-muted">{certificateCaveat(v)}</span>
                      )}
                    </td>
                    <td className="p-3">{signalEvidence(v, 'thirdPartyTested')}</td>
                    <td className="p-3">
                      {v.trust.coaOnFile ? signalEvidence(v, 'perBatchTesting') : 'Undocumented'}
                    </td>
                    <td className="p-3 tabular-nums">{catalogEntries(v)}</td>
                    <td className="w-[220px] max-w-[220px] p-3">
                      <span className="block max-w-[220px] truncate" title={shipping}>{shipping}</span>
                    </td>
                    <td className="p-3">{COA_LOOKUP[v.id] ?? '[COA lookup]'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Vendor testing, coverage and COA access</h2>
        <div className="space-y-8">
          {vendors.map((v) => {
            const tier = VENDOR_TIERS.find((t) => t.id === vendorTier(v))
            return (
              <article key={v.id}>
                <p className="text-sm font-semibold text-ink">
                  {[`${trustScore(v)}/100`, certificateCaveat(v), v.name, tier?.label].filter(Boolean).join(' · ')}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink-subtle">
                  {EDITORIAL_BODIES[v.id] ?? '[editorial body]'}
                </p>
                <p className="mt-2">
                  <Link href={`/vendors/${v.id}`} className="text-sm font-medium text-accent underline underline-offset-2">
                    Read review →
                  </Link>
                </p>
                <VendorOutbound vendor={v} className="mt-4" />
              </article>
            )
          })}
        </div>
      </section>
      {vendors.some(isAffiliate) && <AffiliateDisclosure className="mt-6" />}
    </>
  )
}
