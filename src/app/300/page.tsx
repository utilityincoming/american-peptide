import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { DESIGN_LAB, PEPTIDE_FORGE } from '@/lib/page-meta'
import { classifyResidue, residueClasses } from '@/lib/sequence-visualizer'

export const metadata: Metadata = {
  title: 'Reading a Peptide',
  robots: { index: false, follow: false },
}

const example = 'ASDKP'

export default function PeptideFieldManual() {
  return (
    <main className="site-shell bg-linear-to-b from-fill to-surface text-ink">
      <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-20">
        <header className="mb-10 border-b border-hairline pb-8">
          <p className="mb-3 font-scientific text-sm text-accent">Field manual</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Reading a Peptide</h1>
        </header>

        <div className="space-y-8">
          <section className="bench-panel p-5 sm:p-8">
            <h2 className="mb-3 text-2xl font-semibold tracking-tight">Strength is a sequence</h2>
            <p className="max-w-prose leading-relaxed text-ink-muted">
              A phalanx holds when each position holds. A peptide follows a similar principle.
              Each letter marks one amino acid residue, and its position matters. Remove or swap
              a residue and the chain may fold, bind, or function differently.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2" role="img" aria-label="Example sequence A S D K P, read from N terminus to C terminus">
              <span className="font-scientific text-xs text-ink-muted" aria-hidden="true">N →</span>
              {Array.from(example).map((code) => (
                <span key={code} className="residue-key" data-residue={classifyResidue(code)} aria-hidden="true">
                  {code}
                </span>
              ))}
              <span className="font-scientific text-xs text-ink-muted" aria-hidden="true">→ C</span>
            </div>
            <p className="mt-3 text-sm text-ink-muted">Read a linear sequence from the N terminus to the C terminus.</p>
          </section>

          <section>
            <h2 className="mb-3 text-2xl font-semibold tracking-tight">Residue classes</h2>
            <p className="mb-4 max-w-prose leading-relaxed text-ink-muted">
              Use the legend to spot patterns in the side chains. Acidic and basic residues can
              gain or lose charge as pH changes.
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {Object.entries(residueClasses).filter(([, group]) => group.codes).map(([category, group]) => (
                <li key={category} data-residue={category}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-hairline bg-fill px-3 py-2 text-sm">
                  <span className="residue-mark font-scientific" aria-hidden="true">{group.mark}</span>
                  <span>{group.label}</span>
                  <span className="font-scientific text-xs text-ink-muted">{group.codes}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="bench-panel p-5">
              <h2 className="mb-3 text-xl font-semibold">Know your line</h2>
              <p className="mb-4 text-sm leading-relaxed text-ink-muted">
                Mass tells you how heavy the chain is. Net charge adds up contributions from
                ionizable side chains and termini. Change the pH and that balance can shift.
              </p>
              <Link href={DESIGN_LAB.href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                Explore mass and charge in {DESIGN_LAB.label} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </section>
            <section className="bench-panel p-5">
              <h2 className="mb-3 text-xl font-semibold">Earn it one residue at a time</h2>
              <p className="mb-4 text-sm leading-relaxed text-ink-muted">
                Think of the agoge as practice. Build a short sequence, change one position,
                and predict what will happen to its calculated properties. Check your prediction, then repeat.
              </p>
              <Link href={PEPTIDE_FORGE.href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                Practice in {PEPTIDE_FORGE.label} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </section>
          </div>
        </div>
      </article>
    </main>
  )
}
