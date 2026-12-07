'use client'

// GA4: queue the bootstrap from JavaScript (src/lib/ga.ts), then load gtag.js
// as an external script from www.googletagmanager.com, which both CSPs allow.
// Replaces @next/third-parties' component, whose inline init script carries no
// nonce on the nonce-CSP pages.
import Script from 'next/script'
import { useEffect } from 'react'
import { initGA } from '@/lib/ga'

export default function GoogleAnalytics({ gaId }: { gaId: string }) {
  useEffect(() => initGA(gaId), [gaId])
  return <Script id="_ga" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
}
