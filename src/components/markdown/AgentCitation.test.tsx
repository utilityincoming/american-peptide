import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { AgentSource } from '@/lib/agent-source-records'
import { AnswerSources, citationSource } from './AgentCitation'
import MarkdownImpl from './MarkdownImpl'

const summary: AgentSource = {
  url: '/catalog/ghk-cu#record-review', pmid: '37062921', title: 'GHK-Cu',
  models: ['In vitro'], label: 'Study summary', passage: 'Editorial passage.',
}
const paper = 'https://pubmed.ncbi.nlm.nih.gov/37062921/'

describe('claim citations', () => {
  it('matches an exact PMID even when the displayed record is an editorial summary', () => {
    expect(citationSource(paper, [summary])).toBe(summary)
    expect(citationSource(paper.slice(0, -1), [summary])).toBe(summary)
    expect(citationSource(paper, [])).toBeUndefined()
    expect(citationSource(paper, [{ ...summary, passage: null }])).toBeUndefined()
    expect(citationSource(paper + 'other', [summary])).toBeUndefined()
    expect(citationSource('https://example.org/37062921/', [summary])).toBeUndefined()
  })

  it('keeps the original link and offers a collapsed passage only in its own answer', () => {
    const answer = <MarkdownImpl variant="agent" text={'Study [PMID 37062921](' + paper + ')'} />
    const html = renderToStaticMarkup(<AnswerSources.Provider value={[summary]}>{answer}</AnswerSources.Provider>)
    expect(html).toContain('href="' + paper + '"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('Editorial passage.')
    expect(renderToStaticMarkup(answer)).not.toContain('aria-expanded')
  })

  it('matches a trial by URL without mistaking a different record for it', () => {
    const url = 'https://clinicaltrials.gov/study/NCT12345678'
    const trial: AgentSource = { url, title: 'Trial', label: 'Registration', models: ['Human'], passage: 'Plan' }
    expect(citationSource(url, [trial])).toBe(trial)
    expect(citationSource(url + '9', [trial])).toBeUndefined()
  })
})
