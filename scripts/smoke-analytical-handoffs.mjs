import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const origin = process.env.CATALOG_SMOKE_ORIGIN ?? 'http://localhost:3000'
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ baseURL: origin, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(20_000)
  const visit = path => page.goto(path, { waitUntil: 'domcontentloaded' })
  const lab = page.locator('#mass-lab')
  const spectrum = lab.getByLabel('Theoretical positive ESI stick spectrum', { exact: true })
  async function follow(link) {
    await link.focus()
    await link.press('Enter')
  }

  await visit('/catalog/bpc-157')
  const ribbon = page.getByRole('group', { name: 'Primary sequence, N to C' })
  await ribbon.getByRole('button').nth(1).press('Enter')
  await spectrum.getByRole('button', { name: /^E2 deletion/, pressed: true }).waitFor()
  await ribbon.getByRole('button').nth(14).hover()
  await lab.getByText(/^Deletion at V15 ·/).waitFor()
  await page.mouse.move(0, 0)
  await lab.getByText(/^Deletion at E2 ·/).waitFor()
  await lab.getByRole('button', { name: /^2\+ ·/ }).click()
  await lab.getByText(/Neutral loss 129.04259 Da · Shift -64.52130 m\/z/).waitFor()
  await lab.getByText('Deletion assignments at 2+').click()
  await lab.getByRole('button', { name: /^P4 deletion at/ }).press('Enter')
  assert.equal(await ribbon.getByRole('button').nth(3).getAttribute('aria-pressed'), 'true')
  await spectrum.getByRole('button', { name: /^V15 deletion/ }).press('Enter')
  assert.equal(await ribbon.getByRole('button').nth(14).getAttribute('aria-pressed'), 'true')

  const checks = page.locator('details').filter({ has: page.locator('summary').filter({ hasText: 'Show all 6 checks' }) }).first()
  const toggle = checks.locator('summary')
  await toggle.press('Enter')
  assert.match(await toggle.innerText(), /Compact summary/)
  assert.equal(await checks.locator('dt').count(), 6)
  await toggle.press('Space')
  assert.equal(await checks.getAttribute('open'), null)
  assert.equal(await page.getByText(/^Solid segments are verified 3P signals/).count(), 1)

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

  await visit('/catalog/compare?ids=glutathione,ss-31')
  await follow(page.getByRole('link', { name: 'Compare molecular maps', exact: true }))
  const maps = page.getByRole('region', { name: 'Molecular maps', exact: true })
  const first = maps.getByLabel('Compound A', { exact: true })
  const second = maps.getByLabel('Compound B', { exact: true })
  await maps.getByRole('button', { name: 'Enlarge Glutathione map' }).waitFor()
  assert.equal(await first.locator('option').count(), 40)
  assert.equal(await second.inputValue(), 'ss-31')
  await maps.getByRole('button', { name: 'Swap compounds' }).click()
  const swapped = page.url()
  assert.equal(new URL(swapped).searchParams.get('ids'), 'ss-31,glutathione')
  await page.reload()
  await maps.getByRole('button', { name: 'Enlarge Glutathione map' }).waitFor()
  assert.equal(await first.inputValue(), 'ss-31')
  await page.getByLabel('Search structures').fill('apelin')
  await page.getByRole('button', { name: /Apelin-13.*Use for B/ }).click()
  assert.equal(await second.inputValue(), 'apelin-13')
  await page.goBack()
  await maps.getByRole('button', { name: 'Enlarge Glutathione map' }).waitFor()
  assert.equal(page.url(), swapped)
  await maps.getByRole('button', { name: 'Enlarge Glutathione map' }).press('Enter')
  const detail = page.getByRole('dialog', { name: 'Molecular map detail' })
  await detail.waitFor()
  await page.keyboard.press('Escape')
  await detail.waitFor({ state: 'hidden' })
  assert.equal(await page.getByRole('link', { name: 'Compare evidence', exact: true }).getAttribute('href'),
    '/catalog/compare?ids=ss-31,glutathione')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download sheet' }).click()
  const sheet = await download
  assert.equal(sheet.suggestedFilename(), 'ss-31-vs-glutathione.html')
  const offline = await browser.newPage({ offline: true })
  await offline.setContent(await readFile(await sheet.path(), 'utf8'))
  assert.equal(await offline.locator('article img').evaluateAll(images => images.filter(img => img.naturalWidth > 0).length), 2)
  assert.equal(await offline.locator('a[href*="pubmed.ncbi.nlm.nih.gov"]').count(), 2)
  assert.equal(await offline.getByText('Research use only.', { exact: true }).count(), 1)
  await offline.close()
  console.log('Analytical handoffs passed on ' + origin)
} finally {
  await browser.close()
}
