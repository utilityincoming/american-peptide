import { ArrowUpRight } from 'lucide-react'
import AffiliateDisclosure from '@/components/AffiliateDisclosure'
import { isAffiliate, vendorHref, vendorRel, type Vendor } from '@/lib/vendors'

/**
 * The outbound block for a vendor: a leaving-the-site note, a link to the
 * supplier and, when the vendor publishes one, a link to its certificate
 * lookup (vendor.coaUrl). Active affiliate links go through /go/<id>, carry
 * rel="sponsored nofollow", and show the FTC disclosure. Shared by the vendor
 * profile (/vendors/{id}), /sources/{slug} rows, and the scored directory.
 */
export default function VendorOutbound({ vendor, className }: { vendor: Vendor; className?: string }) {
  const href = vendorHref(vendor)
  const rel = vendorRel(vendor)
  const affiliate = isAffiliate(vendor)
  const coaHref = vendor.coaUrl && vendor.coaUrl !== vendor.url ? vendor.coaUrl : undefined
  return (
    <section className={`rounded-2xl border border-hairline bg-fill p-6 text-center${className ? ` ${className}` : ''}`}>
      <p className="mx-auto mb-4 max-w-md text-xs leading-relaxed text-ink-subtle">
        This link leaves AmericanPeptide for the supplier&rsquo;s own site. Always
        request and match the third-party COA for your specific lot before any use.
      </p>
      <a
        href={href}
        target="_blank"
        rel={rel}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#7EE0B5] px-5 py-2.5 text-sm font-semibold text-[#0E1512] transition-opacity hover:opacity-90"
      >
        Visit {vendor.name} ↗
        <ArrowUpRight className="h-4 w-4" />
      </a>
      {coaHref && (
        <p className="mt-4">
          <a href={coaHref} target="_blank" rel="noopener" className="text-sm font-medium text-accent underline underline-offset-2">
            Check their COA page
          </a>
        </p>
      )}
      {affiliate && <AffiliateDisclosure className="mx-auto mt-4 max-w-md text-left" />}
    </section>
  )
}
