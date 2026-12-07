// Installed-app assets: the regressions #221 (icons), #224 (launch splash) and
// #245 (SW cache + TWA config) fixed once each, held here so they stay fixed.
//
// - Maskable manifest icons are opaque, full-bleed and the declared size, and
//   are not the rounded `any` art (Android's mask would crop its corners).
// - Apple touch icons are opaque squares (iOS draws a dark fringe on alpha).
// - Every iOS launch screen in ios-splash-devices.json has a PNG of its exact
//   pixel size.
// - The Play TWA config matches the web manifest: same surface colour, the
//   maskable icon, a host whose assetlinks route exists.
// - The service worker serves icons and the manifest cache-first under stable
//   filenames, so changing their bytes without bumping CACHE_VERSION strands
//   returning visitors on old art. The lock file records the asset hash for the
//   current version; a changed hash fails until both are updated together.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { SPLASH_DEVICES, SPLASH_SURFACE, splashAsset } from './ios-splash'
import lock from './__vectors__/sw-asset-lock.json'

const ROOT = process.cwd()
const PUBLIC = path.join(ROOT, 'public')
const manifest = JSON.parse(readFileSync(path.join(PUBLIC, 'manifest.json'), 'utf8')) as {
  background_color: string
  theme_color: string
  icons: { src: string; sizes: string; purpose?: string }[]
}
const twa = JSON.parse(readFileSync(path.join(ROOT, 'twa/twa-manifest.json'), 'utf8')) as Record<string, unknown>
const sw = readFileSync(path.join(PUBLIC, 'sw.js'), 'utf8')

async function meta(publicPath: string) {
  const file = path.join(PUBLIC, publicPath)
  const m = await sharp(file).metadata()
  const s = await sharp(file).stats()
  const minAlpha = m.hasAlpha ? s.channels[3].min : 255
  return { width: m.width, height: m.height, minAlpha }
}

/** Stable-filename assets the SW serves cache-first (see isStaticAsset in public/sw.js). */
const SW_CACHE_FIRST = /^(manifest\.json|favicon.*|apple-touch-icon.*|android-chrome.*|maskable.*)$/

function swAssetHash() {
  const h = createHash('sha256')
  for (const name of readdirSync(PUBLIC).filter((n) => SW_CACHE_FIRST.test(n)).sort()) {
    h.update(name).update('\0').update(readFileSync(path.join(PUBLIC, name))).update('\0')
  }
  return h.digest('hex')
}

describe('web manifest icons (#221)', () => {
  const maskable = manifest.icons.filter((i) => i.purpose?.split(' ').includes('maskable'))

  it('declares maskable icons at 192 and 512, separate from the any-purpose art', () => {
    expect(maskable.map((i) => i.sizes).sort()).toEqual(['192x192', '512x512'])
    const anySrc = new Set(manifest.icons.filter((i) => !i.purpose || i.purpose.includes('any')).map((i) => i.src))
    for (const icon of maskable) expect(anySrc.has(icon.src)).toBe(false)
  })

  it('ships every manifest icon at its declared size, maskable ones opaque', async () => {
    for (const icon of manifest.icons) {
      expect(existsSync(path.join(PUBLIC, icon.src)), icon.src).toBe(true)
      if (icon.sizes === 'any') continue
      const [w, h] = icon.sizes.split('x').map(Number)
      const m = await meta(icon.src)
      expect([m.width, m.height], icon.src).toEqual([w, h])
      if (maskable.includes(icon)) expect(m.minAlpha, `${icon.src} must be opaque`).toBe(255)
    }
  })

  it('ships opaque square Apple touch icons at 180, 167 and 152', async () => {
    for (const [file, size] of [
      ['/apple-touch-icon.png', 180],
      ['/apple-touch-icon-light.png', 180],
      ['/apple-touch-icon-167x167.png', 167],
      ['/apple-touch-icon-152x152.png', 152],
    ] as const) {
      const m = await meta(file)
      expect([m.width, m.height], file).toEqual([size, size])
      expect(m.minAlpha, `${file} must be opaque`).toBe(255)
    }
  })
})

describe('launch splash (#224)', () => {
  it('uses one surface colour for the Android and iOS splash', () => {
    expect(manifest.background_color).toBe(SPLASH_SURFACE)
    expect(manifest.theme_color).toBe(SPLASH_SURFACE)
  })

  it('has a launch image of the exact pixel size for every iOS device class', async () => {
    expect(SPLASH_DEVICES.length).toBeGreaterThan(0)
    for (const device of SPLASH_DEVICES) {
      const { href, pxW, pxH } = splashAsset(device)
      const m = await meta(href)
      expect([m.width, m.height], `${device.label} → ${href}`).toEqual([pxW, pxH])
    }
  })
})

describe('Play TWA config (#245)', () => {
  it('builds with the safe-zone maskable icon and the web surface colour', () => {
    expect(twa.maskableIconUrl).toBe(`https://${twa.host}/maskable-512x512.png`)
    expect(twa.themeColor).toBe(SPLASH_SURFACE)
    expect(twa.backgroundColor).toBe(SPLASH_SURFACE)
    expect(twa.appVersion).toBe(twa.appVersionName)
  })

  it('points at the app. host, whose assetlinks route exists', () => {
    expect(twa.host).toBe('app.americanpeptide.com')
    expect(twa.webManifestUrl).toBe('https://app.americanpeptide.com/manifest.json')
    expect(existsSync(path.join(ROOT, 'src/app/.well-known/assetlinks.json/route.ts'))).toBe(true)
  })
})

describe('service worker cache version (#245)', () => {
  it('serves every locked asset class cache-first', () => {
    for (const prefix of ["'/manifest.json'", "'/favicon'", "'/apple-touch-icon'", "'/android-chrome'", "'/maskable'"]) {
      expect(sw).toContain(prefix)
    }
  })

  it('bumps CACHE_VERSION whenever a cache-first asset changes', () => {
    const version = sw.match(/const CACHE_VERSION = '([^']+)'/)?.[1]
    const hash = swAssetHash()
    const hint =
      'Icons or manifest changed: bump CACHE_VERSION in public/sw.js and record ' +
      `{ "version": "<new>", "sha256": "${hash}" } in src/lib/__vectors__/sw-asset-lock.json.`
    expect(version, hint).toBe(lock.version)
    expect(hash, hint).toBe(lock.sha256)
  })
})
