import Link from 'next/link'
import { IS_APP_BUILD } from '@/lib/platform'

export default function PartnerExit({ slug }: { slug?: string }) {
  return IS_APP_BUILD ? null : <nav aria-label="Research next steps" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-hairline pt-4 text-sm text-ink">
    <Link className="underline" href="/tools/coa-decoder">Check a certificate of analysis</Link>
    <Link className="underline" href={slug ? '/buy?compound=' + slug : '/buy'}>Partner resources and recent compounds</Link>
  </nav>
}
