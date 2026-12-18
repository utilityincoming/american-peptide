import { ArrowUpRight } from 'lucide-react'
import type { Vendor } from '@/lib/vendors'

/**
 * The editorial outbound block for a vendor: a leaving-the-site note, a plain
 * link to the vendor's own site, and a link to check their COA. Shared by the
 * vendor profile (/vendors/{id}) and each row of /sources/{slug}. Links are
 * plain editorial — the vendor's public homepage, rel="noopener" only.
 */
export default function VendorOutbound({ vendor, className }: { vendor: Vendor; className?: string }) {
  const href = vendor.url
  return (
    <section className={`rounded-2xl border border-hairline bg-fill p-6 text-center${className ? ` ${className}` : ''}`}>
      <p className="mx-auto mb-4 max-w-md text-xs leading-relaxed text-ink-subtle">
        This link leaves AmericanPeptide for the supplier&rsquo;s own site. Always
        request and match the third-party COA for your specific lot before any use.
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#7EE0B5] px-5 py-2.5 text-sm font-semibold text-[#0E1512] transition-opacity hover:opacity-90"
      >
        Visit {vendor.name} ↗
        <ArrowUpRight className="h-4 w-4" />
      </a>
      <p className="mt-4">
        <a href={href} target="_blank" rel="noopener" className="text-sm font-medium text-accent underline underline-offset-2">
          Check their COA page
        </a>
      </p>
    </section>
  )
}
