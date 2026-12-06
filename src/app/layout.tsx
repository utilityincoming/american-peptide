import SharedSvgDefs from '@/components/graphics/SharedSvgDefs'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Space_Grotesk, Spectral } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { GoogleAnalytics } from '@next/third-parties/google'
import Script from 'next/script'
import { Suspense } from 'react'
import './globals.css'
import Footer from '@/components/Footer'
import FieldManualShortcut from '@/components/FieldManualShortcut'
import HideOnAppRoute from '@/components/HideOnAppRoute'
import SiteHeader from '@/components/SiteHeader'
import SectionNav from '@/components/SectionNav'
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar'
import ResearchUseGate from '@/components/ResearchUseGate'
import JsonLd from '@/components/JsonLd'
import { SUBPAGE_TITLE_TEMPLATE } from '@/lib/page-meta'
import { siteGraphJsonLd } from '@/lib/schema'
import { THEME_COLOR } from '@/lib/theme'
import { SPLASH_DEVICES, splashAsset } from '@/lib/ios-splash'
import { ACK_VERSION, STORAGE_KEY } from '@/lib/research-ack-keys'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
})

// "Survey" display face — a humanist serif for the document-of-record feel.
const spectral = Spectral({
  variable: '--font-spectral',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://americanpeptide.com'),
  // Child pages supply descriptive titles for this template.
  // The homepage supplies an absolute title with its own brand suffix.
  title: {
    template: SUBPAGE_TITLE_TEMPLATE,
    default: 'AmericanPeptide.com — AI-Powered Peptide Research',
  },
  description:
    'An AI-assisted research platform and open reference for peptide science — explore how peptides are designed, synthesized, purified, and proven, with the Peptide Agent, an open catalog, and hands-on tools.',
  manifest: '/manifest.json',
  applicationName: 'AmericanPeptide',
  appleWebApp: {
    capable: true,
    title: 'AmericanPeptide',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32-light.png', sizes: '32x32', type: 'image/png', media: '(prefers-color-scheme: light)' },
      { url: '/favicon.svg', type: 'image/svg+xml', sizes: 'any', media: '(prefers-color-scheme: dark)' },
      { url: '/favicon-light.svg', type: 'image/svg+xml', sizes: 'any', media: '(prefers-color-scheme: light)' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/apple-touch-icon-167x167.png', sizes: '167x167', type: 'image/png' },
      { url: '/apple-touch-icon-152x152.png', sizes: '152x152', type: 'image/png' },
      { url: '/apple-touch-icon-light.png', sizes: '180x180', type: 'image/png', media: '(prefers-color-scheme: light)' },
    ],
  },
  openGraph: {
    type: 'website',
    // US-English audience — reinforces the site's country/locale targeting.
    locale: 'en_US',
    siteName: 'AmericanPeptide.com',
    title: 'AmericanPeptide.com — AI-Powered Peptide Research',
    description:
      'AI-assisted research platform and open reference for peptide science — catalog, Peptide Agent, clinical trials, synthesis guides, and hands-on tools.',
  },
  // Routes without explicit Twitter copy can use their own Open Graph copy.
  twitter: {
    card: 'summary_large_image',
    site: '@USPeptide',
  },
  // Site-wide crawling defaults: index/follow, and let Google show large image
  // previews and full-length snippets so monographs and tools can win rich
  // results. Pages that opt out (workspace, beta tools) replace this whole
  // object with `{ index: false, follow: false }`, so those stay excluded.
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
}

// themeColor (mobile browser chrome) is driven by JS in the no-flash script
// below so it tracks the actually-applied theme — OS preference *and* the
// user's manual toggle — not just prefers-color-scheme. The <meta> tag is
// inserted before paint and updated by ThemeToggle.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

// GA4 measurement ID (e.g. "G-XXXXXXXXXX"). Set NEXT_PUBLIC_GA_ID in the
// environment (Vercel project settings) to enable Google Analytics; when unset
// — local dev, previews — GA simply doesn't load. Coexists with Vercel Analytics.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-US" suppressHydrationWarning>
      <head>
        {/* iOS standalone launch screens — one per device class, keyed by an
            exact media query, so an installed PWA opens on the branded dark
            surface instead of a white flash. Source: src/lib/ios-splash.ts;
            PNGs regenerated by scripts/generate-ios-splash.mjs. */}
        {SPLASH_DEVICES.map((d) => {
          const { href, media } = splashAsset(d)
          return (
            <link key={href} rel="apple-touch-startup-image" href={href} media={media} />
          )
        })}
        {/* Site-wide entity graph: the Organization + the WebSite it publishes,
            linked by @id and referenced from every page's structured data. */}
        <JsonLd data={siteGraphJsonLd()} />
        {/* Ahrefs Web Analytics loads once the browser is idle, after the page
            is interactive: as beforeInteractive it cost ~150-200 ms of
            blocking time on every page under Lighthouse's mobile profile. */}
        <Script
          src="https://analytics.ahrefs.com/analytics.js"
          data-key="+EVPxf544kFD7R+vw7EIjQ"
          strategy="lazyOnload"
        />
        {/* No-flash theme: apply the stored/OS preference before first paint,
            so light-mode users never see a dark flash. Default is dark. Also
            syncs the mobile browser-chrome color to the resolved theme, and
            marks visitors who acknowledged the research-use notice. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                var stored;
                try { stored = localStorage.getItem('theme'); } catch {}
                var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
                var light = stored === 'light' || (!stored && prefersLight);
                document.documentElement.classList.toggle('light', light);
                // Create the tag outside React so hydration cannot recreate it
                // with a stale default after a stored light theme is applied.
                var meta = document.querySelector('meta[name="theme-color"]');
                if (!meta) {
                  meta = document.createElement('meta');
                  meta.name = 'theme-color';
                  document.head.appendChild(meta);
                }
                meta.content = light ? '${THEME_COLOR.light}' : '${THEME_COLOR.dark}';
                // The research-use banner is server-rendered so first-time
                // visitors see it with the first paint; hide it before paint
                // for anyone who already acknowledged (ResearchUseGate).
                try {
                  if (localStorage.getItem('${STORAGE_KEY}') === '${ACK_VERSION}')
                    document.documentElement.setAttribute('data-research-ack', '');
                } catch {}
              })();
            `,
          }}
        />
        {/* Dev self-heal: a service worker registered by a prior production
            build or `next start` on this same origin (localhost) keeps
            controlling the origin on later `next dev` runs, where its
            cache-first `/_next/static/*` rule serves STALE JS chunks that no
            longer match the dev server — breaking hydration ("a client-side
            exception has occurred"), most visibly under Turbopack. This runs
            before the app bundle and doesn't depend on React booting, so it
            recovers even when a stale chunk kills hydration: unregister any
            leftover SW, drop its caches, and reload once. Never rendered in
            production, where the SW is a first-class feature. */}
        {process.env.NODE_ENV !== 'production' && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{if(!('serviceWorker'in navigator))return;navigator.serviceWorker.getRegistrations().then(function(rs){var had=rs.length>0;return Promise.all(rs.map(function(r){return r.unregister()})).then(function(){return typeof caches!=='undefined'?caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('amp-')===0}).map(function(k){return caches.delete(k)}))}):null}).then(function(){try{if(had&&!sessionStorage.getItem('amp-sw-dev-cleared')){sessionStorage.setItem('amp-sw-dev-cleared','1');location.reload();}}catch(e){}});}).catch(function(){});}catch(e){}})();`,
            }}
          />
        )}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} ${spectral.variable} antialiased`}
      >
        <ServiceWorkerRegistrar />
        <FieldManualShortcut />
        <SiteHeader />
        <SectionNav />
        <SharedSvgDefs />
        {/* The one <main> landmark for every route; pages render plain
            containers inside it. */}
        <main id="main-content">{children}</main>
        <HideOnAppRoute>
          <Footer />
        </HideOnAppRoute>
        {/* Own Suspense boundary: React hydrates the server-rendered notice as
            a separate unit instead of inside the page's main hydration task. */}
        <Suspense>
          <ResearchUseGate />
        </Suspense>
        <Analytics />
        <SpeedInsights />
        {GA_ID && <GoogleAnalytics gaId={GA_ID} />}
      </body>
    </html>
  )
}
