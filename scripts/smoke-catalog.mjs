import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertNoOverflow } from './lib/overflow.mjs'

// Exercise the streamed answer UI without invoking a provider or using quota.
async function checkAgentStructures(page, width) {
  const url = 'https://pubmed.ncbi.nlm.nih.gov/39019866/'
  const content = 'Study [PMID 39019866](' + url + '). Unlinked text 7KI0.'
  const sources = [{
    title: 'Retatrutide', label: 'Structural atlas · PMID 39019866', models: [],
    url, pmid: '39019866', passage: 'Three receptor structures.',
  }]
  await page.route('**/api/pass', route => route.fulfill({ json: { quota: null } }))
  await page.route('**/api/chat', route => route.fulfill({
    contentType: 'text/event-stream',
    body: [{ t: 'delta', text: content }, { t: 'done', content, sources }]
      .map(event => 'data: ' + JSON.stringify(event) + '\n\n').join(''),
  }))
  await page.goto(origin + '/research')
  await page.getByRole('button', { name: /receptor structures.*retatrutide/i }).click()
  const atlas = page.getByRole('region', { name: 'Structural atlas', exact: true })
  await atlas.getByRole('link', { name: /8YW5 timeline/ }).waitFor()
  assert.equal(await atlas.getByRole('listitem').count(), 3)
  assert.equal(await atlas.getByText(/7KI0/).count(), 0)
  assert.equal(await atlas.getByRole('link', { name: /PDB 8YW4/ }).getAttribute('href'),
    'https://www.rcsb.org/structure/8YW4')
  await atlas.getByRole('combobox', { name: 'Structure A' }).selectOption('8YW5')
  await atlas.getByRole('combobox', { name: 'Structure B' }).selectOption('8YW5')
  const compare = atlas.getByRole('link', { name: /Compare 8YW4 and 8YW5/ })
  assert.equal(await compare.getAttribute('href'), '/research-atlas/structures?ids=8YW4,8YW5')
  await assertNoOverflow(page, 'Agent structural atlas')
  for (const [link, target] of [
    [compare, '#model-8YW5'],
    [atlas.getByRole('link', { name: /8YW4 timeline/ }), '#structure-details a[href="https://www.rcsb.org/structure/8YW4"]'],
  ]) {
    const [tab] = await Promise.all([page.context().waitForEvent('page'), link.click()])
    await tab.locator(target).waitFor()
    await tab.close()
  }
  await compare.waitFor()
  await page.getByRole('button', { name: 'Save citation', exact: true }).click()
  await page.getByRole('button', { name: 'Save answer on this device' }).click()
  await page.goto(origin + '/research-atlas/structures?ids=8YW4,8YW5')
  await page.locator('#model-8YW4').waitFor()
  await page.getByRole('button', { name: 'Save comparison', exact: true }).click()
  await page.locator('#model-8YW4').getByRole('button', { name: 'Save 8YW4' }).click()
  const [workspace] = await Promise.all([
    page.context().waitForEvent('page'),
    page.locator('#model-8YW4').getByRole('link', { name: /Saved · Workspace/ }).click(),
  ])
  try {
    const saved = workspace.locator('main article')
    await workspace.getByText('4 of 4 saved').waitFor()
    await workspace.reload()
    await workspace.getByText('4 of 4 saved').waitFor()
    assert.equal(await saved.count(), 4)
    await assertNoOverflow(workspace, 'Research workspace')
    await workspace.getByRole('searchbox', { name: 'Search workspace' }).fill('8YW5')
    await workspace.getByText('1 of 4 saved').waitFor()
    assert.equal(await saved.getByRole('link', { name: /Compare in 3D/ }).getAttribute('href'),
      '/research-atlas/structures?ids=8YW4,8YW5')
    for (const format of ['JSON', 'TXT']) {
      const [file] = await Promise.all([workspace.waitForEvent('download'),
        workspace.getByRole('button', { name: 'Export all ' + format }).click()])
      const data = readFileSync(await file.path(), 'utf8')
      assert(data.includes('https://americanpeptide.com/research-atlas/structures?ids=8YW4,8YW5'))
      assert(data.includes(content) && data.includes('Three receptor structures.'))
      if (format === 'JSON') assert.deepEqual(JSON.parse(data).records.map(r => r.kind),
        ['Structure', 'Comparison', 'Finding', 'Citation'])
      await file.delete()
    }
    await workspace.getByRole('searchbox', { name: 'Search workspace' }).fill('')
    await workspace.getByRole('combobox', { name: 'Record type' }).selectOption({ label: 'Structure' })
    workspace.once('dialog', dialog => dialog.accept())
    await saved.getByRole('button', { name: /Remove/ }).click()
    await workspace.getByText('0 of 3 saved').waitFor()
    await workspace.getByRole('button', { name: 'Clear filters' }).click()
    await workspace.getByText('3 of 3 saved').waitFor()
    await page.locator('#model-8YW4').getByRole('button', { name: 'Save 8YW4' }).waitFor()
    const comparison = saved.filter({ hasText: '8YW5' })
    await comparison.getByRole('button', { name: /Edit collection/ }).click()
    await comparison.getByLabel('Collection name').fill('Reading list')
    await comparison.getByLabel('Tags separated by commas').fill('Review, review, receptor')
    await comparison.getByLabel('Personal note').fill('Check the paired records')
    await comparison.getByRole('button', { name: 'Save changes' }).click()
    await workspace.reload()
    await workspace.getByText('Check the paired records').waitFor()
    await workspace.getByRole('combobox', { name: 'Collection filter' }).selectOption('Reading list')
    await workspace.getByText('1 of 1 saved').waitFor()
    const search = workspace.getByRole('searchbox', { name: 'Search workspace' })
    const type = workspace.getByRole('combobox', { name: 'Record type' })
    await type.selectOption('Comparison')
    await search.fill('paired records')
    await comparison.getByRole('button', { name: /Edit collection/ }).click()
    await comparison.getByLabel('Personal note').fill('Check the paired records again')
    await comparison.getByRole('button', { name: 'Save changes' }).click()
    await workspace.reload()
    await workspace.getByText('1 of 1 saved').waitFor()
    assert.equal(await search.inputValue(), 'paired records')
    assert.equal(await type.inputValue(), 'Comparison')
    assert(!workspace.url().includes('paired') && !workspace.url().includes('Reading'))
    const nav = workspace.getByRole('navigation', { name: 'Find research' })
    await nav.getByRole('link', { name: /Structural evidence timeline/ }).click()
    await nav.getByRole('link', { name: /Research workspace/ }).click()
    await workspace.getByText('1 of 1 saved').waitFor()
    assert.equal(await search.inputValue(), 'paired records')
    assert.equal(await type.inputValue(), 'Comparison')
    await assertNoOverflow(workspace, 'Named collection')
    const [backup] = await Promise.all([workspace.waitForEvent('download'),
      workspace.getByRole('button', { name: 'Export collection JSON' }).click()])
    const buffer = readFileSync(await backup.path())
    const records = JSON.parse(buffer.toString()).records
    assert.equal(records.length, 1)
    const originalTitle = records[0].title
    records[0].title = 'Wrong receptor'
    records[0].text = 'Wrong method'
    assert.deepEqual(records[0].tags, ['review', 'receptor'])
    workspace.once('dialog', dialog => dialog.accept())
    await comparison.getByRole('button', { name: /Remove/ }).click()
    await workspace.getByText('0 of 2 saved').waitFor()
    await workspace.getByRole('button', { name: 'Clear filters' }).click()
    await workspace.getByText('2 of 2 saved').waitFor()
    for (const message of ['1 added · 0 duplicates skipped', '0 added · 1 duplicates skipped']) {
      await workspace.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ version: 1, records })) })
      await workspace.getByRole('button', { name: 'Import new records' }).click()
      await workspace.getByText(message).waitFor()
      await workspace.getByRole('heading', { name: originalTitle }).waitFor()
      assert.equal(await workspace.getByText('Wrong method').count(), 0)
      await workspace.getByText('3 of 3 saved').waitFor()
    }
    await workspace.getByRole('searchbox', { name: 'Search workspace' }).fill('paired records')
    await workspace.getByText('1 of 3 saved').waitFor()
    records[0].note = 'Reviewed paired records from backup'
    const upload = () => workspace.locator('input[type=file]').setInputFiles({
      name: 'different.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, records })),
    })
    await upload()
    const choice = workspace.getByRole('checkbox', { name: 'Use backup annotations' })
    await choice.waitFor()
    assert.equal(await choice.isChecked(), false)
    await assertNoOverflow(workspace, 'Annotation review')
    await workspace.getByRole('button', { name: 'Import new records' }).click()
    await comparison.getByText('Check the paired records again').waitFor()
    await upload()
    await choice.check()
    await workspace.getByRole('button', { name: 'Import and update 1 saved' }).click()
    await comparison.getByText(records[0].note).waitFor()
    await workspace.getByText('0 added · 0 duplicates skipped · 1 updated').waitFor()
    await workspace.getByRole('heading', { name: originalTitle }).waitFor()
    assert.equal(await search.inputValue(), 'paired records')
    // A second tab must invalidate both the import preview and a stale edit.
    await upload()
    await workspace.getByRole('button', { name: 'Import new records' }).waitFor()
    await comparison.getByRole('button', { name: /Edit collection/ }).click()
    await comparison.getByLabel('Personal note').fill('Local draft about paired records')
    const secondTab = await page.context().newPage()
    try {
      await secondTab.goto(origin + '/research-atlas/workspace')
      const other = secondTab.locator('main article').filter({ hasText: '8YW5' })
      await other.getByRole('button', { name: /Edit collection/ }).click()
      await other.getByLabel('Personal note').fill('Updated paired records in another tab')
      await other.getByRole('button', { name: 'Save changes' }).click()
      await workspace.getByRole('button', { name: 'Review again' }).waitFor()
      await comparison.getByText('Latest saved version').waitFor()
      assert.equal(await comparison.getByLabel('Personal note').inputValue(), 'Local draft about paired records')
      assert.equal(await comparison.getByRole('button', { name: 'Save changes' }).count(), 0)
      await comparison.getByRole('button', { name: 'Cancel' }).click()
      await comparison.getByText('Updated paired records in another tab').waitFor()
      await workspace.getByRole('button', { name: 'Review again' }).click()
      await choice.waitFor()
      assert.equal(await choice.isChecked(), false)
    } finally {
      await secondTab.close()
    }
    await backup.delete()
    console.log('Workspace continuity and annotations passed at ' + width + 'px')
    console.log('Collection restore passed at ' + width + 'px')
    console.log('Research workspace passed at ' + width + 'px')
  } finally {
    await workspace.close()
  }
  console.log('Agent structural atlas passed at ' + width + 'px')
}

async function checkResearchExports(page, width) {
  const section = page.getByRole('region', { name: 'Research export' })
  const save = async (name, ext) => {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      section.getByRole('button', { name, exact: true }).click(),
    ])
    assert.equal(file.suggestedFilename(), 'american-peptide-8YW4-8YW3.' + ext)
    const content = readFileSync(await file.path(), 'utf8')
    await file.delete()
    return content
  }
  const requested = []
  const track = request => {
    const path = new URL(request.url()).pathname
    if (path.includes('/structures/traces/')) requested.push(path.split('/').pop())
  }
  page.on('request', track)
  await page.goto(origin + '/research-atlas/structures?ids=8YW4,8YW3')
  await section.getByText(/8YW4 and 8YW3 .*1 shared paper/).waitFor()
  page.off('request', track)
  assert.deepEqual(requested.sort(), ['8YW3', '8YW4'], 'Only the selected pair should load')
  const full = page.getByRole('button', { name: 'Fullscreen', exact: true })
  await full.press('Enter')
  await page.getByRole('button', { name: 'Exit fullscreen' }).and(page.locator(':focus')).waitFor()
  await page.keyboard.press('Escape')
  await full.and(page.locator(':focus')).waitFor()
  await assertNoOverflow(page, 'Research export')
  const csv = await save('Comparison CSV', 'csv')
  const lines = csv.trim().split('\r\n')
  assert.equal(lines.length, 3)
  assert(lines[1].startsWith('"A","8YW4","Retatrutide","GIPR"'))
  assert(lines[2].startsWith('"B","8YW3","Retatrutide","GLP-1R"'))
  const bib = await save('BibTeX', 'bib')
  assert.equal(bib.match(/@article/g).length, 1)
  assert(bib.includes('PMID 39019866. PDB 8YW4, 8YW3'))
  const ris = await save('RIS', 'ris')
  assert.equal(ris.match(/TY  - JOUR/g).length, 1)
  assert(ris.includes('DO  - 10.1038/s41421-024-00700-0'))
  const figure = section.getByRole('button', { name: 'Figure SVG' })
  if (await figure.isEnabled()) {
    await page.getByRole('checkbox', { name: 'Ligand only' }).check()
    await page.getByRole('slider', { name: 'Rotate', exact: true }).press('ArrowRight')
    const paths = await page.locator('#model-8YW4 svg path, #model-8YW3 svg path').evaluateAll(
      nodes => nodes.map(p => p.getAttribute('d')))
    const svg = await save('Figure SVG', 'svg')
    const result = await page.evaluate(source => {
      const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
      return {
        invalid: doc.querySelectorAll('parsererror, script, foreignObject, image, [href], [class]').length,
        panels: doc.querySelectorAll('svg > svg').length,
        paths: Array.from(doc.querySelectorAll('svg > svg path'), p => p.getAttribute('d')),
      }
    }, svg)
    assert.equal(result.invalid, 0)
    assert.equal(result.panels, 2)
    assert.deepEqual(result.paths, paths)
    assert(svg.includes('Rotation 26°') && svg.includes('Ligand backbones only'))
    assert(svg.includes('PDB 8YW4') && svg.includes('PDB 8YW3'))
  } else {
    await section.getByText(/requires both coordinate sets/).waitFor()
  }
  console.log('Research downloads passed at ' + width + 'px')
}

const origin = process.env.CATALOG_SMOKE_ORIGIN ?? 'http://localhost:3000'
// Initial documents should carry the index and source links, never the
// raw coordinates. Record pre-compression sizes separately from JS budgets.
for (const path of ['/research-atlas/structures', '/research-atlas/structures/browse', '/catalog/retatrutide']) {
  const response = await fetch(origin + path)
  assert.equal(response.status, 200)
  const body = await response.text()
  assert(!body.includes('receptorSplit'), 'Inline trace on ' + path)
  console.log('Initial HTML bytes', path, Buffer.byteLength(body))
}
// Exercise the live MCP tool and the HTTP API against the same built site.
const mcpResponse = await fetch(origin + '/api/mcp', {
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'search_peptides', arguments: { query: 'Ozempic' } },
  }),
})
assert.equal(mcpResponse.status, 200)
const mcpBody = await mcpResponse.text()
const mcpData = mcpBody.split('\n').find((line) => line.startsWith('data: '))?.slice(6)
const mcpResult = JSON.parse(mcpData ?? mcpBody).result
const mcpSlugs = JSON.parse(mcpResult.content[0].text).peptides.map(({ slug }) => slug).sort()
assert(mcpSlugs.includes('semaglutide'))

const apiResponse = await fetch(origin + '/api/v2/catalog?q=Ozempic')
assert.equal(apiResponse.status, 200)
assert.equal(apiResponse.headers.get('cache-control'), 'private, no-store')
assert.deepEqual((await apiResponse.json()).peptides.map(({ slug }) => slug), mcpSlugs)

const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : {},
)

if (process.env.NEXT_PUBLIC_PLATFORM === 'android') {
  try {
    const redirect = await fetch(origin + '/go/absim-peptides', {
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    })
    assert.equal(redirect.status, 302)
    assert.equal(new URL(redirect.headers.get('location'), origin).pathname, '/catalog')

    const page = await browser.newPage()
    await page.goto(origin + '/us-peptides')
    await page.getByText('Reference edition', { exact: true }).waitFor()
    assert.equal(await page.locator('a[href^="/go/"]').count(), 0)
    await page.goto(origin + '/catalog/bpc-157')
    assert.equal(await page.locator('a[href^="/go/"]').count(), 0)
    assert.equal(await page.locator('footer.site-shell a[href="/us-peptides"]').count(), 0)
  } finally {
    await browser.close()
  }
  process.exit(0)
}

// The Agent is well below the fold. Only request the active artwork when
// the reader approaches the panel, and keep the form stable through a swap.
async function checkAgentArtwork(page, width) {
  const images = []
  const collect = request => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/signal-')) images.push(path)
  }
  page.on('request', collect)
  await page.goto(origin + '/explore')
  const panel = page.locator('#agent')
  const coast = panel.locator('[data-atlantic-coast]')
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(images, [], 'offscreen artwork fetched on initial load')
  const light = await page.locator('html').evaluate(el => el.classList.contains('light'))
  const themes = light ? ['light', 'dark'] : ['dark', 'light']
  const expected = []
  const initial = await panel.boundingBox()
  for (const theme of themes) {
    const path = `/signal-${theme}-${width <= 640 ? 768 : 1152}.avif`
    const loaded = page.waitForResponse(response => response.url() === origin + path)
    if (expected.length) {
      await page.getByRole('button', { name: `Switch to ${theme} mode` }).click()
    } else {
      await coast.scrollIntoViewIfNeeded()
    }
    const response = await loaded
    assert.equal(response.status(), 200)
    assert.equal(response.headers()['content-type'], 'image/avif')
    assert((await response.body()).length < 150_000, path + ' exceeds the artwork budget')
    expected.push(path)
    assert.deepEqual(images, expected)
    assert.equal((await panel.boundingBox()).height, initial.height)
  }
  page.off('request', collect)
}

// Read the server response without hydration so a client-only fallback cannot
// mask a missing table, citation or figure. Check layout once fonts settle.
async function checkMonographs() {
  const page = await browser.newPage({ javaScriptEnabled: false })
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  )
  const studyCards = {
    adipotide: ['22072637', 'Preclinical'],
    caerulein: ['43165142', 'Preclinical'],
    ghk: ['37035833', 'Preclinical'],
    gonadorelin: ['25890780', 'Clinical'],
    'leu-enkephalin': ['1207728', 'Preclinical'],
    'met-enkephalin': ['1901393', 'Preclinical'],
    somatostatin: ['14507421', 'Preclinical'],
    thymogen: ['1300740', 'Clinical'],
    vesugen: ['39518916', 'Preclinical'],
    vilon: ['12420071', 'Preclinical'],
    'angiotensin-i': ['42134073', 'Preclinical'],
    bradykinin: ['41178473', 'Preclinical'],
    bronchogen: ['21240358', 'Preclinical'],
    buserelin: ['2109679', 'Preclinical'],
    dermorphin: ['25376170', 'Preclinical'],
    dihexa: ['25674052', 'Preclinical'],
    'neurokinin-b': ['41953732', 'Preclinical'],
    neurotensin: ['42976971', 'Preclinical'],
    sermorelin: ['34665524', 'Preclinical'],
    'substance-p': ['42932923', 'Preclinical'],
    'pt-141': ['31599840', 'Clinical'],
    leuprolide: ['36404242', 'Clinical'],
    'gastrin-17': ['42438996', 'Preclinical'],
    abarelix: ['20053189', 'Preclinical'],
    'angiotensin-iii': ['35489649', 'Preclinical'],
    'angiotensin-iv': ['39857655', 'Preclinical'],
    anserine: ['42776684', 'Preclinical'],
    balenine: ['40077698', 'Preclinical'],
    'secretin-16129665': ['42887002', 'Preclinical'],
    'neurokinin-a': ['42779250', 'Preclinical'],
    ganirelix: ['41142490', 'Clinical'],
    sincalide: ['34874343', 'Clinical'],
    'cjc-1295-with-dac': ['16352683', 'Clinical'],
    'thymosin-alpha-1': ['36056913', 'Clinical'],
    nafarelin: ['1531576', 'Clinical'],
    'apelin-13': ['37716542', 'Preclinical'],
    oxytocin: ['37460365', 'Clinical'],
    'melanotan-2': ['37478579', 'Clinical'],
    'ghrp-2': ['15645295', 'Clinical'],
    kassinin: ['11245256', 'Preclinical'],
    'ara-290': ['32674280', 'Clinical'],
    argireline: ['23417317', 'Preclinical'],
    'melanotan-1': ['25230094', 'Clinical'],
    triptorelin: ['35947347', 'Clinical'],
    ghrelin: ['25785049', 'Preclinical'],
    vip: ['36044317', 'Preclinical'],
    elabela: ['32686917', 'Preclinical'],
    glucagon: ['39614598', 'Clinical'],
    histrelin: ['26683629', 'Clinical'],
    desmopressin: ['40728007', 'Clinical'],
    exenatide: ['28910237', 'Clinical'],
    octreotide: ['19704057', 'Clinical'],
    lanreotide: ['25014687', 'Clinical'],
    teriparatide: ['11346808', 'Clinical'],
    terlipressin: ['33657294', 'Clinical'],
    carbetocin: ['29949473', 'Preclinical'],
    goserelin: ['25738668', 'Clinical'],
    vasopressin: ['18305265', 'Clinical'],
    'angiotensin-ii': ['28528561', 'Clinical'],
  }
  async function visit(path) {
    const response = await page.goto(origin + path)
    assert.equal(response.status(), 200, path)
    assert.doesNotMatch(await page.locator('main h1').first().textContent(), /  /)
    assert.doesNotMatch(await page.locator('main').innerText(), /Graphic by AmericanPeptide.com/)
    assert.equal(new URL(page.url()).pathname, path)
    const slug = path.split('/').at(-1)
    const study = {
      ...studyCards,
      pinealon: ['22567179', 'Preclinical'],
      carnosine: ['43108190', 'Preclinical'],
      petrelintide: ['41217931', 'Clinical'],
      tesamorelin: ['25038357', 'Clinical'],
      amylin: ['30919775', 'Preclinical'],
      glutathione: ['37404670', 'Preclinical'],
      'ss-31': ['38602181', 'Clinical'],
      semax: ['29798983', 'Clinical'],
      selank: ['26356395', 'Clinical'],
      dsip: ['265572', 'Preclinical'],
      kpv: ['18061177', 'Preclinical'],
      'kisspeptin-10': ['41301510', 'Clinical'],
      'ghrp-6': ['41327290', 'Preclinical'],
      hexarelin: ['37710348', 'Preclinical'],
      pramlintide: ['38493922', 'Clinical'],
      ipamorelin: ['9849822', 'Preclinical'],
      cagrilintide: ['34798060', 'Clinical'],
      liraglutide: ['26284720', 'Clinical'],
      survodutide: ['38330987', 'Clinical'],
      eloralintide: ['41207310', 'Clinical'],
      mazdutide: ['40421736', 'Clinical'],
      semaglutide: ['33567185', 'Clinical'],
      tirzepatide: ['35658024', 'Clinical'],
      retatrutide: ['43001755', 'Clinical'],
      'bpc-157': ['14554208', 'Preclinical'],
      'ghk-cu': ['37062921', 'Preclinical'],
      'tb-500': ['38382158', 'Preclinical'],
      epitalon: ['40908429', 'Preclinical'],
      'mots-c': ['25738459', 'Preclinical'],
    }[slug]
    const atlantic = study && path === '/catalog/' + slug
    if (atlantic) {
      const [pmid, tier] = study
      const hero = page.locator('.atlantic-hero')
      const record = JSON.parse(readFileSync(new URL('../data/compounds/' + slug + '.json', import.meta.url), 'utf8'))
      assert.equal(await hero.locator('h1').textContent(), record.name)
      assert.equal(await hero.locator('figure[aria-describedby="map-notes"]').count(), 1)
      assert.equal(await hero.locator('#map-notes').count(), 1)
      assert.equal(await hero.locator('.atlantic-tier').getByText(tier, { exact: true }).count(), 1, slug + ' evidence tier')
      const notes = hero.locator('.atlantic-notes')
      const links = await notes.locator('a').evaluateAll(nodes => nodes.map(a => a.href))
      const trial = {
        tirzepatide: ['2,539', '72 weeks', '−20.9%', '−3.1%', 'treatment-regimen'],
        retatrutide: ['445', '68 weeks', '−23.7%', '−4.6%', 'treatment-policy'],
        liraglutide: ['846', '56 weeks', '−6.0%', '−2.0%', 'type 2 diabetes'],
        cagrilintide: ['706', '26 weeks', '−10.8%', '−3.0%', 'trial product'],
        survodutide: ['387', '46 weeks', '−14.9%', '−2.8%', 'modified intention-to-treat'],
        eloralintide: ['263', '48 weeks', '−20%', '−0.4%', 'efficacy estimand'],
        mazdutide: ['610', '32 weeks', '−12.55%', '+0.45%', 'treatment-policy'],
      }[slug]
      const featured = trial || Object.hasOwn(studyCards, slug) || [
        'semaglutide', 'bpc-157', 'humanin', 'll-37', 'nad-plus',
        'ghk-cu', 'tb-500', 'mots-c', 'epitalon', 'ipamorelin', 'kpv',
        'kisspeptin-10', 'ghrp-6', 'hexarelin', 'pramlintide',
        'semax', 'selank', 'dsip', 'pinealon', 'ss-31', 'glutathione',
        'carnosine', 'petrelintide', 'tesamorelin', 'amylin',
      ].includes(slug)
      const card = hero.locator('.study-reading')
      assert.equal(await card.count(), featured ? 1 : 0, slug + ' featured study')
      const citation = (featured ? card.locator('.study-citation') : notes).locator('a[href="https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/"]')
      assert(await citation.isVisible(), slug + ' study source')
      const reader = [
        'somatostatin', 'vesugen',
        'semaglutide', 'bpc-157', 'ghk-cu', 'tirzepatide', 'retatrutide',
        'tb-500', 'mots-c', 'epitalon', 'semax', 'dsip',
        'selank', 'ipamorelin', 'kpv', 'ss-31', 'glutathione',
        'pt-141', 'cagrilintide', 'liraglutide', 'oxytocin', 'sermorelin',
      ].includes(slug)
      if (reader) {
        assert.equal(await hero.locator('[data-reader]').getAttribute('data-reader'), slug)
        assert.equal(await hero.locator('.map-legend button').first().isVisible(), true)
        assert.equal(await card.locator('.journal-reading dt').count(), 3)
        const ref = card.locator('.reader-ref')
        assert((await ref.getAttribute('aria-label')).includes(await ref.innerText()))
        assert.equal(await hero.locator('figcaption#map-notes').count(), 1)
        assert.equal(await card.locator('a[href="#references"]').count(), 1)
      }
      assert.equal(await hero.locator('[data-reader]').count(), reader ? 1 : 0)
      if (reader) assert.equal(await card.locator('.reader-ref').getAttribute('href'), await citation.getAttribute('href'))
      if (trial) {
        const text = await card.innerText()
        for (const value of trial) assert(text.includes(value), slug + ' trial missing ' + value)
      }
      if (featured) {
        assert(await card.locator('.study-limit').isVisible(), slug + ' study limitation')
        assert(await card.locator('a[href="#evidence"]').isVisible(), slug + ' study findings')
      }
      if (record.approvalStatus.unavailable) {
        assert.equal(await hero.getByText('FDA status unresolved', { exact: true }).count(), 1)
        assert.equal(await notes.getByText(/Drugs@FDA/).count(), 0)
      } else {
        assert(links.includes(record.approvalStatus.source), slug + ' approval source')
      }
      if (record.compoundingStatus.unavailable) {
        assert((await notes.innerText()).includes(record.compoundingStatus.reason))
        assert.equal(await notes.locator('time').count(), 0)
      } else {
        assert(links.includes(record.compoundingStatus.source))
        assert.equal(await notes.locator('time').getAttribute('datetime'), record.compoundingStatus.asOf)
      }
      assert(await page.locator('.atlantic-actions a[href^="#"]').evaluateAll(nodes =>
        nodes.length > 0 && nodes.every(a => document.getElementById(a.hash.slice(1)))))
    }
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 375, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await assertNoOverflow(page, path)
      if (atlantic) {
        const map = page.locator('.atlantic-hero figure[aria-describedby="map-notes"]')
        const clearance = await map.locator('a[aria-haspopup="dialog"]').evaluate(link =>
          link.lastElementChild.getBoundingClientRect().top - link.firstElementChild.getBoundingClientRect().bottom)
        assert(clearance >= -1, slug + ' map label overlaps the drawing at ' + width)
        const controls = map.getByRole('button', { name: /^Download molecular map as (SVG|PNG)$/ })
        const [svg, png] = await controls.evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().toJSON()))
        assert(svg && png && svg.width === png.width && svg.width >= 44 && svg.height >= 44 && png.height >= 44
          && svg.top === png.top && svg.right < png.left, slug + ' map downloads at ' + width)
      }
    }
    const emptyHeaders = await page.locator('main th').evaluateAll(cells =>
      cells.filter(cell => !cell.textContent.trim()).length,
    )
    assert.equal(emptyHeaders, 0, path + ' empty table headers')
    assert.equal(await page.getByText('Photo pending', { exact: true }).count(), 0, path)
  }

  async function checkShareCard(path) {
    const card = await fetch(origin + path + '/opengraph-image')
    assert.equal(card.headers.get('content-type'), 'image/png')
    const png = Buffer.from(await card.arrayBuffer())
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], path + ' share card')
  }

  await visit('/')
  assert.equal(await page.locator('form[action="/catalog"] input[name="q"]').count(), 1)
  assert.equal(await page.locator('.home-intro figure').count(), 1)
  await visit('/explore')
  assert.equal(await page.locator('[aria-labelledby="atlas-title"] li').count(), 20)
  const coast = page.locator('main [data-atlantic-coast][aria-hidden="true"]')
  assert(await coast.isVisible())
  assert.equal(await page.locator('#agent a[href^="/research?"]').count(), 0)
  assert.equal(await page.locator('#agent button[name="q"]').count(), 3)
  const share = await fetch(origin + '/opengraph-image')
  assert.equal(share.headers.get('content-type'), 'image/png')
  const image = Buffer.from(await share.arrayBuffer())
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1200, 630])
  const gh = ['ipamorelin', 'cjc-1295-with-dac', 'cjc-1295-no-dac', 'tesamorelin', 'sermorelin']
  for (const slug of [...gh, 'bpc-157', 'ghk-cu', 'tb-500', 'mots-c', 'epitalon', 'semax', 'selank', 'dsip', 'pt-141', 'kpv', 'cagrilintide', 'aod-9604']) {
    const folder = gh.includes(slug) ? 'gh' : 'atlas'
    await visit('/catalog/' + slug)
    await checkShareCard('/catalog/' + slug)
    assert.equal(await page.locator('main img[src="/glass-chain.jpg"]').count(), 0)
    const map = page.locator(`main figure a[href="/graphics/${folder}/${slug}-map.svg"]`)
    const count = await map.locator('svg[role="img"] circle[fill^="var"]').count()
    assert(count > 0 && (await map.innerText()).includes(count + ' heavy atoms'), slug + ' molecular map')
    const kind = gh.includes(slug) ? 'receptor' : 'mechanism'
    const art = page.locator(`main figure img[src="/graphics/${folder}/${slug}-${kind}.svg"]`)
    assert(await art.evaluate(img => img.naturalWidth > 0 && img.alt.length > 0), slug + ' ' + kind)
    assert.equal(await page.locator(`main [data-download="${slug}-evidence"] svg[role="img"]:visible`).count(), 1)
  }
  for (const slug of ['glutathione', 'ss-31']) {
    await visit('/catalog/' + slug)
  }
  async function checkFigure(kind) {
    const source = page.locator('main [data-download="incretin-' + kind + '"]')
    assert.equal(await page.locator('main [data-download][hidden]').count(), 1)
    assert.equal(await source.count(), 1)
    assert(await source.isHidden())
    assert.equal(await source.locator('svg[width="1200"][height="800"]').count(), 1)
    const figure = page.locator('main figure[data-figure="' + kind + '"]')
    assert.equal(await figure.count(), 1)
    assert.equal(await figure.locator('svg[role="img"]:visible').count(), 3)
    assert.equal(await figure.locator('figcaption').count(), 1)
    assert.equal(await page.locator('main metadata').count(), 0)
    assert.equal(await source.locator('..').locator('[aria-label^="Download "][aria-label$=" as SVG"]').count(), 1)
  }
  for (const slug of ['liraglutide', 'survodutide', 'eloralintide', 'mazdutide', 'kisspeptin-10', 'ghrp-6', 'hexarelin', 'pramlintide']) {
    await visit('/catalog/' + slug)
  }
  for (const slug of ['pinealon', 'carnosine', 'petrelintide', 'amylin']) {
    await visit('/catalog/' + slug)
  }
  for (const slug of Object.keys(studyCards)) {
    if (!gh.includes(slug) && slug !== 'pt-141') await visit('/catalog/' + slug)
  }
  let outline
  for (const [slug, study, values] of [
    ['semaglutide', 'STEP 1', ['−16.9%', '−14.9%', '−2.4%']],
    ['tirzepatide', 'SURMOUNT-1', ['−22.5%', '−20.9%', '−2.4%']],
    ['retatrutide', 'TRIUMPH-4', ['−28.7%', '−23.7%', '−2.1%']],
  ]) {
    await visit('/catalog/' + slug)
    assert.equal(await page.locator('main img[src="/glass-chain.jpg"]').count(), 0)
    const cognition = page.locator('#questions details').filter({ hasText: 'brainmaxxing' })
    assert.equal(await cognition.count(), 1)
    const answers = page.locator('#questions details').filter({ has: page.locator('a') })
    assert.equal(await answers.count(), 3)
    const schema = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes =>
      nodes.map(node => JSON.parse(node.textContent)).find(data => data['@type'] === 'FAQPage'))
    for (const answer of await answers.all()) {
      const text = await answer.locator('p').textContent()
      assert(schema.mainEntity.some(item => item.acceptedAnswer.text === text))
    }
    const headings = page.locator('main h2')
    await checkFigure('trials')
    for (const kind of ['map', 'mechanism', 'evidence']) {
      assert.equal(await page.locator(`main [data-download="${slug}-${kind}"]:visible`).count(), 1)
    }
    assert.equal(await page.locator('#mechanism [data-figure="receptors"] svg').count(), 1)
    const titles = (await headings.allTextContents()).map(label => label.replace(new RegExp(slug, 'i'), 'Compound'))
    outline ??= titles
    assert.deepEqual(titles, outline)
    assert.equal(await page.locator('#latest-research h3').filter({ hasText: 'Recent trials' }).count(), 1)
    assert(await page.locator('#latest-research a[href*="clinicaltrials.gov/study/"]').count() > 0)
    assert.equal(await page.locator('#trial-comparison h3').textContent(), 'Mean change in body weight')
    assert.equal(await page.locator('main h2:not([class="text-h2"])').count(), 0)
    const retired = await page.locator('main [class]').evaluateAll(nodes =>
      nodes.flatMap(node => [...node.classList]).filter(token =>
        /(?:^|:)(?:text-\[\d+px\]|text-ink\/|text-ink-subtle|rounded-(?:lg|[23]?xl)|border-b-2$)/.test(token)))
    assert.deepEqual(retired, [], slug + ' monograph styles')
    assert.deepEqual(await page.getByRole('navigation', { name: 'On this monograph' }).locator('a').allTextContents(), await headings.allTextContents())
    const record = JSON.parse(readFileSync(new URL('../data/compounds/' + slug + '.json', import.meta.url), 'utf8'))
    assert.equal(await page.locator('[data-compound-identity] details figure circle[data-residue]').count(), record.sequence.value.length)
    const dates = await page.locator('main p').filter({ hasText: /^Last verified/ })
      .locator('time').evaluateAll(times => times.map(time => time.dateTime))
    assert.deepEqual(dates, [record.lastVerified, record.lastVerified], slug + ' header and dossier')

    for (const [label, host, items] of [
      ['Recent papers', 'pubmed.ncbi.nlm.nih.gov', record.pmids.items],
      ['Trials listed', 'clinicaltrials.gov', record.trials.items],
    ]) {
      const links = page.locator('#specification li a[href^="https://' + host + '/"]')
      const count = await links.count()
      assert.equal(count, items.length, slug + ' listed ' + label)
      const stat = page.locator('main dt').filter({ hasText: label }).locator('+ dd')
      assert.deepEqual(await stat.allTextContents(), count ? [String(count)] : [], slug + ' ' + label)
    }

    const table = page.locator('#estimands table').filter({ has: page.locator('caption', { hasText: study }) })
    const panel = page.locator('#trial-comparison svg[data-study="' + slug + '"]')
    const chartTable = page.locator('#trial-comparison table[data-study="' + slug + '"]')
    assert.equal(await table.locator('tbody tr').count(), await panel.locator('[data-row]').count())
    assert.deepEqual(await chartTable.locator('tbody tr').allTextContents(), await table.locator('tbody tr').allTextContents())
    assert.deepEqual(await panel.locator('[data-row] text:last-of-type').allTextContents(), values)
    // Catalog monographs carry no sourcing: no "Where to source" block, no
    // sources panel, no /sources link. Sourcing lives in the vendor directory.
    assert.equal(await page.locator('#source-overview, #sources').count(), 0, slug + ' sourcing section')
    assert.equal(await page.locator('main a[href^="/sources/"]').count(), 0, slug + ' source link')
    assert.match(await page.title(), /^[A-Za-z]+ \(.+\) — Trial data$/)
    assert.equal(await page.locator('#estimands h2').textContent(), 'Two ways to read the same trial')
    assert.equal(await page.locator('#evidence #estimands').count(), 0)
    assert.equal(await page.locator('#estimands + section#trial-comparison [data-figure="trials"]').count(), 1)
    assert.equal(await table.locator('thead th').last().textContent(), 'mean change from baseline')
    assert.deepEqual(await table.locator('tbody th').allTextContents(), ['Efficacy estimand', 'Treatment-regimen estimand', slug === 'semaglutide' ? 'Placebo (treatment-regimen)' : 'Placebo (efficacy)'])
    assert.deepEqual(await table.locator('tbody td').allTextContents(), values)
    const site = record.sequence.modifications.residues.find(item => typeof item !== 'string')
    const grid = page.locator('.sequence-grid')
    assert.equal((await grid.locator('button span:nth-child(2)').allTextContents()).join(''), record.sequence.value)
    assert.equal(await grid.locator('[data-site="acylated"] span:last-child').textContent(), String(site.local))
    const residue = 'Lys' + site.local
    const note = await page.locator('p').filter({ hasText: 'Catalog note:' }).first().textContent()
    const caption = await page.locator('[data-figure="structure"] figcaption').first().textContent()
    const spec = await page.locator('#specification tr').filter({ hasText: 'Modifications' }).textContent()
    for (const text of [note, caption, spec]) assert(text.includes(residue), slug + ' ' + text)
    assert.equal(await page.locator('#specification a[href="/glp-1#compounding-503a"]').count(), 1)
    if (slug === 'retatrutide') {
      const canonical = record.sequence.modifications.cTerm
      assert.equal((await page.locator('main').innerText()).split(canonical).length, 2)
      assert.equal(await page.locator('#specification tr').filter({ hasText: 'C-terminus' }).locator('td').first().textContent(), canonical)
      const noteTerm = page.locator('p').filter({ hasText: 'Catalog note:' }).locator('abbr')
      assert.equal(await noteTerm.getAttribute('title'), canonical)
      for (const kind of ['modifications', 'structure']) {
        const figure = page.locator('[data-figure="' + kind + '"]').first()
        assert.equal(await figure.locator('figcaption abbr').getAttribute('title'), canonical)
        assert.equal(await figure.locator('svg [aria-label]').getAttribute('aria-label'), canonical)
        assert.equal(await figure.locator('figcaption abbr').textContent(), await noteTerm.textContent())
        assert.equal(await figure.locator('svg [aria-label]').textContent(), await noteTerm.textContent())
      }
      assert.equal(await page.locator('#evidence li a[href*="pubmed"]').count(), 6)
    }
  }

  await visit('/compare/cjc-1295-vs-ipamorelin')
  await visit('/compare/semaglutide-vs-tirzepatide')
  assert.equal(await page.getByRole('rowheader', { name: 'Acylation' }).count(), 0)
  assert.equal(await page.getByRole('heading', { name: 'Receptor activity across three incretins' }).count(), 1)
  const cards = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Key clinical trials' }) })
    .locator('p').filter({ hasText: / · n=.+ · .+ — / })
  await checkFigure('receptors')
  assert.equal(await cards.count(), 6)
  for (const text of await cards.allTextContents()) assert.match(text, /estimand\).* — −?\d/)
  for (const [kind, count] of [['receptors', 3], ['structure', 2]]) {
    const figures = page.locator('main [data-figure="' + kind + '"] svg')
    assert.equal(await figures.count(), count, kind)
    for (const tag of ['title', 'desc']) {
      const labels = await figures.locator(tag).allTextContents()
      assert.equal(labels.filter(label => label.trim()).length, count, kind + ' ' + tag)
    }
  }
  for (const ids of ['semaglutide,tirzepatide', 'ghk-cu,tb-500', 'pramlintide,kisspeptin-10', 'semax,selank', 'petrelintide,amylin']) {
    const path = '/catalog/compare?ids=' + ids
    await page.goto(origin + path)
    const columns = page.locator('[data-study-pair] article')
    assert.equal(await columns.count(), 2, path)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await assertNoOverflow(page, path)
      assert(await columns.evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)), path)
    }
  }
  // These three guides previously linked only to each other.
  for (const [source, guide] of [
    ['/catalog/bpc-157', '/bpc-157'],
    ['/catalog/tb-500', '/thymosin-beta-4'],
    ['/catalog/thymosin-beta-4', '/thymosin-beta-4'],
    ['/research-areas/immune-inflammation', '/immune-peptides'],
  ]) {
    await page.goto(origin + source)
    assert(await page.locator(`main a[href="${guide}"]`).first().isVisible(), source + ' guide link')
  }
  await visit('/glp-1')
  await checkFigure('receptors')
  await page.goto(origin + '/glp-1#compounding-503a')
  assert.equal(await page.locator('h2#compounding-503a:target').count(), 1)
  const glossary = await page.goto(origin + '/glossary/gravymode')
  assert.equal(glossary.status(), 200)
  assert.equal(new URL(page.url()).pathname, '/glossary/gravimetric-analysis')
  assert.equal(await page.locator('a[href="/tools/coa-decoder#mass-lab"]').count(), 1)
  // Every deposited structure remains reachable without hydration, even
  // if the archive was unavailable when the preview was built.
  for (const [slug, count] of Object.entries({
    semaglutide: 1, tirzepatide: 2, retatrutide: 3, 'melanotan-1': 2, somatropin: 2, somatostatin: 2,
  })) {
    await page.goto(origin + '/catalog/' + slug)
    const card = page.locator('section[aria-labelledby="profile-3d"]')
    const deposits = await card.locator('a[href^="https://www.rcsb.org/structure/"]').evaluateAll(links =>
      links.map(link => link.pathname.split('/').at(-1)))
    assert.equal(deposits.length, count, slug)
    assert.equal(await card.locator('a[href^="https://pubmed.ncbi.nlm.nih.gov/"]').count(), count)
    const pairs = await card.locator('a[href^="/research-atlas/structures?ids="]').evaluateAll(links =>
      links.map(link => new URL(link.href).searchParams.get('ids').split(',')))
    assert.deepEqual(pairs.map(pair => pair[0]), deposits)
    assert(pairs.every(([left, right]) => right && left !== right))
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      assert(await card.evaluate(node => {
        const box = node.getBoundingClientRect()
        return box.left >= 0 && box.right <= innerWidth && node.scrollWidth <= node.clientWidth + 1
      }), slug + ' structure preview overflow at ' + width)
    }
  }
  console.log('3D profile links and layout passed at 375px and 1440px')
  await page.close()
  console.log('Featured monographs and comparison passed without JavaScript at 320px, 375px and 1280px')
}

try {
  await checkMonographs()
  for (const viewport of [{ width: 375, height: 640 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport })
    try {
      await context.route('**/*', (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
      )

      const page = await context.newPage()
      const lookups = []
      await page.route('**/api/pubchem?*', route => {
        lookups.push(new URL(route.request().url()).searchParams.get('name'))
        return route.fulfill({ status: 200, json: { compounds: [{ cid: 123, name: 'Mock compound result' }] } })
      })
      await page.goto(origin + '/catalog')
      await page.getByRole('button', { name: 'I understand', exact: true }).click()

      await page.getByRole('heading', { name: 'Research peptides catalog' }).waitFor()
      await assertNoOverflow(page, '/catalog')
      const footer = page.locator('footer.site-shell')
      for (const name of ['Explore', 'Research tools', 'Company']) {
        assert.equal(await footer.getByRole('navigation', { name: 'Footer · ' + name, exact: true }).count(), 1)
      }
      const company = footer.getByRole('navigation', { name: 'Footer · Company', exact: true })
      assert.equal(await company.getByRole('link', { name: 'Privacy policy', exact: true }).getAttribute('href'), '/privacy')
      assert.equal(await footer.locator('a[href*="github.com"]').count(), 0)
      const supplierGuide = footer.getByRole('link', { name: 'Looking to buy peptides? Compare U.S. suppliers', exact: true })
      assert.equal(await supplierGuide.getAttribute('href'), '/us-peptides')
      const footerCopy = await footer.innerText()
      assert.match(footerCopy, /© \d{4} American Peptide/)
      assert.match(footerCopy, /Research and education only/)
      assert.match(footerCopy, /No medical advice/)
      assert(await footer.locator('a').evaluateAll(links => links.every(link => link.getBoundingClientRect().height >= 44)))
      const search = page.getByRole('searchbox', { name: 'Search name, alias, or sequence' })
      const searchBox = await search.boundingBox()
      assert(searchBox && searchBox.y >= 0 && searchBox.y + searchBox.height <= viewport.height)
      assert.equal(await page.evaluate(() => window.scrollY), 0)

      const papers = page.getByRole('combobox', { name: 'Featured paper', exact: true })
      await papers.selectOption('lab')
      await search.fill('GHK-Cu')
      const copper = page.locator('.catalog-entry').filter({ has: page.locator('#result-ghk-cu') })
      await copper.locator('a[href="https://pubmed.ncbi.nlm.nih.gov/37062921/"]').waitFor()
      assert.equal(new URL(page.url()).searchParams.get('study'), 'lab')
      await papers.selectOption('human')
      await copper.waitFor({ state: 'hidden' })
      await page.getByRole('button', { name: 'Clear filters', exact: true }).click()
      assert.equal(new URL(page.url()).searchParams.has('study'), false)
      const research = page.getByRole('button', { name: 'Explore the research' })
      const floor = page.getByRole('combobox', { name: 'Evidence floor' })
      assert.equal(await floor.isVisible(), false)
      await research.press('Enter')
      for (const [tier, slug] of [['clinical', 'semax'], ['preclinical', 'dsip']]) {
        await floor.selectOption(tier)
        await page.locator('#result-' + slug).waitFor()
        assert.equal(new URL(page.url()).searchParams.get('floor'), tier)
        assert.equal(await page.locator('#result-' + slug).getAttribute('href'), '/catalog/' + slug)
        assert.equal(await page.locator('li [data-floor]:not([data-floor="' + tier + '"])').count(), 0)
        assert(await page.locator('li [data-floor="' + tier + '"]').count() > 0)
      }
      await page.getByRole('button', { name: 'Remove filter: Evidence floor · Preclinical' }).click()
      assert.equal(await floor.inputValue(), '')

      const filters = page.getByRole('button', { name: /^Filters/ })
      await filters.click()
      await page.getByRole('combobox', { name: 'US status' }).selectOption('yes')
      await page.getByRole('spinbutton', { name: 'Minimum mass (Da)' }).fill('4000')
      await assertNoOverflow(page, '/catalog with filters open')
      await filters.click()
      await page.getByRole('link', { name: 'View Semaglutide', exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: 'View Retatrutide', exact: true }).count(), 0)
      await page.getByRole('button', { name: 'Remove filter: FDA-approved' }).click()
      await page.getByRole('link', { name: 'View Retatrutide', exact: true }).waitFor()
      await page.getByRole('button', { name: 'Clear filters', exact: true }).click()

      const evidence = page.getByRole('combobox', { name: 'Evidence source' })
      const phase = page.getByRole('combobox', { name: 'Highest listed phase' })
      await evidence.selectOption('both')
      await phase.selectOption('3')
      const result = page.getByRole('link', { name: 'View Retatrutide', exact: true })
      await result.waitFor()
      assert.equal(await result.getAttribute('href'), '/catalog/retatrutide')
      const filtered = new URL(page.url()).searchParams
      assert.equal(filtered.get('evidence'), 'both')
      assert.equal(filtered.get('phase'), '3')
      assert.equal(await page.getByRole('link', { name: 'View Semaglutide', exact: true }).count(), 0)
      await assertNoOverflow(page, '/catalog with evidence filters')
      await page.getByRole('button', { name: 'Remove filter: Phase 3' }).click()
      await page.getByRole('link', { name: 'View Semaglutide', exact: true }).waitFor()
      await page.getByRole('button', { name: 'Clear filters', exact: true }).click()
      assert.equal(await evidence.inputValue(), '')
      assert.equal(await phase.inputValue(), '')

      const area = page.getByRole('combobox', { name: 'Research area' })
      const mechanism = page.getByRole('combobox', { name: 'Mechanism' })
      await area.selectOption('weight-loss')
      await mechanism.fill('glp1')
      await page.getByRole('combobox', { name: 'US status' }).selectOption('yes')
      await page.getByRole('link', { name: 'View Semaglutide', exact: true }).waitFor()
      assert.equal(await result.count(), 0)
      await assertNoOverflow(page, '/catalog with discovery filters')
      await page.getByRole('button', { name: 'Clear filters', exact: true }).click()
      assert.equal(await area.inputValue(), '')
      assert.equal(await mechanism.inputValue(), '')

      const searchStart = performance.now()
      await search.fill('no-such-compound')
      await page.getByText('No results for “no-such-compound”', { exact: true }).waitFor()
      const searchMs = performance.now() - searchStart
      const scriptBytes = await page.evaluate(() =>
        performance.getEntriesByType('resource')
          .filter(({ name }) => new URL(name).pathname.startsWith('/_next/static/') && name.endsWith('.js'))
          .reduce((total, resource) => total + resource.encodedBodySize, 0),
      )
      console.log(`Catalog ${viewport.width}px: ${searchMs.toFixed(0)} ms search smoke, ${scriptBytes} encoded script bytes`)
      await page.getByRole('button', { name: 'Clear filters', exact: true }).click()
      assert.equal(await search.inputValue(), '')
      await search.fill('Alamethicin')
      const recover = page.getByRole('button', { name: 'Look up “Alamethicin” in PubChem' })
      await recover.waitFor()
      assert.deepEqual(lookups, [])
      await recover.click()
      await page.getByRole('heading', { name: 'Mock compound result' }).first().waitFor()
      assert.deepEqual(lookups, ['Alamethicin'])
      await assertNoOverflow(page, 'PubChem fallback')
      await search.fill('BPC-157')
      await page.getByRole('link', { name: 'View BPC-157', exact: true }).waitFor()
      await page.getByRole('link', { name: 'View Semaglutide', exact: true }).waitFor({ state: 'hidden' })
      if (viewport.width === 375) await page.getByRole('button', { name: 'Table view' }).click()
      const resultLink = page.getByRole('link', { name: 'View BPC-157', exact: true })
      assert.equal(await resultLink.getAttribute('href'), '/catalog/bpc-157')
      await resultLink.press('Enter')
      await page.waitForURL(origin + '/catalog/bpc-157')
      await page.getByRole('button', { name: 'Add to comparison' }).press('Enter')
      await page.getByRole('link', { name: 'Back to results' }).press('Enter')
      await page.waitForFunction(() => document.activeElement?.id === 'result-bpc-157')
      assert.equal(await search.inputValue(), 'BPC-157')
      await page.getByRole('button', { name: 'Compare BPC-157', exact: true, pressed: true }).waitFor()
      await resultLink.press('Enter')
      await page.getByRole('link', { name: 'Back to results' }).waitFor()
      await page.goBack()
      await page.waitForFunction(() => document.activeElement?.id === 'result-bpc-157')
      await page.getByRole('button', { name: 'Remove filter: Search “BPC-157”' }).click()
      assert.equal(await search.inputValue(), '')

      await search.fill('Semaglutide')
      await page.getByRole('button', { name: 'Compare Semaglutide', exact: true, pressed: false }).click()
      const preview = page.locator('section[aria-label="Comparison"]')
      await preview.locator('summary').click()
      assert.equal(await preview.locator('figcaption [data-floor]').count(), 2)
      await assertNoOverflow(page, 'Comparison preview')
      await page.getByRole('link', { name: 'Compare 2 compounds', exact: true }).click()
      await page.waitForURL(origin + '/catalog/compare?ids=bpc-157,semaglutide')
      await page.getByRole('heading', { level: 1, name: 'BPC-157 vs Semaglutide', exact: true }).waitFor()

      assert.equal(await page.locator('footer a[href^="/buy"]').count(), 0)
      await page.goto(origin + '/catalog/compare?ids=semaglutide,tirzepatide&area=weight-loss&mechanism=GLP-1&fda=yes')
      await page.getByText(/GLP-1R across all selections/).waitFor()
      const picker = page.locator('#find-compounds')
      await picker.getByRole('combobox', { name: 'Evidence floor' }).selectOption('clinical')
      await picker.getByRole('combobox', { name: 'Highest listed phase' }).selectOption('4')
      await picker.getByRole('button', { name: 'Filter matches' }).click()
      await page.waitForURL(url => url.searchParams.get('phase') === '4')
      await picker.getByRole('link', { name: '+ Liraglutide' }).click()
      await page.waitForURL(url => url.searchParams.get('ids') === 'semaglutide,tirzepatide,liraglutide')
      assert.equal(new URL(page.url()).searchParams.get('mechanism'), 'GLP-1')
      assert.equal(new URL(page.url()).searchParams.get('floor'), 'clinical')
      await assertNoOverflow(page, 'Three-way comparison with discovery filters')

      await page.goto(origin + '/catalog?q=Ozempic&category=metabolic&utm_source=smoke#catalog')
      await page.waitForFunction(() => document.querySelector('input[type=search]')?.value === 'Ozempic')
      await page.getByRole('link', { name: 'View Semaglutide', exact: true }).waitFor()
      const category = page.getByRole('combobox', { name: 'Category' })
      assert.equal(await category.inputValue(), 'metabolic')
      await category.selectOption('')
      assert.equal(new URL(page.url()).searchParams.get('category'), null)
      await page.goBack()
      await page.waitForURL('**/catalog?q=Ozempic&category=metabolic&utm_source=smoke#catalog')
      await page.reload()
      await page.waitForFunction(() => document.querySelector('input[type=search]')?.value === 'Ozempic')
      await page.getByRole('button', { name: 'Clear filters', exact: true }).click()
      assert.equal(new URL(page.url()).search, '?utm_source=smoke')
      assert.equal(new URL(page.url()).hash, '#catalog')

      // Punctuation-free names match, and a misspelling offers the closest profiles.
      await page.goto(origin + '/catalog?q=bpc%20157#catalog')
      await page.getByRole('link', { name: 'View BPC-157', exact: true }).waitFor()
      await page.goto(origin + '/catalog?q=smaglutide#catalog')
      const closest = page.getByRole('navigation', { name: 'Closest catalog entries' })
      assert.equal(await closest.getByRole('link', { name: 'Semaglutide', exact: true }).getAttribute('href'), '/catalog/semaglutide')

      await page.goto(origin + '/catalog/bpc-157')
      await page.getByRole('link', { name: 'Browse catalog', exact: true }).first().waitFor()
      await page.getByRole('link', { name: 'Compare 2 compounds' }).waitFor()
      // A catalog monograph lists no suppliers: no vendor links, no "Shop"
      // buttons, no sourcing section, no affiliate disclosure or paid badge.
      assert.equal(await page.locator('#sources').count(), 0)
      assert.equal(await page.locator('main a[href*="absimpeptides.com"], main a[href*="paramountpeptides.com"], main a[href*="biolongevitylabs.com"]').count(), 0)
      assert.equal(await page.getByRole('link', { name: /^Shop / }).count(), 0)
      assert.equal(await page.locator('a[href*="/go/"], a[href*="ref=americanpeptide"]').count(), 0)
      assert.equal(await page.getByText('Affiliate disclosure.', { exact: true }).count(), 0)
      assert.equal(await page.getByText(/Featured partner/).count(), 0)
      await assertNoOverflow(page, '/catalog/bpc-157')
      for (const slug of ['bpc-157', 'semaglutide', 'ghk-cu']) {
        if (slug !== 'bpc-157') await page.goto(origin + '/catalog/' + slug)
        const legend = page.getByRole('group', { name: 'Highlight atoms' })
        const atom = legend.getByRole('button', { name: slug === 'ghk-cu' ? 'Copper' : 'Carbon' })
        await atom.press('Enter')
        const count = { 'bpc-157': 62, semaglutide: 187, 'ghk-cu': 1 }[slug]
        assert.match(await page.locator('.reader-label').innerText(), new RegExp(count + ' (carbon|copper) atoms? highlighted'))
        const faded = page.locator('.monograph-map circle').evaluateAll(nodes =>
          nodes.filter(node => getComputedStyle(node).opacity !== '1').length)
        assert.equal(await faded, await page.locator('.monograph-map circle').count() - count)
        await atom.press('Enter')
        assert.equal(await atom.getAttribute('aria-pressed'), 'false')
        await assertNoOverflow(page, '/catalog/' + slug)
      }
      await checkAgentArtwork(page, viewport.width)
      const gallery = page.getByRole('figure', { name: 'Molecular structures' })
      await gallery.getByRole('link', { name: 'Glutathione', exact: true }).waitFor()
      await gallery.getByRole('button', { name: 'Next structure' }).click()
      await gallery.getByRole('link', { name: 'GHK-Cu', exact: true }).waitFor()
      await gallery.getByRole('button', { name: 'Copper' }).press('Enter')
      assert.equal(await gallery.getByRole('status').innerText(), '1 copper atom highlighted')
      await gallery.getByRole('button', { name: 'Oxytocin' }).click()
      assert.equal(await gallery.locator('[data-highlight]').count(), 0)
      await gallery.getByRole('button', { name: 'Enlarge' }).click()
      await assertNoOverflow(page, 'Enlarged Explore map')
      const zoom = page.getByRole('dialog', { name: 'Molecular map detail' })
      await zoom.getByRole('heading', { name: 'Oxytocin' }).waitFor()
      await zoom.getByRole('button', { name: 'Zoom in' }).click()
      assert.equal(await zoom.getByRole('button', { name: 'Reset zoom' }).textContent(), '150%')
      await zoom.getByRole('button', { name: 'Close map' }).click()
      await gallery.getByRole('button', { name: 'Next structure' }).click()
      await gallery.getByRole('link', { name: 'Tesamorelin' }).waitFor()
      await page.goto(origin + '/')
      const hero = page.locator('.home-intro')
      assert.equal(await hero.locator('a[href*="atlas"], .atlas-plate').count(), 0)
      await hero.getByRole('figure', { name: 'Glutathione' }).waitFor()
      assert.equal(await hero.getByRole('link', { name: 'Compare peptides' }).getAttribute('href'), '/catalog/compare')
      await assertNoOverflow(page, 'Atlantic homepage')
      const homeSearch = page.getByRole('search', { name: 'Search American Peptide' })
      const trigger = page.getByRole('button', { name: 'Open site search' })
      await homeSearch.scrollIntoViewIfNeeded()
      await trigger.waitFor({ state: 'hidden' })
      await page.keyboard.press('Control+k')
      await page.waitForFunction(() => document.activeElement?.id === 'home-search')
      for (const [name, tier] of [['Semax', 'clinical'], ['DSIP', 'preclinical']]) {
        await homeSearch.getByRole('searchbox').fill(name)
        const suggestion = homeSearch.locator('a[href="/catalog/' + name.toLowerCase() + '"]')
        await suggestion.locator('[data-floor="' + tier + '"]').waitFor()
        await homeSearch.getByRole('searchbox').press('Escape')
        await suggestion.waitFor({ state: 'hidden' })
      }
      await homeSearch.getByRole('searchbox').fill('Clinical Trials')
      const trialLink = homeSearch.locator('a[href="/trials"]')
      await trialLink.waitFor()
      // Suggestions must leave the shortcuts below them reachable with a pointer.
      await page.locator('.home-links a[href="/catalog"]').click({ trial: true })
      await homeSearch.getByRole('searchbox').press('ArrowDown')
      assert(await trialLink.evaluate(a => a === document.activeElement))
      await trialLink.press('Escape')
      await page.locator('footer').scrollIntoViewIfNeeded()
      const homePicker = page.locator('#compare-peptides')
      await trigger.waitFor()
      await trigger.click()
      await page.getByRole('combobox', { name: 'Search query' }).waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('link', { name: 'Explore structures and evidence' }).click()
      await page.waitForURL(origin + '/explore')
      const pick = homePicker.getByRole('combobox')
      assert.equal(await pick.first().locator('option').count(), 100)
      await pick.first().selectOption('semaglutide')
      assert(await pick.last().locator('option[value="semaglutide"]').isDisabled())
      await pick.last().selectOption('tirzepatide')
      const pairGuide = homePicker.getByRole('link', { name: 'Read the evidence guide' })
      assert.equal(await pairGuide.getAttribute('href'), '/compare/semaglutide-vs-tirzepatide')
      await homePicker.getByRole('button', { name: 'Swap peptides' }).click()
      assert.equal(await pairGuide.getAttribute('href'), '/compare/semaglutide-vs-tirzepatide')
      assert.equal(await homePicker.getByRole('link', { name: 'Compare profiles' }).getAttribute('href'), '/catalog/compare?ids=tirzepatide,semaglutide')
      assert.equal(await homePicker.getByRole('link', { name: 'Open maps' }).getAttribute('href'), '/research-atlas/compare?ids=tirzepatide,semaglutide')
      await assertNoOverflow(page, 'Explore comparison')

      const atlas = page.getByRole('region', { name: 'Explore the evidence' })
      const rows = atlas.locator('li:visible')
      assert.equal(await rows.count(), 6)
      const more = atlas.locator('summary').filter({ hasText: 'Show all 20 compounds' })
      await more.press('Enter')
      assert.equal(await rows.count(), 20)
      assert(await more.getByText('Show fewer compounds').isVisible())
      await more.press('Enter')
      assert.equal(await rows.count(), 6)
      await atlas.getByRole('button', { name: 'Related only' }).click()
      await atlas.getByText(/cannot be assigned to the no-DAC form/).waitFor()
      assert.equal(await atlas.locator('li').count(), 1)
      await atlas.getByRole('button', { name: 'Compare CJC-1295 (no DAC)' }).click()
      await atlas.getByRole('button', { name: 'Human', exact: true }).click()
      await atlas.getByRole('button', { name: 'Compare CJC-1295 (with DAC)' }).click()
      const tray = page.getByRole('complementary', { name: 'Atlas comparison' })
      await tray.getByRole('button', { name: 'Swap' }).click()
      await tray.getByRole('link', { name: 'Compare' }).click()
      await page.waitForURL(origin + '/catalog/compare?ids=cjc-1295-with-dac,cjc-1295-no-dac')
      await page.getByText(/no direct evidence for the no-DAC form/).waitFor()
      const pairUrl = page.url()
      await page.evaluate(() => {
        history.replaceState(history.state, '', location.href + '&utm_source=smoke#comparison-evidence')
        Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
      })
      await page.getByRole('button', { name: 'Copy link' }).click()
      const share = page.getByLabel('Select and copy this comparison link')
      await share.waitFor()
      assert.equal(await share.inputValue(), pairUrl)
      await page.getByText('View mechanism illustrations').click()
      await assertNoOverflow(page, '/catalog/compare')
      await page.goto(origin + '/explore')
      await tray.getByRole('button', { name: 'Clear' }).click()
      await tray.waitFor({ state: 'hidden' })
      await atlas.getByRole('link', { name: 'Explore connections in the atlas' }).click()
      const map = page.getByRole('region', { name: 'Connection map' })
      const topic = page.getByLabel('Map topic')
      await map.getByRole('button', { name: 'Semaglutide' }).click()
      await page.getByRole('button', { name: 'Research areas', exact: true }).click()
      const atlasArea = 'Weight Loss & Metabolic Health'
      await topic.selectOption(atlasArea)
      await map.getByRole('button', { name: 'Tirzepatide' }).click()
      const selected = page.url()
      assert.equal(new URL(selected).searchParams.get('area'), atlasArea)
      assert.equal(new URL(selected).searchParams.get('compound'), 'tirzepatide')
      await assertNoOverflow(page, '/research-atlas')
      await page.reload()
      // Tirzepatide also appears selected in the default HTML. Wait for the URL's area view.
      await map.getByRole('heading', { name: atlasArea }).waitFor()
      await map.getByRole('button', { name: 'Tirzepatide', pressed: true }).waitFor()
      assert.equal(await topic.inputValue(), atlasArea)
      await map.getByRole('button', { name: 'Retatrutide' }).click()
      await page.goBack()
      await map.getByRole('button', { name: 'Tirzepatide', pressed: true }).waitFor()
      assert.equal(page.url(), selected)
      assert.equal(await page.getByRole('link', { name: 'Read monograph' }).getAttribute('href'), '/catalog/tirzepatide')
      assert.equal(await page.getByRole('link', { name: 'Browse area in catalog' }).getAttribute('href'), '/catalog?area=weight-loss')

      await page.goto(origin + '/')
      await page.locator('#home-search').fill('GEPPP')
      await page.locator('#home-search').press('Enter')
      await page.waitForURL(origin + '/catalog?q=GEPPP')
      await page.locator('#result-bpc-157').waitFor()

      await page.goto(origin + '/research/citations?compound=ghk-cu')
      await page.getByRole('button', { name: /^Preprints/ }).click()
      await page.getByRole('searchbox', { name: 'Search citations' }).fill('38014118')
      await page.getByLabel('Sort citations').selectOption('oldest')
      await page.waitForURL(url => url.searchParams.get('q') === '38014118' &&
        url.searchParams.get('type') === 'Preprints' && url.searchParams.get('sort') === 'oldest')
      await page.reload()
      await page.locator('.ce-list a[href="https://pubmed.ncbi.nlm.nih.gov/38014118/"]').waitFor()
      assert.equal(await page.locator('.ce-list li').count(), 1)
      await assertNoOverflow(page, '/research/citations')
      await page.goto(origin + '/research/citations?compound=liraglutide&q=26284720')
      await page.locator('.ce-notice a[href="https://pubmed.ncbi.nlm.nih.gov/26746470/"]').first().waitFor()
      assert.equal(await page.locator('.ce-list li').count(), 1)

      await page.goto(origin + '/catalog/apitegromab')
      const summary = page.locator('#record-review')
      await summary.getByText('Apitegromab is a monoclonal antibody').waitFor()
      await summary.locator('a[href="/muscle-preservation"]').waitFor()
      await summary.locator('summary').click()
      await summary.locator('a[href="/about#editorial-review"]').waitFor()
      await assertNoOverflow(page, 'Record review')
      await page.goto(origin + '/catalog')
      const recent = page.getByRole('navigation', { name: 'Recently viewed profiles' })
      await recent.getByRole('link', { name: 'Apitegromab' }).waitFor()
      await recent.getByRole('button', { name: 'Clear history' }).click()
      await recent.waitFor({ state: 'hidden' })

      await page.goto(origin + '/compounds')
      await page.getByRole('button', { name: 'PubChem', exact: true }).click()
      const external = page.getByRole('searchbox', { name: 'Compound name for PubChem' })
      await external.fill('GEPPP')
      await external.fill('Alamethicin')
      assert.deepEqual(lookups, ['Alamethicin'])
      await external.press('Enter')
      await page.getByRole('heading', { name: 'Mock compound result' }).first().waitFor()
      assert.deepEqual(lookups, ['Alamethicin', 'Alamethicin'])
      await page.getByRole('button', { name: 'Catalog', exact: true }).click()
      const lookup = page.getByRole('searchbox', { name: 'Search the catalog' })
      assert.equal(await lookup.inputValue(), 'Alamethicin')
      await lookup.fill('smaglutide')
      const suggestion = page.locator('#pubchem-search form a[href="/catalog/semaglutide"]')
      await suggestion.waitFor()
      await lookup.press('ArrowDown')
      assert(await suggestion.evaluate(a => a === document.activeElement))
      await page.locator('.lookup-band a[href="/catalog"]').click({ trial: true })
      await suggestion.press('Escape')
      await suggestion.waitFor({ state: 'hidden' })
      await lookup.fill('Ozempic')
      await lookup.press('Enter')
      await page.waitForURL(origin + '/catalog?q=Ozempic')
      await page.getByRole('link', { name: 'View Semaglutide', exact: true }).waitFor()

      await page.goto(origin + '/catalog/compare?ids=bpc-157&floor=clinical')
      await assertNoOverflow(page, '/catalog/compare')
      const first = page.getByRole('combobox', { name: 'First compound', exact: true })
      const second = page.getByRole('combobox', { name: 'Second compound', exact: true })
      assert.equal(await first.inputValue(), 'bpc-157')
      await second.selectOption('bpc-157')
      const submit = page.locator('form[action="/catalog/compare"] button')
      await page.getByText('Choose two different compounds.').waitFor()
      assert(await submit.isDisabled())
      await second.selectOption('semaglutide')
      await submit.click()
      await page.waitForURL(origin + '/catalog/compare?ids=bpc-157,semaglutide&floor=clinical')

      await page.goto(origin + '/vendors')
      const row = page.getByRole('row', { name: /Paramount Peptides/ })
      assert.equal(await row.getByRole('cell', { name: 'Vendor-stated' }).count(), 2)
      assert(await row.getByRole('cell', { name: 'By product or batch number' }).isVisible())
      assert.equal(await page.getByRole('row', { name: /BioLongevity Labs/ }).count(), 1)
      assert.equal(await page.getByRole('row', { name: /Peptide Pro|Amino Club/ }).count(), 0)
      assert.equal(await page.getByRole('link', { name: 'Read review →' }).count(), 3)
      assert.equal(await page.locator('a[href="/go/absim-peptides"]').count() > 0, true)
      assert.equal(await page.locator('a[href="/go/paramount-peptides"]').count() > 0, true)
      assert.equal(await page.locator('a[href="/go/biolongevity-labs"]').count() > 0, true)
      await assertNoOverflow(page, '/vendors')
      const fieldGuide = page.locator('section[aria-labelledby="field-guide"]')
      await fieldGuide.getByText('01 · Three labels.', { exact: false }).click()
      await fieldGuide.getByRole('button', { name: '2', exact: true }).click()
      await fieldGuide.getByText('Exactly. Two entries.').waitFor()
      assert.equal(await fieldGuide.getByRole('link', { name: /See the blend/ }).getAttribute('href'), '/catalog/cjc-1295-ipamorelin')
      await fieldGuide.getByRole('button', { name: 'Reset answer' }).click()
      await fieldGuide.getByText('Exactly. Two entries.').waitFor({ state: 'hidden' })
      await fieldGuide.getByText('02 · Who made this vial?').click()
      await fieldGuide.locator('summary').filter({ hasText: 'Batch sheet' }).click()
      await fieldGuide.getByText(/The manufacturer is unresolved/).waitFor()
      await fieldGuide.getByText('03 · The Certificate Detective').click()
      const reportRows = fieldGuide.locator('details').filter({ has: page.locator('summary', { hasText: '03 · The Certificate Detective' }) }).locator('details')
      assert.equal(await reportRows.count(), 5)
      for (const row of await reportRows.all()) {
        await row.locator('summary').click()
        await row.locator('p').waitFor()
      }
      await assertNoOverflow(page, '/vendors')
      const vendorsTable = page.getByRole('table', { name: 'Compare vendors' })
      assert(await vendorsTable.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      assert.equal(await vendorsTable.locator('tbody tr').count(), 3)
      if (viewport.width < 768) {
        assert.equal(await row.evaluate(el => getComputedStyle(el).display), 'grid')
      }

      await page.getByRole('link', { name: 'Explain score for Paramount Peptides' }).click()
      await page.locator('#score-paramount-peptides').waitFor()
      const compareGuide = page.locator('footer.site-shell a[href="#vendor-comparison"]')
      await compareGuide.click()
      await page.waitForURL('**/us-peptides#vendor-comparison')
      assert.equal(await page.locator('a[href="/vendors#investigations"]').count(), 1)
      assert.equal(await page.getByText(/Certificates checked for|The Evidence Gap|Exclude testing claims/).count(), 0)
      const comparisonTable = page.getByRole('table', { name: 'Compare evidence' })
      await comparisonTable.locator('th[data-difference="testing"]').first().waitFor()
      assert(await comparisonTable.locator('th[data-difference="policy"]').count() > 0)
      const differences = page.getByRole('checkbox', { name: 'Show differences only' })
      await differences.check()
      if (viewport.width < 768) {
        await page.getByRole('combobox', { name: 'Supplier 2' }).selectOption({ label: 'ABSIM Peptides' })
      }
      await comparisonTable.evaluate(table => window.scrollBy(0, table.getBoundingClientRect().top + 45))
      await page.waitForFunction(() => {
        const mast = document.querySelector('header.site-shell').getBoundingClientRect()
        const names = document.querySelector('table[aria-labelledby="vendor-comparison"] thead th').getBoundingClientRect()
        return Math.abs(names.top - mast.bottom) <= 2
      })
      await compareGuide.click()
      assert(await differences.isChecked())
      if (viewport.width < 768) {
        assert.equal(await page.getByRole('combobox', { name: 'Supplier 2' }).locator('option:checked').innerText(), 'ABSIM Peptides')
      }
      await assertNoOverflow(page, '/us-peptides')
      for (const supplier of ['biolongevity-labs', 'paramount-peptides', 'absim-peptides']) {
        const path = '/vendors/' + supplier
        await page.goto(origin + path)
        await page.locator('a[href="#paper-trail"]').click()
        const trail = page.locator('section[aria-labelledby="paper-trail"]')
        const evidence = trail.locator('ol details')
        assert.equal(await evidence.count(), 6)
        for (const step of await evidence.all()) {
          await step.locator('summary').click()
          await step.locator('p').waitFor()
          assert.match(await step.locator('a').getAttribute('href'), /^https:\/\//)
        }
        const investigation = trail.locator('section[aria-labelledby="certificate-review"]')
        await investigation.locator('summary').click()
        await investigation.locator('details p').waitFor()
        if (supplier === 'paramount-peptides') {
          await investigation.getByText('GT6Y-MM3H', { exact: true }).waitFor()
          assert.equal(await investigation.locator('a').count(), 4)
        } else if (supplier === 'absim-peptides') {
          await investigation.getByText(/The suffix 20260423-01/).waitFor()
          assert.equal(await investigation.locator('a').count(), 3)
        } else {
          await investigation.getByText(/The accession field/).waitFor()
        }
        await assertNoOverflow(page, path)
      }
      // A missing pinned diagram must leave the fallback without a broken zoom control.
      await page.route('**/structures/*.png', route => route.abort())
      await page.goto(origin + '/catalog/5-amino-1mq')
      await page.evaluate(() => document.querySelector('img[src^="/structures/"]')?.scrollIntoView())
      await page.getByRole('button', { name: /Zoom 2D/ }).waitFor({ state: 'detached' })
      assert.equal(await page.locator('img[src^="/structures/"]').count(), 0)
      await page.goto(origin + '/research-atlas/structures')
      const matrix = page.getByRole('region', { name: 'GLP-1R distances' })
      if (await matrix.count()) {
        await page.getByRole('button', { name: 'GLP-1R contacts ↓' }).click()
        const rows = matrix.locator('tbody tr')
        const total = await rows.count()
        assert(total > 0)
        if (await rows.locator('td [aria-label="Missing or unmatched"]').count() === 0) {
          assert.equal(total, 47)
          for (const [filter, size] of [['All three', 28], ['Two only', 9], ['One only', 10]]) {
            await page.getByRole('button', { name: filter + ' ' + size, exact: true }).click()
            assert.equal(await rows.count(), size)
          }
          await page.getByRole('button', { name: 'All three 28', exact: true }).click()
          const pick = rows.first().getByRole('button', { name: /retatrutide/i })
          await pick.focus()
          await pick.press('Enter')
          await page.locator('#model-8YW3 svg [data-site]').waitFor()
          const selected = new URL(page.url())
          assert.equal(selected.searchParams.get('ids'), '7KI0,8YW3')
          assert.equal(await page.locator('svg [data-site]').count(), 2)
          await page.reload()
          await page.locator('#model-8YW3 svg [data-site]').waitFor()
          assert.equal(await page.locator('#model-8YW3 svg [data-site]').getAttribute('data-site'), selected.searchParams.get('site'))
          await page.getByRole('button', { name: 'Clear highlight' }).click()
          assert.equal(await page.locator('svg [data-site]').count(), 0)
        } else {
          assert(await matrix.locator('tr[data-group="incomplete"]').count() > 0)
        }
        await assertNoOverflow(page, 'GLP-1R fingerprint')
        console.log('GLP-1R fingerprint passed at ' + viewport.width + 'px')
      } else {
        await page.getByText('No GLP-1R contact data available for the fingerprint.').waitFor()
      }
      const chronologyPath = '/research-atlas/structures/timeline'
      await page.goto(origin + chronologyPath)
      const chronology = page.getByRole('region', { name: 'Structural chronology' })
      const detail = page.locator('#structure-details')
      const structure = id => chronology.getByRole('button', { name: new RegExp(id) })
      assert.equal(await chronology.locator('li').count(), 9)
      assert.equal(await chronology.getByRole('button').count(), 12)
      assert.deepEqual(await detail.locator('time').evaluateAll(times => times.map(t => t.dateTime)),
        ['1992-01-17', '1993-12-30', '1994-04-30'])
      await assertNoOverflow(page, chronologyPath)
      await page.getByRole('button', { name: 'PDB release', exact: true }).click()
      await page.getByRole('combobox', { name: 'Family', exact: true }).selectOption('Incretins')
      await page.getByRole('combobox', { name: 'Receptor', exact: true }).selectOption('GIPR')
      assert.equal(await chronology.locator('li').count(), 2)
      await structure('8YW4').press('Enter')
      await detail.getByRole('heading', { name: /Retatrutide/ }).waitFor()
      assert.equal(new URL(page.url()).searchParams.get('pdb'), '8YW4')
      await page.reload()
      await detail.locator('a[href="https://www.rcsb.org/structure/8YW4"]').waitFor()
      assert.equal(await structure('8YW4').getAttribute('aria-pressed'), 'true')
      assert.equal(await chronology.getByRole('button').count(), 2)
      assert.equal(await detail.locator('a[href="https://pubmed.ncbi.nlm.nih.gov/39019866/"]').count(), 1)
      assert.equal(await detail.locator('a[href="https://doi.org/10.1038/s41421-024-00700-0"]').count(), 1)
      await assertNoOverflow(page, 'Selected structure dates')
      await detail.getByRole('link', { name: /Compare in 3D/ }).click()
      await page.locator('#model-8YW4').waitFor()
      await page.locator('#model-8YW4').getByRole('link', { name: /8YW4 timeline/ }).click()
      await detail.locator('a[href="https://www.rcsb.org/structure/8YW4"]').waitFor()
      await page.getByRole('button', { name: 'Reset', exact: true }).click()
      await structure('3HHR').waitFor()
      assert.equal(await structure('3HHR').getAttribute('aria-pressed'), 'true')
      console.log('Structural timeline passed at ' + viewport.width + 'px')
      const browsePath = '/research-atlas/structures/browse'
      await page.goto(origin + browsePath)
      const library = page.getByRole('search', { name: 'Find experimental structures' })
      const term = library.getByRole('searchbox')
      const cards = page.locator('main article[aria-label]')
      const cardFor = pdb => page.getByRole('article', { name: new RegExp(pdb) })
      assert.equal(await cards.count(), 12)
      await assertNoOverflow(page, browsePath)
      for (const [query, ids] of [
        ['somatostatin receptor 2', ['7XMR']], ['melanocortin 4 receptor', ['7PIV']],
        ['GLP-1 receptor', ['7KI0', '7FIM', '8YW3']], ['7KI0 7FIM', ['7KI0', '7FIM']],
        ['somatostatin receptor 5', []], ['afamelanotide MC3R', []],
      ]) {
        await term.fill(query)
        assert.equal(await cards.count(), ids.length, query)
        for (const id of ids) assert.equal(await cardFor(id).count(), 1, query)
      }
      await term.fill('PMID 39019866')
      assert.equal(await cards.count(), 3)
      await library.getByRole('combobox', { name: 'Resolution up to', exact: true }).selectOption('3.00')
      assert.equal(await cards.count(), 2)
      assert(!page.url().includes('39019866'))
      const primaryCard = cardFor('8YW3')
      await primaryCard.scrollIntoViewIfNeeded()
      const dial = primaryCard.getByRole('slider')
      await dial.or(primaryCard.getByText(/Preview unavailable/)).waitFor()
      if (await dial.count()) {
        const line = primaryCard.locator('svg path').last()
        const before = await line.getAttribute('d')
        await dial.press('ArrowRight')
        assert.notEqual(await line.getAttribute('d'), before)
      } else {
        await primaryCard.getByText(/Preview unavailable/).waitFor()
      }
      await primaryCard.getByRole('button', { name: /Select for comparison/ }).press('Enter')
      await term.fill('no such structure')
      await page.getByRole('heading', { name: 'No matching structures' }).waitFor()
      await page.getByRole('button', { name: 'Clear filters', exact: true }).click()
      await library.getByRole('combobox', { name: 'Method', exact: true }).selectOption('X-ray')
      await library.getByRole('combobox', { name: 'PDB release year', exact: true }).selectOption('1994')
      assert.equal(await cards.count(), 1)
      await cardFor('3HHR').getByRole('button', { name: /Select for comparison/ }).click()
      await page.reload()
      const selection = page.getByRole('region', { name: 'Selected structures' })
      const compareModels = selection.getByRole('link', { name: /Compare in 3D/ })
      await compareModels.waitFor()
      assert.equal(await cards.count(), 1)
      assert.equal(await compareModels.getAttribute('href'), '/research-atlas/structures?ids=8YW3,3HHR')
      await assertNoOverflow(page, 'Structure picker')
      await compareModels.click()
      await page.locator('#model-8YW3').waitFor()
      await page.locator('#model-3HHR').waitFor()
      await page.goto(origin + browsePath)
      await cardFor('7FIM').getByRole('link', { name: /Fingerprint/ }).click()
      await page.locator('#model-7FIM').waitFor()
      assert.equal(new URL(page.url()).hash, '#fingerprint')
      console.log('Structure browser passed at ' + viewport.width + 'px')
      const failed = '**/structures/traces/8YW4'
      await page.route(failed, route => route.fulfill({ status: 503, body: '' }), { times: 1 })
      await page.goto(origin + '/research-atlas/structures?ids=8YW4,8YW3')
      const retry = page.getByRole('button', { name: 'Retry 8YW4' })
      await retry.waitFor()
      await page.locator('#model-8YW4 a[href="https://www.rcsb.org/structure/8YW4"]').waitFor()
      const [response] = await Promise.all([
        page.waitForResponse(r => r.url().endsWith('/traces/8YW4')), retry.click(),
      ])
      assert.equal(response.status(), 200)
      const payload = await response.json()
      assert.equal(payload.pdb, '8YW4')
      if (payload.trace) await page.locator('#model-8YW4 svg[role="img"]').waitFor()
      await checkResearchExports(page, viewport.width)
      await checkAgentStructures(page, viewport.width)
      console.log(`Catalog smoke passed at ${viewport.width}px`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
