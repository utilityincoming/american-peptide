import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const origin = process.env.CATALOG_SMOKE_ORIGIN ?? 'http://localhost:3000'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } })
  await page.goto(origin + '/catalog/igf-1')
  const gate = page.getByRole('button', { name: 'I understand', exact: true })
  if (await gate.isVisible()) await gate.click()
  const strip = page.locator('.residue-strip')
  await strip.waitFor()
  assert.equal(await strip.getByRole('button').count(), 70)
  assert(await strip.evaluate(el => el.scrollWidth <= el.clientWidth))
  for (const light of [false, true]) {
    await page.evaluate(value => document.documentElement.classList.toggle('light', value), light)
    const exporting = page.waitForEvent('download')
    await strip.locator('..').getByRole('button', { name: 'Export SVG' }).click()
    const file = await exporting
    const xml = await readFile(await file.path(), 'utf8')
    assert(!xml.includes('var(--'))
    const summary = await page.evaluate(source => {
      const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
      return [doc.documentElement.localName, doc.querySelectorAll('text').length, doc.querySelector('metadata')?.textContent]
    }, xml)
    assert.equal(summary[0], 'svg')
    assert.equal(summary[1], 210)
    assert.match(summary[2], /CC BY 4\.0/)
  }
} finally {
  await browser.close()
}
