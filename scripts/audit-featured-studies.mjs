import assert from 'node:assert/strict'
import { expectedStudies } from '../src/lib/featured-studies.fixture.ts'

// A single PubMed batch keeps the scheduled check independent of traffic and model use.
// Treat an incomplete result as unverified. A correction alone is not a retraction.
export function verifySummaries(studies, result) {
  const issues = []
  for (const [slug, pmid] of studies) {
    const paper = result?.[pmid]
    const label = slug + ' PMID ' + pmid
    if (!paper || paper.error || !paper.title?.trim() || !Array.isArray(paper.pubtype) || !paper.pubtype.length) {
      issues.push(label + ': missing or incomplete PubMed record')
    } else if (paper.uid !== pmid) {
      issues.push(label + ': returned PMID ' + paper.uid)
    } else if (paper.pubtype.some(type => /^(Retracted Publication|Retraction of Publication)$/i.test(type)) ||
        paper.commentscorrections?.some(item => /^Retraction(In|Of)$/i.test(item.refType))) {
      issues.push(label + ': retraction flagged by PubMed')
    }
  }
  assert.equal(issues.length, 0, issues.join('\n'))
}

if (import.meta.main) {
  const featuredStudies = [...expectedStudies]
  assert.ok(featuredStudies.length, 'No featured studies to verify')
  const url = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi')
  url.search = new URLSearchParams({
    db: 'pubmed', retmode: 'json', tool: 'americanpeptide_citation_audit',
    id: featuredStudies.map(([, pmid]) => pmid).join(','),
  })
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  assert.ok(response.ok, 'PubMed unavailable: HTTP ' + response.status)
  verifySummaries(featuredStudies, (await response.json()).result)
  console.log('Verified PubMed records for ' + featuredStudies.length + ' featured studies.')
}
