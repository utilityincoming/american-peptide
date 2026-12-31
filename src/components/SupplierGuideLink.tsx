'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import Link from './HoverPrefetchLink'

export default function SupplierGuideLink({ children, className }: {
  children: ReactNode
  className: string
}) {
  const pathname = usePathname()
  // A fragment jump keeps the selected pair, filter and open dossiers intact.
  if (pathname === '/us-peptides') {
    return <a href="#vendor-comparison" className={className}>{children}</a>
  }
  return <Link href="/us-peptides" className={className}>{children}</Link>
}
