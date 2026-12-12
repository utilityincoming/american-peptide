// Fails when the homepage, /tools (and every tool it links to) or /research
// scroll sideways on a phone or a desktop. Catalog pages are covered by
// smoke-catalog.mjs. Same check: scripts/lib/overflow.mjs.
import { chromium } from 'playwright'
import { assertNoOverflow } from './lib/overflow.mjs'

const origin = process.env.OVERFLOW_SMOKE_ORIGIN ?? 'http://localhost:3000'
const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : {},
)

const failures = []
try {
  for (const viewport of [{ width: 375, height: 640 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport })
    await context.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    )
    const page = await context.newPage()

    await page.goto(origin + '/tools')
    const tools = await page.evaluate(() => [...new Set(
      [...document.querySelectorAll('main a[href^="/tools/"]')]
        .map((a) => new URL(a.href).pathname),
    )])
    if (tools.length === 0) throw new Error('/tools links to no tool pages')

    for (const path of ['/', '/tools', ...tools, '/research', '/research/pass']) {
      const response = await page.goto(origin + path, { waitUntil: 'networkidle' })
      if (!response?.ok()) {
        failures.push(`${path} returned ${response?.status()} at ${viewport.width}px`)
        continue
      }
      try {
        await assertNoOverflow(page, path)
      } catch (error) {
        failures.push(error.message)
      }
    }
    console.log(`Overflow smoke checked ${tools.length + 4} pages at ${viewport.width}px`)
    await context.close()
  }
} finally {
  await browser.close()
}

if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(1)
}
console.log('Overflow smoke passed: no page scrolls sideways')
