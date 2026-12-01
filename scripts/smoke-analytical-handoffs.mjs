import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const origin = process.env.CATALOG_SMOKE_ORIGIN ?? 'http://localhost:3000'
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ baseURL: origin, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(20_000)
  const visit = path => page.goto(path, { waitUntil: 'domcontentloaded' })
  const lab = page.locator('#mass-lab')
  const spectrum = lab.getByRole('img', { name: 'Theoretical positive ESI stick spectrum' })
  async function follow(link) {
    await link.focus()
    await link.press('Enter')
  }

  await visit('/catalog/compare?ids=bpc-157,epitalon')
  await follow(page.getByRole('navigation', { name: 'BPC-157 tools' }).getByRole('link', { name: 'COA Decoder' }))
  await lab.getByText(/Monoisotopic 1418\.70416 Da/).waitFor()
  assert.equal(await lab.locator('input[name="seq"]').inputValue(), 'GEPPPGKPADDAGLV')

  // Synthetic fixture keeps the source association distinct from real catalog chemistry.
  const fixture = '/tools/coa-decoder?compound=handoff-fixture&seq=Ac-GA-NH2&salt=HCl&vial=3.75&mw=187.199#mass-lab'
  await visit(fixture)
  const forge = lab.getByRole('link', { name: 'Open in PeptideForge' })
  const inspect = page.getByRole('link', { name: 'Inspect theoretical mass spectrum' })
  await lab.getByText(/Monoisotopic 187\.09569 Da/).waitFor()
  await follow(forge)
  await page.getByText(/187\.09569/).first().waitFor()
  await follow(inspect)
  await lab.getByText(/Transferred vial mass 3\.75 mg/).waitFor()
  assert.equal(await lab.getByLabel('Salt model').inputValue(), 'HCl')
  assert.equal(await lab.locator('input[name="seq"]').inputValue(), 'Ac-GA-NH2')
  assert.equal(new URL(page.url()).searchParams.get('compound'), 'handoff-fixture')
  await follow(lab.getByRole('link', { name: 'Open in Calculator', exact: true }))
  await page.getByRole('link', { name: 'Inspect mass spectrum' }).waitFor()
  assert.equal(await page.getByLabel(/Peptide amount in vial/).inputValue(), '3.75')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await follow(page.getByRole('link', { name: 'Inspect mass spectrum' }))
  await lab.getByText(/Transferred vial mass 3\.75 mg/).waitFor()
  assert.equal(await lab.getByLabel('Salt model').inputValue(), 'HCl')

  await follow(forge)
  await page.getByText(/187\.09569/).first().waitFor()
  await page.keyboard.press('G')
  await page.waitForFunction(() => [...document.links].some(link => {
    const url = new URL(link.href)
    return url.pathname === '/tools/coa-decoder' && url.searchParams.get('seq') === 'GAG'
  }))
  await follow(inspect)
  await spectrum.waitFor()
  const edited = new URL(page.url()).searchParams
  assert.equal(edited.get('seq'), 'GAG')
  for (const field of ['compound', 'vial', 'salt', 'mw']) assert.equal(edited.get(field), null, field)

  await visit('/tools/coa-decoder?seq=G-Aib-G&vial=2#mass-lab')
  await lab.getByText(/Transferred vial mass 2 mg/).waitFor() // Query hydration has completed.
  await lab.getByText('Mass predictions require a fully identified standard backbone.').waitFor()
  assert.equal(await spectrum.count(), 0)
  console.log('Analytical handoffs passed on ' + origin)
} finally {
  await browser.close()
}
