import type { Faq } from '@/lib/faqs'

// Calculator-specific FAQ, single-sourced here so the visible accordion (in the
// client page) and the FAQPage JSON-LD (emitted server-side from layout.tsx)
// can never drift. Answers are plain text — the exact same strings feed the
// structured data — and stay accurate to what the tool on this page actually
// does. Question wording tracks real long-tail search intent (bacteriostatic
// water volume, insulin-syringe units, per-compound applicability).
export const RECON_FAQS: Faq[] = [
  {
    id: 'how-to-calculate',
    question: 'How do I calculate peptide reconstitution?',
    answer:
      'Divide the peptide in the vial (mg) by the liquid you add (mL). The result is the concentration in mg/mL. For example, 5 mg mixed with 2 mL gives 2.5 mg/mL, or 2,500 mcg/mL. To find the volume that holds a given amount, divide that amount by the concentration.',
  },
  {
    id: 'bac-water-amount',
    question: 'How much bacteriostatic water should I add to a peptide vial?',
    answer:
      'There is no single correct volume — the water you add sets the concentration, so you choose it to make your target dose easy to measure. More water spreads the peptide across more syringe units, so small doses land on readable tick marks; less water keeps the injection volume tiny. Enter your vial size and dose above to see the concentration and draw volume for any amount you try.',
  },
  {
    id: 'syringe-units',
    question: 'How many units is my peptide dose on an insulin syringe?',
    answer:
      'On a U-100 insulin syringe, "units" are hundredths of a milliliter — 100 units = 1 mL — not a measure of peptide mass. Your dose in units depends on the concentration: after reconstitution, the calculator converts your target dose in mcg to the exact units to draw and marks the fill on a U-100 barrel.',
  },
  {
    id: 'which-peptides',
    question:
      'Does this calculator work for semaglutide, tirzepatide, retatrutide, and BPC-157?',
    answer:
      'Yes. The math is the same for any lyophilized peptide supplied by vial weight — semaglutide, tirzepatide, retatrutide, BPC-157, TB-500, and the rest — because reconstitution is just peptide mass divided by the water you add. Enter the vial size in mg and your dose in mcg, and it handles the conversion.',
    cta: { label: 'Browse the peptide catalog', href: '/catalog' },
  },
  {
    id: 'semaglutide-10mg',
    question: 'How does the water volume change a 10 mg semaglutide vial?',
    answer:
      'Adding 1 mL gives 10 mg/mL, 2 mL gives 5 mg/mL and 3 mL gives about 3.33 mg/mL. The vial still holds 10 mg in every case. These are laboratory figures, not dosing instructions. Approved semaglutide injections come ready-mixed and are never reconstituted.',
  },
  {
    id: 'dilute',
    question: 'How do I dilute a peptide solution to a lower concentration?',
    answer:
      'Use C1 × V1 = C2 × V2. Multiply the concentration you want by the final volume, then divide by the concentration you have. That is the volume of stock to use, and diluent makes up the rest. For 1 mL at 1 mg/mL from a 5 mg/mL stock, use 0.2 mL of stock and 0.8 mL of diluent.',
  },
  {
    id: 'bac-vs-sterile-water',
    question:
      'What is the difference between bacteriostatic water and sterile water for reconstitution?',
    answer:
      'Bacteriostatic water contains about 0.9% benzyl alcohol, a preservative that suppresses bacterial growth in a vial that is entered more than once. Sterile water has no preservative and is intended for single use — once a vial is opened it offers no protection against contamination. For a multi-dose peptide vial that will be drawn from over time, bacteriostatic water is the volume this calculator assumes.',
  },
  {
    id: 'how-long-reconstituted-lasts',
    question: 'How long does a reconstituted peptide last in the refrigerator?',
    answer:
      'There is no single shelf life. It depends on the peptide, concentration, pH, diluent and temperature, so go by stability data for the exact product. Keep the solution at 2–8°C unless the product says otherwise, protect it from light and write the date on the vial. CDC cites a standard for discarding an opened multi-dose vial within 28 days unless the manufacturer gives another date. That limit is about contamination. It does not show that the peptide stays intact for 28 days. Dry powder generally lasts longer, which is why many peptides ship that way.',
  },
  {
    id: 'why-not-shake',
    question: 'Why should I swirl and not shake a peptide vial?',
    answer:
      'Peptides are fragile chains of amino acids, and the mechanical shear and foaming from vigorous shaking can denature or degrade them, lowering the amount of intact peptide you actually draw. Add the bacteriostatic water slowly against the inside glass wall rather than onto the powder, then let it dissolve on its own or swirl gently until the solution is clear.',
  },
  {
    id: 'dose-smaller-than-mark',
    question: 'What if my dose is smaller than the smallest mark on the syringe?',
    answer:
      'If a dose lands below one or two units it is hard to measure accurately, which makes each injection inconsistent. The fix is to reconstitute with more bacteriostatic water: a lower concentration spreads the same dose across more syringe units, moving it onto readable tick marks. Raise the water volume in the calculator above and watch the units-per-injection climb until the draw is easy to read.',
  },
  {
    id: 'can-you-freeze',
    question: 'Can reconstituted peptides be frozen?',
    answer:
      'The documented risk is repeated freezing and thawing: each cycle forms ice crystals that can damage the peptide. Laboratories that do freeze a solution split it into single-use portions first, so none is thawed twice. Folded proteins such as growth hormone are not frozen in solution at all, and their labels say so. Dry lyophilized powder is far less sensitive, which is why long-term storage is usually kept as powder.',
  },
]
