import Link from 'next/link'
import { IS_APP_BUILD } from '@/lib/platform'

export default function PartnerExit() {
  if (IS_APP_BUILD) return null

  return (
    <footer className="mt-8 space-y-3 border-t border-hairline pt-4 text-sm text-ink">
      <nav aria-label="Research next steps" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link className="underline" href="/tools/coa-decoder">Check a certificate of analysis</Link>
      </nav>
    </footer>
  )
}
