'use client'

import Link from 'next/link'
import { useState } from 'react'

const roles = [
  ['Storefront', 'Sold by · Counter A', 'The receipt identifies the seller. It says nothing about the factory.'],
  ['Dispatch label', 'Sent from · Depot B', 'This is the dispatch point. The vial could have arrived here from elsewhere.'],
  ['Test report', 'Analyzed by · Lab C', 'The lab reports on a submitted sample. Its name does not identify the producer.'],
  ['Batch sheet', 'Produced by · —', 'The manufacturer is unresolved. Look for a production record that names the facility and matches this lot.'],
]

const checks = [
  ['Lot', 'L-81', 'L-18', 'The digits are reversed. The report cannot be tied to this lot as written.'],
  ['Timeline', 'Received 12 May', 'Tested 10 May', 'The reported test predates receipt at the same lab. Ask for a corrected timeline.'],
  ['Sample', 'A + B', 'A only', 'The report covers one component. It leaves B unaddressed.'],
  ['Laboratory', 'Lab C', 'Signed by Lab D', 'The lab names differ. A subcontract or a clerical error might explain it. Neither is documented here.'],
  ['Result', '99% purity', 'Identity match', 'An identity result does not supply a purity percentage. The numerical claim needs its own result.'],
]

const trigger = 'min-h-12 cursor-pointer py-4 font-medium text-accent'
const link = 'inline-flex min-h-11 items-center text-accent underline underline-offset-4'

export default function VendorFieldGuide() {
  const [guess, setGuess] = useState<number | null>(null)
  return (
    <section aria-labelledby="field-guide" className="mt-12 border-t-2 border-[var(--atlantic-tide)] pt-7">
      <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Reading supplier records · 01–03</p>
      <h2 id="field-guide" className="mt-2 scroll-mt-24 text-3xl font-semibold tracking-tight md:text-4xl">The Vendor Field Guide</h2>
      <p className="my-4 max-w-2xl leading-relaxed text-ink-muted">
        Start with three labels. Follow a vial through the paperwork. Then find five discrepancies in a lab report.
        The last two exercises use fictional records unrelated to the suppliers reviewed here.
      </p>
      <div className="divide-y divide-hairline border-y border-hairline">
        <details>
          <summary className={trigger}>01 · Three labels. How many products?</summary>
          <ol className="grid gap-3 sm:grid-cols-3">
            {['Mod GRF 1-29', 'CJC-1295 (no DAC)', 'CJC-1295 (no DAC) + Ipamorelin'].map((label, i) => (
              <li key={label} className="border-l-2 border-[var(--atlantic-tide)] bg-fill p-4">
                <span className="mb-2 block font-mono text-xs text-ink-subtle">LABEL 0{i + 1}</span>
                <strong>{label}</strong>
              </li>
            ))}
          </ol>
          <fieldset className="mt-5">
            <legend className="mb-2 font-medium">How many distinct AmericanPeptide catalog entries do these labels represent?</legend>
            {[1, 2, 3].map(n => (
              <button key={n} type="button" aria-pressed={guess === n} onClick={() => setGuess(n)}
                className="mr-2 min-h-11 min-w-11 rounded-lg border border-hairline-strong aria-pressed:border-accent aria-pressed:bg-fill-strong">
                {n}
              </button>
            ))}
            <button type="button" className={link} onClick={() => setGuess(null)}>Reset answer</button>
          </fieldset>
          <p role="status" className="my-4 max-w-2xl leading-relaxed">
            {guess !== null && <><strong>{guess === 2 ? 'Exactly. Two entries.' : 'Two entries.'}</strong> The first two names share one record.
              The plus sign on the third label adds a second compound, ipamorelin. A catalog match alone cannot establish what a vial contains.</>}
          </p>
          {guess !== null && (
            <div className="mb-3 flex flex-wrap gap-x-5">
              <Link className={link} href="/catalog/cjc-1295-no-dac">Check the aliases →</Link>
              <Link className={link} href="/catalog/cjc-1295-ipamorelin">See the blend →</Link>
            </div>
          )}
        </details>
        <details>
          <summary className={trigger}>02 · Who made this vial?</summary>
          <p className="mb-4 text-sm text-ink-muted">Fictional shipment · Lot L-81. Open each document to see which role it establishes.</p>
          <ol className="mb-6 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map(([document, line, meaning]) => (
              <li key={document} className="border-t-2 border-[var(--atlantic-tide)] bg-fill px-4">
                <details>
                  <summary className={trigger}>{document}<span className="mt-2 block text-sm text-ink">{line}</span></summary>
                  <p className="pb-4 text-sm leading-relaxed">{meaning}</p>
                </details>
              </li>
            ))}
          </ol>
        </details>
        <details>
          <summary className={trigger}>03 · The Certificate Detective</summary>
          <p className="mb-4 max-w-2xl text-sm text-ink-muted">
            Fictional case · Compare the submission file on the left with the lab report on the right.
            Open each row to check your reading. A discrepancy calls for clarification before drawing a conclusion.
          </p>
          <div className="grid grid-cols-2 gap-3 border-t-2 border-[var(--accent-terra)] bg-fill p-3 text-sm font-semibold">
            <span>Submission file</span><span>Report excerpt</span>
          </div>
          {checks.map(([label, left, right, explanation]) => (
            <details key={label} className="border-b border-hairline px-3">
              <summary className={trigger}>{label}
                <span className="mt-1 grid grid-cols-2 gap-3 text-sm font-normal text-ink">
                  <span><span className="sr-only">File · </span>{left}</span>
                  <span><span className="sr-only">Report · </span>{right}</span>
                </span>
              </summary>
              <p className="mb-4 max-w-2xl border-l-2 border-[var(--accent-terra)] pl-3 text-sm leading-relaxed">{explanation}</p>
            </details>
          ))}
          <Link href="/tools/coa-decoder" className={link}>Open the COA Decoder →</Link>
        </details>
      </div>
    </section>
  )
}
