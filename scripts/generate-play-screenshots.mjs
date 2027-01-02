// Recapture Play Store listing screenshots from the current production UI.
//
//   npm run build
//   node scripts/generate-play-screenshots.mjs
//
// Phone listing shots are 1080×2160. Tablet sets keep their Play Console
// sizes. Designed marketing frames are replaced with the live Atlantic pages
// so the store listing matches the installed app. w and h are output pixels;
// scale is the device pixel ratio, so phones get the phone layout.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const PORT = await new Promise((resolve, reject) => {
  const srv = createServer()
  srv.once('error', reject)
  srv.listen(0, '127.0.0.1', () => {
    const { port } = srv.address()
    srv.close(() => resolve(port))
  })
})
const BASE = `http://localhost:${PORT}`

// Keep the compound page an FDA-approved drug: this art sits in a public store listing.
const PHONE = [
  { file: 'play-assets/screenshots/1-home.png', url: '/', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/screenshots/2-catalog.png', url: '/catalog', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/screenshots/3-reconstitution-calculator.png', url: '/tools/reconstitution-calculator', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/screenshots/4-coa-decoder.png', url: '/tools/coa-decoder', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/screenshots/5-research-agent.png', url: '/research', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/screenshots/6-peptide-detail.png', url: '/catalog/semaglutide', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/store-screenshots/1-trust.png', url: '/', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/store-screenshots/2-catalog.png', url: '/catalog', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/store-screenshots/3-depth.png', url: '/catalog/semaglutide', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/store-screenshots/4-calculator.png', url: '/tools/reconstitution-calculator', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/store-screenshots/5-coa.png', url: '/tools/coa-decoder', w: 1080, h: 2160, scale: 3 },
  { file: 'play-assets/store-screenshots/6-agent.png', url: '/research', w: 1080, h: 2160, scale: 3 },
]

const TABLET7 = [
  { file: 'play-assets/store-screenshots-tablet7/1-trust.png', url: '/', w: 1600, h: 2400, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet7/2-catalog.png', url: '/catalog', w: 1600, h: 2400, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet7/3-depth.png', url: '/catalog/semaglutide', w: 1600, h: 2400, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet7/4-calculator.png', url: '/tools/reconstitution-calculator', w: 1600, h: 2400, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet7/5-coa.png', url: '/tools/coa-decoder', w: 1600, h: 2400, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet7/6-agent.png', url: '/research', w: 1600, h: 2400, scale: 2 },
]

const TABLET10 = [
  { file: 'play-assets/store-screenshots-tablet10/1-overview.png', url: '/', w: 2000, h: 3000, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet10/2-catalog.png', url: '/catalog', w: 2000, h: 3000, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet10/3-depth.png', url: '/catalog/semaglutide', w: 2000, h: 3000, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet10/4-design-lab.png', url: '/tools/design-lab', w: 2000, h: 3000, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet10/5-beta-calc.png', url: '/tools/reconstitution-calculator', w: 2000, h: 3000, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet10/6-blend.png', url: '/tools/blend-calculator', w: 2000, h: 3000, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet10/7-trials.png', url: '/trials', w: 2000, h: 3000, scale: 2 },
  { file: 'play-assets/store-screenshots-tablet10/8-agent.png', url: '/research', w: 2000, h: 3000, scale: 2 },
]

const SHOTS = [...PHONE, ...TABLET7, ...TABLET10]

async function waitForServer(url, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { cache: 'no-store' })
      if (r.ok) return
    } catch {}
    await sleep(1000)
  }
  throw new Error(`server did not become ready at ${url}`)
}

const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], {
  cwd: root,
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, PORT: String(PORT) },
})
let serverExited = false
server.on('exit', (code) => {
  serverExited = true
  if (code) console.error(`next start exited early with code ${code}`)
})

let browser
try {
  if (serverExited) throw new Error('next start failed to launch')
  await waitForServer(BASE + '/')
  browser = await chromium.launch()
  for (const s of SHOTS) {
    const out = join(root, s.file)
    mkdirSync(dirname(out), { recursive: true })
    const page = await browser.newPage({
      viewport: { width: s.w / s.scale, height: s.h / s.scale },
      deviceScaleFactor: s.scale,
    })
    await page.goto(BASE + s.url, { waitUntil: 'load', timeout: 60000 })
    await page.waitForFunction(
      () =>
        document.styleSheets.length > 0 &&
        [...document.styleSheets].some((sheet) => {
          try {
            return sheet.cssRules && sheet.cssRules.length > 10
          } catch {
            return false
          }
        }),
      { timeout: 30000 },
    )
    await page.evaluate(() => document.fonts.ready)
    try {
      const btn = page.getByRole('button', { name: /I understand/i })
      await btn.waitFor({ timeout: 4000 }) // isVisible() returns at once and can miss it
      await btn.click()
      await page.waitForTimeout(600)
    } catch {}
    await page.waitForTimeout(1200)
    const buf = await page.screenshot()
    await page.close()
    await sharp(buf).png({ compressionLevel: 9, effort: 10 }).toFile(out)
    console.log(`wrote ${s.file} (${s.w}×${s.h})`)
  }
} finally {
  if (browser) await browser.close()
  server.kill('SIGTERM')
}
console.log(`\n${SHOTS.length} Play screenshots written`)
