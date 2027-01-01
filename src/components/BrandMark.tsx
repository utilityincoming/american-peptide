import Link from 'next/link'

// Atlantic Crest. The light defaults also travel with the standalone Atlas sheet.
export function BrandGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="var(--crest-coral, #bb442f)"
      aria-hidden
      focusable="false"
    >
      <path
        d="M8.5 52.5L32 9.5L55.5 52.5"
        fill="none"
        stroke="var(--crest-coral, #bb442f)"
        strokeWidth="4.4"
      />
      <circle cx="8.5" cy="52.5" r="5.75" />
      <circle cx="32" cy="9.5" r="5.75" />
      <circle cx="55.5" cy="52.5" r="5.75" />
      <path d="M18.5 47.5C26 24 33.5 47 42 36.5C37 54.5 27 35.5 18.5 47.5Z" fill="var(--crest-wave, #00675f)" />
    </svg>
  )
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <Link href="/" className={`atlantic-brand flex items-center text-ink transition-opacity hover:opacity-90 ${className ?? ''}`}>
      <BrandGlyph />
      <span className="atlantic-brand-rule" aria-hidden="true" />
      <span>American Peptide</span>
    </Link>
  )
}
