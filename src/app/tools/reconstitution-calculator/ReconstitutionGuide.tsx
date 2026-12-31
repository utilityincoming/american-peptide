// Server-rendered worked examples shown inside the calculator page. Every figure
// is computed here from vial mass and volume, so the text cannot drift from the math.
import type { ReactNode } from 'react'

const FDA_DOSING_ERRORS =
  'https://www.fda.gov/drugs/human-drug-compounding/fda-alerts-health-care-providers-compounders-and-patients-dosing-errors-associated-compounded'

const VIALS_MG = [5, 10, 15]
const VOLUMES_ML = [1, 2, 3]

/** mg/mL, to two decimals at most. */
export function concentration(vialMg: number, waterMl: number): string {
  return String(Number((vialMg / waterMl).toFixed(2)))
}

/** Volume of stock and of diluent for C1 × V1 = C2 × V2. */
export function dilution(stock: number, target: number, finalMl: number) {
  const stockMl = Number(((target * finalMl) / stock).toFixed(4))
  return { stockMl, diluentMl: Number((finalMl - stockMl).toFixed(4)) }
}

const EXAMPLE = { stock: 5, target: 1, finalMl: 1 }

export default function ReconstitutionGuide() {
  const example = dilution(EXAMPLE.stock, EXAMPLE.target, EXAMPLE.finalMl)
  return (
    <>
      <Section id="semaglutide" title="Semaglutide reconstitution">
        <p>
          The math for semaglutide is the same as for any powdered peptide: divide the amount in the vial by the volume
          you add. A 10 mg vial mixed with 2 mL gives {concentration(10, 2)} mg/mL, so each unit on a U-100 syringe holds
          0.05 mg.
        </p>
        <div className="overflow-x-auto rounded-xl border border-hairline" tabIndex={0} role="region" aria-label="Semaglutide concentration table">
          <table className="w-full min-w-[320px] text-sm">
            <caption className="px-3 py-2.5 text-left text-xs text-ink-muted">Semaglutide concentration in mg/mL</caption>
            <thead>
              <tr className="border-t border-hairline">
                <th scope="col" className="px-3 py-2.5 text-left font-medium text-ink-muted">Vial</th>
                {VOLUMES_ML.map((ml) => (
                  <th key={ml} scope="col" className="px-3 py-2.5 text-right font-medium text-ink-muted">{ml} mL</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VIALS_MG.map((mg) => (
                <tr key={mg} className="border-t border-hairline">
                  <th scope="row" className="px-3 py-2.5 text-left font-normal text-ink">{mg} mg</th>
                  {VOLUMES_ML.map((ml) => (
                    <td key={ml} className="px-3 py-2.5 text-right tabular-nums text-ink">{concentration(mg, ml)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <a className="text-accent underline underline-offset-4" href="/tools/reconstitution-calculator?compound=semaglutide&vial=10&water=2">
            Load a 10 mg semaglutide vial in the calculator
          </a>
        </p>
        <div className="rounded-xl border border-hairline-strong bg-fill p-4">
          <p className="font-medium text-ink">If you were prescribed semaglutide</p>
          <p className="mt-1">
            Don’t use this page to work out a dose. Approved semaglutide injections come ready-mixed in pens and are never
            reconstituted. FDA has received{' '}
            <a className="text-accent underline underline-offset-4" href={FDA_DOSING_ERRORS}>
              reports of dosing errors with compounded semaglutide
            </a>
            . Some people needed hospital care. FDA says confusion between milligrams, milliliters and syringe “units” may
            have played a part. Ask the pharmacy that filled your prescription how to measure your dose.
          </p>
        </div>
      </Section>

      <Section id="bacteriostatic-water" title="How much bacteriostatic water to add">
        <p>
          Start from the concentration you want. Divide the milligrams in the vial by the target concentration in mg/mL,
          and the answer is the volume in milliliters.
        </p>
        <Formula>water (mL) = peptide (mg) ÷ target concentration (mg/mL)</Formula>
        <p>
          For example, 10 mg at 5 mg/mL needs {10 / 5} mL, and 5 mg at 2 mg/mL needs {5 / 2} mL. The volume changes the
          concentration, never the amount of peptide in the vial.
        </p>
      </Section>

      <Section id="dilution" title="Diluting a peptide solution">
        <p>To weaken a solution you have already mixed, use the dilution equation:</p>
        <Formula>C₁ × V₁ = C₂ × V₂</Formula>
        <p>
          C₁ is the concentration you have, V₁ is how much of it to use, C₂ is the concentration you want and V₂ is the
          final volume. To make {EXAMPLE.finalMl} mL at {EXAMPLE.target} mg/mL from a {EXAMPLE.stock} mg/mL stock, take{' '}
          {example.stockMl} mL of stock and add {example.diluentMl} mL of diluent.
        </p>
      </Section>
    </>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-10 reference-card">
      <h2 id={id} className="mb-4 scroll-mt-24 font-serif text-xl font-semibold">{title}</h2>
      <div className="space-y-4 text-sm leading-relaxed text-ink-muted">{children}</div>
    </section>
  )
}

function Formula({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-hairline bg-fill px-4 py-3 font-scientific text-ink">{children}</p>
}
