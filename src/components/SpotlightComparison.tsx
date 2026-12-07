import { Check, ChevronDown, Minus } from 'lucide-react'
import type { Vendor } from '@/lib/vendors'

// Featured-partner comparison block.
//
// Promotes the paid featured partner HONESTLY — by leading on the axes it
// genuinely wins (the diligence a trust checkbox can't carry: a known US
// operator, card-processor underwriting, real chargeback protection, a
// negotiated discount) set against a GENERIC "typical research vendor"
// baseline. It never claims a win the vendor's own data doesn't support:
// where the partner is only at parity or weaker (COA matched to your lot),
// the row says so.
//
// The de-emphasis rule, per the trust standard: promotion may reorder and
// quiet the FINE PRINT, but never hide it. The testing/COA standing stays
// visible as an honest comparison row (a static per-SKU COA shows as parity,
// not a win); the transactional caveats live in an accessible <details>
// expander — in the DOM, keyboard-reachable, announced by screen readers —
// not display:none. What we DON'T do is dress a static COA up as a safety
// alarm: a lot-matched certificate is a transparency nicety, not the fraud
// shield the market markets it as. The FTC disclosure is unaffected.

interface Row {
  label: string
  /** The partner's standing on this axis. */
  partner: string
  /** What a generic, un-vetted research vendor typically offers. */
  typical: string
  /** 'win' → partner advantage; 'parity' → no honest edge to claim. */
  kind: 'win' | 'parity'
}

// The comparison axes. Wins first (relationship / US ops / payment rails /
// buyer protection) — the substance of the spotlightNote — then the parity
// row that keeps the testing story honest. The reader-facing discount is
// carried by the offer banner in SourcingCard, so it is not duplicated here.
const BASE_ROWS: Row[] = [
  {
    label: 'Who runs it',
    partner: 'Known US operators, vetted directly',
    typical: 'Anonymous storefront',
    kind: 'win',
  },
  {
    label: 'Ships from',
    partner: 'Stateside',
    typical: 'Often overseas',
    kind: 'win',
  },
  {
    label: 'Payment',
    partner: 'Major credit cards',
    typical: 'Crypto / wire only',
    kind: 'win',
  },
  {
    label: 'Buyer protection',
    partner: 'Card-processor underwritten — chargeback protection on every order',
    typical: 'None (crypto is final)',
    kind: 'win',
  },
]

// The testing/COA row is DERIVED from the vendor's own signals so the story
// stays honest for any future spotlight partner: only a per-batch, lot-matched
// COA earns a 'win'; anything less shows as parity, because a static per-SKU
// certificate is exactly what a typical vendor also publishes.
function testingRow(v: Vendor): Row {
  return v.trust.perBatchTesting
    ? {
        label: 'Testing & COA',
        partner: 'Per-batch COA, matchable to your specific lot',
        typical: 'One static COA reused across lots',
        kind: 'win',
      }
    : {
        label: 'Testing & COA',
        partner: 'COA published per product (not lot-matched)',
        typical: 'COA published per product (not lot-matched)',
        kind: 'parity',
      }
}

export default function SpotlightComparison({
  vendor,
  accent = 'var(--hue-green)',
  className = '',
}: {
  vendor: Vendor
  accent?: string
  className?: string
}) {
  const rows: Row[] = [...BASE_ROWS, testingRow(vendor)]

  return (
    <div className={className}>
      {/* The sell — relationship diligence a checkbox column can't carry. */}
      {vendor.spotlightNote && (
        <p className="mb-3 border-l-2 pl-3 text-[11px] leading-relaxed text-ink/70"
           style={{ borderColor: `color-mix(in srgb, ${accent} 35%, transparent)` }}>
          {vendor.spotlightNote}
        </p>
      )}

      {/* Honest, attribute-by-attribute contrast vs a generic vendor. */}
      <div className="overflow-hidden rounded-lg border border-hairline-strong">
        <div className="grid grid-cols-[1fr_auto] gap-x-3 border-b border-hairline-strong bg-fill px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-ink-subtle">
          <span>{vendor.name}</span>
          <span className="text-right">vs. typical vendor</span>
        </div>
        <ul className="divide-y divide-hairline">
          {rows.map((r) => (
            <li key={r.label} className="grid grid-cols-[1fr_auto] items-start gap-x-3 px-3 py-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                  {r.label}
                </p>
                <p className="mt-0.5 flex items-start gap-1.5 text-xs leading-snug text-ink/75">
                  {r.kind === 'win' ? (
                    <Check className="mt-0.5 h-3 w-3 shrink-0" style={{ color: accent }} strokeWidth={2.5} />
                  ) : (
                    <Minus className="mt-0.5 h-3 w-3 shrink-0 text-ink-subtle" strokeWidth={2.5} />
                  )}
                  {r.partner}
                </p>
              </div>
              <p className="pt-[15px] text-right text-[11px] leading-snug text-ink-subtle">
                {r.typical}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* Transactional fine print: de-emphasized but fully accessible. */}
      {vendor.notes && (
        <details className="group mt-2">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-[11px] font-medium text-ink-subtle transition-colors hover:text-ink/70">
            <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
            The fine print
          </summary>
          <p className="mt-1.5 pl-4 text-[11px] leading-relaxed text-ink-subtle">
            {vendor.notes}
          </p>
        </details>
      )}
    </div>
  )
}
