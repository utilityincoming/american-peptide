/**
 * Share-card images for config-based Open Graph metadata.
 *
 * A route's `opengraph-image` file only reaches pages that don't set their own
 * `openGraph` object: Next.js replaces the parent's openGraph wholesale, so a
 * page that sets `openGraph: { title, … }` without `images` loses the inherited
 * image while the root layout still declares `twitter.card:
 * summary_large_image`, which leaves social previews empty. Pages that set
 * openGraph therefore name an image explicitly.
 *
 * URLs are resolved against `metadataBase` (root layout). Size matches OG_SIZE
 * in src/lib/og.tsx, which is not imported here to keep the image renderer out
 * of page metadata.
 */
const size = { width: 1200, height: 630 } as const

/** The site-wide card rendered by src/app/opengraph-image.tsx. */
export const SITE_SHARE_IMAGE = {
  url: '/opengraph-image',
  ...size,
  alt: 'AmericanPeptide.com — Cited peptide research',
}

/** The catalog card rendered by src/app/catalog/opengraph-image.tsx. */
export const CATALOG_SHARE_IMAGE = {
  url: '/catalog/opengraph-image',
  ...size,
  alt: 'Research Peptide Catalog — AmericanPeptide.com',
}
