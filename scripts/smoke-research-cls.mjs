// Five cold Chromium contexts. Delay local font delivery so fallback text paints first.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const origin = 'http://localhost:3000'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const scores = []
try {
  for (let run = 1; run <= 5; run++) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    let fonts = 0
    await page.route('**/*', async route => {
      const req = route.request()
      if (new URL(req.url()).origin !== origin) return route.abort()
      if (req.resourceType() !== 'font') return route.continue()
      const response = await route.fetch()
      if (!response.ok()) errors.push('Font failed: ' + req.url())
      await new Promise(resolve => setTimeout(resolve, 500))
      await route.fulfill({ response })
      fonts++
    })
    await page.addInitScript(() => {
      window.shifts = []
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.shifts.push([entry.startTime, entry.value])
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    const quota = page.waitForResponse(origin + '/api/pass', { timeout: 15000 })
    const [response, allowance] = await Promise.all([page.goto(origin + '/research'), quota])
    assert.equal(response?.status(), 200)
    assert.equal(allowance.status(), 200)
    await page.locator('textarea:visible').first().waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(2000)
    assert.deepEqual(errors, [])
    assert.ok(fonts > 0, 'No font requests observed')
    const shifts = await page.evaluate(() => {
      if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) throw Error('CLS unsupported')
      if (![...document.fonts].some(f => f.status === 'loaded' && !/fallback/i.test(f.family))) {
        throw Error('No web font loaded')
      }
      return window.shifts
    })
    // Maximum session window, with a one-second gap and a five-second cap.
    let start = 0, last = 0, sum = 0, score = 0
    for (const [time, value] of shifts) {
      if (!sum || time - last >= 1000 || time - start >= 5000) {
        start = time
        sum = 0
      }
      last = time
      sum += value
      score = Math.max(score, sum)
    }
    console.log('Research CLS run', run, score, shifts)
    scores.push(score)
    await page.close()
  }
} finally {
  await browser.close()
}
scores.sort((a, b) => a - b)
console.log('Research CLS median', scores[2], 'maximum', scores[4])
// Same unchanged /research build, 500 ms font delay, different fallback metrics.
// Ubuntu CI measured 0.01737 median and 0.02218 peak (font swaps can coalesce).
// Windows Chrome measured 0.00524 median and 0.00577 peak.
const [medianLimit, peakLimit] = process.platform === 'linux' ? [0.023, 0.025] : [0.006, 0.010]
assert.ok(scores[2] <= medianLimit, 'Research median CLS exceeds ' + medianLimit)
assert.ok(scores[4] <= peakLimit, 'Research single-run CLS exceeds ' + peakLimit)
