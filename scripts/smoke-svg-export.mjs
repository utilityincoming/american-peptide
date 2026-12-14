import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const origin = process.env.CATALOG_SMOKE_ORIGIN ?? 'http://localhost:3000'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } })
  for (const [slug, length] of [['igf-1', 70], ['retatrutide', 39]]) {
    await page.goto(origin + '/catalog/' + slug)
    const gate = page.getByRole('button', { name: 'I understand', exact: true })
    if (await gate.isVisible()) await gate.click()
    const strip = page.locator('.residue-strip')
    await strip.waitFor()
    assert.equal(await strip.getByRole('button').count(), length)
    assert(await strip.evaluate(el => el.scrollWidth <= el.clientWidth))
    for (const light of [false, true]) {
      await page.evaluate(value => document.documentElement.classList.toggle('light', value), light)
      const exporting = page.waitForEvent('download')
      await page.locator('.bench-well').filter({ has: strip }).getByRole('button', { name: 'Export SVG' }).click()
      const file = await exporting
      const xml = await readFile(await file.path(), 'utf8')
      assert(!xml.includes('var(--'))
      const summary = await page.evaluate(source => {
        const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
        return [doc.documentElement.localName, doc.querySelectorAll('text').length, doc.querySelector('metadata')?.textContent]
      }, xml)
      assert.equal(summary[0], 'svg')
      assert.equal(summary[1], length * 3)
      assert.match(summary[2], /CC BY 4\.0/)
    }
  }

  for (const [path, label, kind, citation] of [
    ['/catalog/semaglutide', 'trial chart', 'trials', 'NCT05931367'],
    ['/compare/semaglutide-vs-tirzepatide', 'receptor comparison', 'receptors', 'GCGR'],
  ]) {
    await page.goto(origin + path)
    for (const format of ['SVG', 'PNG']) {
      const exporting = page.waitForEvent('download', { timeout: 15000 })
      await page.getByRole('button', { name: `Download ${label} as ${format}` }).click()
      const file = await exporting
      assert.equal(file.suggestedFilename(), `americanpeptide-incretin-${kind}.${format.toLowerCase()}`)
      const bytes = await readFile(await file.path())
      if (format === 'SVG') {
        const xml = bytes.toString()
        assert(xml.includes(citation) && xml.includes('Research use only') && !xml.includes('#') && !xml.includes('var(--'))
        if (kind === 'trials') {
          assert(xml.includes('Stripes show treatment-regimen estimates'))
          assert.deepEqual(xml.match(/−[0-9]+[.][0-9]%/g), [
            '−16.9%', '−14.9%', '−2.4%', '−22.5%', '−20.9%', '−2.4%', '−28.7%', '−23.7%', '−2.1%',
          ])
          for (const pmid of ['33567185', '35658024', '43001755']) assert(xml.includes('PMID ' + pmid))
        }
        assert(xml.includes('<metadata>Graphic by AmericanPeptide.com') && xml.includes('CC BY 4.0'))
        assert(xml.includes('AmericanPeptide') && !xml.includes('var(--'))
        assert(await page.evaluate(source =>
          new DOMParser().parseFromString(source, 'image/svg+xml').documentElement.localName === 'svg', xml))
      } else {
        assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
        assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [2400, 1600])
      }
    }
  }
} finally {
  await browser.close()
}
