// Re-opens every research network record against its primary sources.
//   npm run verify:network
// Needs network access (PubMed E-utilities and the ClinicalTrials.gov v2 API), so it is
// run on demand when records change, not in CI. For each record it checks:
//   - the PubMed title matches the record title
//   - outcome.quote appears verbatim in the abstract (whitespace and dashes normalized)
//   - registered trials: phase, start and primary completion dates match the registry
//   - registered trials: the paper and the registry entry name each other (either way)
//   - mechanism.compound is one of the record's compounds
import type * as Network from '../src/lib/network-studies'

// network-studies.ts has no imports of its own, so Node can load it directly.
const source = '../src/lib/network-studies.ts'
const { networkStudies } = await import(source) as typeof Network

const eutils = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id='
const norm = (text: string) => text.normalize('NFKC').replace(/[‐‑–—−]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase()
const pause = () => new Promise(resolve => setTimeout(resolve, 400))
const failures: string[] = []
const fail = (name: string, message: string) => failures.push(name + ': ' + message)

async function text(url: string) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(url)
    if (response.ok) return response.text()
    await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
  }
  throw new Error('Unable to fetch ' + url)
}

for (const record of networkStudies) {
  const { name, pmid, nct } = record
  if (!record.compounds.includes(record.mechanism.compound)) fail(name, 'mechanism.compound is not in compounds')

  const xml = await text(eutils + pmid + '&retmode=xml')
  await pause()
  const title = xml.match(/<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/)?.[1].replace(/<[^>]+>/g, '') ?? ''
  // PubMed XML drops the parentheses its text view puts around superscripts: (177)Lu vs 177Lu.
  const titleKey = (value: string) => norm(value).replace(/[()]/g, '').replace(/\.$/, '')
  if (titleKey(title) !== titleKey(record.title)) fail(name, 'title differs from PubMed: ' + title)
  const abstract = [...xml.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)].map(m => m[1].replace(/<[^>]+>/g, '')).join(' ')
  if (!norm(abstract).includes(norm(record.outcome.quote))) fail(name, 'outcome quote not found in the PMID ' + pmid + ' abstract')

  if (nct) {
    const study = JSON.parse(await text('https://clinicaltrials.gov/api/v2/studies/' + nct))
    await pause()
    const status = study.protocolSection.statusModule
    const phases: string[] = study.protocolSection.designModule?.phases ?? []
    if (!phases.includes('PHASE' + record.phase)) fail(name, 'registry phases are ' + phases.join(', '))
    if (status.startDateStruct?.date !== record.start) fail(name, 'registry start is ' + status.startDateStruct?.date)
    if (status.primaryCompletionDateStruct?.date !== record.primary) fail(name, 'registry primary completion is ' + status.primaryCompletionDateStruct?.date)
    const references: { pmid?: string }[] = study.protocolSection.referencesModule?.references ?? []
    if (!references.some(ref => ref.pmid === pmid) && !xml.includes(nct)) fail(name, 'paper and registry do not name each other')
  }
  console.log((failures.some(f => f.startsWith(name + ':')) ? '✗ ' : '✓ ') + name + ' · PMID ' + pmid + (nct ? ' · ' + nct : ''))
}

if (failures.length) {
  console.error('\n' + failures.join('\n'))
  process.exit(1)
}
console.log(`\nAll ${networkStudies.length} research network records match their primary sources.`)
