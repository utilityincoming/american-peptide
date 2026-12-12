import type { Metadata } from 'next'
import Bench from './Bench'
import styles from '../utility.module.css'
export const metadata: Metadata = {
  title: 'Merchant & Policy Readiness Bench',
  description:
    'Audit storefront snapshots for research claims, disclosures, and lot documentation. Export a dated report.',
  alternates: { canonical: 'https://americanpeptide.com/tools/merchant-policy-readiness-bench' },
}
export default function Page() {
  return (
    <div className={styles.tool}>
      <header>
        <small>American Peptide / Analysis tools</small>
        <h1>Merchant & Policy Readiness Bench</h1>
        <p>
          Audit storefront snapshots for research claims, disclosures, and lot documentation. Export a
          dated report.
        </p>
      </header>
      <Bench />
    </div>
  )
}
