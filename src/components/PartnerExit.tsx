import Link from 'next/link'
import { IS_APP_BUILD } from '@/lib/platform'
import { getVendor, vendorHref } from '@/lib/vendors'

export default function PartnerExit({ slug, compoundName }: { slug?: string; compoundName?: string }) {
  if (IS_APP_BUILD) return null

  const bll = getVendor('biolongevity-labs')
  return (
    <footer className="mt-8 space-y-3 border-t border-hairline pt-4 text-sm text-ink">
      {slug && bll?.affiliate?.active && bll.affiliate.productUrls?.[slug] && (
        <section aria-label="Referral partner">
          <p className="font-semibold">Referral partner · {bll.name} (BLL)</p>
          <p>Use code <strong>{bll.affiliate.code}</strong> at checkout. American Peptide may earn a commission through this link.</p>
          <a className="underline" href={vendorHref(bll, slug)} rel="sponsored nofollow">
            View {bll.affiliate.productLabels?.[slug] ?? compoundName ?? 'product'} at {bll.name}
          </a>
        </section>
      )}
      <nav aria-label="Research next steps" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link className="underline" href="/tools/coa-decoder">Check a certificate of analysis</Link>
        <Link className="underline" href={slug ? '/buy?compound=' + slug : '/buy'}>Partner resources and recent compounds</Link>
      </nav>
    </footer>
  )
}
