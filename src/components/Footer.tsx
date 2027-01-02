import { Spectral } from 'next/font/google'
import { IS_APP_BUILD } from '@/lib/platform'
import Link from '@/components/HoverPrefetchLink'
import { BrandMark } from './BrandMark'
import SupplierGuideLink from './SupplierGuideLink'
import styles from './Footer.module.css'

const italic = Spectral({ weight: '500', style: 'italic', subsets: ['latin'], preload: false })

const GROUPS = [
  {
    title: 'Explore',
    links: [
      { href: '/catalog', label: 'Peptide catalog' },
      { href: '/research-atlas', label: 'Research atlas' },
      { href: '/status', label: 'Peptide status' },
      { href: '/comparison-guides', label: 'Comparison guides' },
    ],
  },
  {
    title: 'Research tools',
    links: [
      { href: '/research', label: 'Peptide Agent' },
      { href: '/tools/reconstitution-calculator', label: 'Reconstitution calculator' },
      { href: '/data', label: 'Download data' },
      { href: '/developers', label: 'Developers / API' },
    ],
  },
  {
    title: 'Company',
    wideOnMobile: true,
    links: [
      { href: '/about', label: 'About us' },
      { href: '/american-peptides', label: 'American peptides' },
      { href: '/methodology', label: 'Methodology' },
      { href: '/about/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy policy' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className={`site-shell ${styles.footer}`}>
      {!IS_APP_BUILD && (
        <SupplierGuideLink className={styles.guide}>
          <span className={`site-shell-container ${styles.guideBody}`}>
            <span className={styles.question}>
              Looking to <em className={italic.className}>buy peptides?</em>
            </span>
            <span className={styles.action}>Compare U.S. suppliers</span>
          </span>
        </SupplierGuideLink>
      )}
      <div className="site-shell-container">
        <div className={styles.directory}>
          <div className={styles.identity}>
            <div className={styles.lockup}>
              <BrandMark className={styles.brand} />
              <p className={styles.tagline}>Independent scientific reference</p>
            </div>
            <p>Trace a peptide from its amino acid sequence to the studies that tested it.</p>
          </div>
          {GROUPS.map(({ title, links, wideOnMobile }) => (
            <nav
              key={title}
              aria-label={`Footer · ${title}`}
              className={wideOnMobile ? styles.company : undefined}
            >
              <h2>{title}</h2>
              <ul>
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className={styles.legal}>
          <span>© {new Date().getUTCFullYear()} American Peptide</span>
          <span>Research and education only</span>
          <span>No medical advice</span>
        </p>
      </div>
    </footer>
  )
}
