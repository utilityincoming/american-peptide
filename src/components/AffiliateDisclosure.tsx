// FTC affiliate disclosure.
//
// Required by the vendor scaffold (see src/lib/vendors.ts) on every surface that
// renders a live affiliate link. Keep the language plain and unavoidable —
// the disclosure has to be clear and conspicuous, not buried.

export default function AffiliateDisclosure({
  className = '',
  directory = false,
}: {
  className?: string
  directory?: boolean
}) {
  if (directory) {
    return (
      <p className={`border-l-2 border-[var(--accent-terra)] pl-4 text-sm leading-relaxed text-ink-muted ${className}`}>
        <strong className="text-ink">On independence.</strong> Scores ignore commission. There is no paid placement.
        {' '}<strong className="text-ink">Affiliate disclosure.</strong> AmericanPeptide does not sell peptides.
        We may earn a commission if you buy through supplier links, at no extra cost to you.
      </p>
    )
  }
  return (
    <p className={`text-xs leading-relaxed text-ink-subtle ${className}`}>
      <span className="font-semibold text-ink">Affiliate disclosure.</span>{' '}
      AmericanPeptide does not sell peptides. This is an independent third-party
      vendor, and we may earn a commission if you buy through this link, at no
      extra cost to you. Listing and ranking are based on published transparency
      signals, never on commission. There is no paid placement.
    </p>
  )
}
