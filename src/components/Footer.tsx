import Link from '@/components/HoverPrefetchLink'
import { IS_APP_BUILD } from '@/lib/platform'
import { BrandMark } from './BrandMark'

const GROUPS = [
  {
    title: 'Explore',
    links: [
      { href: '/', label: 'Home' },
      { href: '/catalog', label: 'Catalog' },
      // The Play/TWA build ships no affiliate layer. /sources stays contextual.
      ...(IS_APP_BUILD ? [] : [{ href: '/us-peptides', label: 'Buy Peptides' }]),
    ],
  },
  {
    title: 'Research tools',
    links: [
      { href: '/tools/reconstitution-calculator', label: 'Reconstitution Calculator' },
      { href: '/data', label: 'Download data' },
      { href: 'https://github.com/utilityincoming/american-peptide', label: 'Source on GitHub' },
      { href: '/developers', label: 'Developers / API' },
    ],
  },
  {
    title: 'Company',
    inlineOnMobile: true,
    links: [
      { href: '/about', label: 'About' },
      { href: '/methodology', label: 'Methodology' },
      { href: '/about/contact', label: 'Contact' },
    ],
  },
]

const footerLink = 'inline-flex min-h-11 w-fit items-center text-ink underline-offset-4 hover:text-accent hover:underline focus-visible:underline'

export default function Footer() {
  return (
    <footer className="site-shell border-t-[3px] border-[var(--hue-mint)] bg-surface pt-7 pb-4 lg:pt-11">
      <div className="site-shell-container">
        <div className="grid grid-cols-[1fr_1.3fr] gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-[2.75fr_0.85fr_1.3fr_0.8fr] lg:gap-x-10">
          <div className="col-span-full lg:col-span-1">
            <BrandMark className="min-h-11 w-fit [&>span]:text-lg" />
            <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-ink-muted">
              Explore peptide science through cited references, research tools, and AI-assisted
              summaries. Check summaries against the original sources and validate computational
              predictions independently before relying on them in your research.
            </p>
          </div>
          {GROUPS.map(({ title, links, inlineOnMobile }) => (
            <nav key={title} aria-label={`Footer · ${title}`} className={inlineOnMobile
              ? 'col-span-full border-t border-hairline-strong pt-3 sm:col-span-1 sm:border-0 sm:pt-0'
              : 'min-w-0'}>
              <h2 className={`flex min-h-11 items-center font-serif text-lg font-semibold text-accent ${inlineOnMobile ? 'max-sm:sr-only' : ''}`}>
                {title}
              </h2>
              <ul className={inlineOnMobile ? 'flex flex-wrap gap-x-5 text-sm sm:block' : 'text-sm'}>
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className={footerLink}>{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-2 border-t border-hairline-strong pt-4 text-sm text-ink-muted sm:mt-7 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <p>AmericanPeptide is for research and education only and does not provide medical advice.</p>
          <div className="flex flex-wrap items-center justify-between gap-x-5">
            <Link href="/privacy" className={footerLink}>Privacy</Link>
            <p>© 2026 American Peptide</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
