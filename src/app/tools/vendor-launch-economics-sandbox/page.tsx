import type { Metadata } from 'next'
import { Suspense } from 'react'
import Sandbox from './Sandbox'
import styles from '../utility.module.css'
export const metadata: Metadata = {
  title: 'Vendor & Launch Economics Sandbox',
  description:
    'Compare wholesale and turnkey launch costs, inventory, rolling reserves, and twelve months of projected cash flow.',
  alternates: { canonical: 'https://americanpeptide.com/tools/vendor-launch-economics-sandbox' },
}
export default function Page() {
  return (
    <div className={styles.tool}>
      <header>
        <small>American Peptide / Analysis tools</small>
        <h1>Vendor & Launch Economics Sandbox</h1>
        <p>
          Compare wholesale and turnkey launch costs, inventory, rolling reserves, and twelve months of
          projected cash flow.
        </p>
      </header>
      <Suspense fallback={<p>Loading scenario…</p>}>
        <Sandbox />
      </Suspense>
    </div>
  )
}
