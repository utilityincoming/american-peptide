import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const origin = process.env.CATALOG_SMOKE_ORIGIN ?? 'http://localhost:3000'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    await page.goto(origin + '/catalog')
    const search = page.getByRole('combobox', { name: 'Search query' })
    // Wait for the application shortcut to be hydrated before testing results.
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    const results = page.getByRole('listbox', { name: 'Search results' })
    for (const [query, description] of [
      ['KPADDAG', 'Exact match.'],
      ['KPADDAA', 'Mismatch at position 13: query A, catalog G.'],
    ]) {
      await search.fill(query)
      const option = results.getByRole('option', {
        name: 'BPC-157. Residues 7 to 13. ' + description, exact: true, selected: true,
      })
      await option.waitFor()
      assert.equal(await search.getAttribute('aria-activedescendant'), await option.getAttribute('id'))
    }
    for (const [query, slug] of [
      ['What is BPC‑157 studied for?', 'bpc-157'],
      ['How does Ozempic work?', 'semaglutide'],
      ['GLP1R', 'tirzepatide'],
    ]) {
      await search.fill(query)
      await results.locator('#cmd-peptide-' + slug).waitFor()
    }
    await search.fill('LKKTETQ')
    const options = results.getByRole('option')
    await options.nth(1).waitFor()
    const secondId = await options.nth(1).getAttribute('id')
    await search.press('ArrowDown')
    assert.equal(await results.getByRole('option', { selected: true }).getAttribute('id'), secondId)
    assert.equal(await search.getAttribute('aria-activedescendant'), secondId)
    await search.press('Escape')
    await results.waitFor({ state: 'hidden' })
    await page.close()
    console.log('Motif search passed at ' + width + 'px')
  }
} finally {
  await browser.close()
}
