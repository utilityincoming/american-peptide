import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { mapEntry } from '@/lib/map-entries'
import SelectedPapers, { type Papers } from './SelectedPapers'

const papers: Papers = {}
for (const slug of ['semaglutide', 'tirzepatide']) {
  const { pmid } = introductions.get(slug)!
  papers[slug] = { ...readings.get(pmid)!, pmid }
}

function render(...slugs: string[]) {
  return renderToStaticMarkup(createElement(SelectedPapers, { pair: slugs.map(mapEntry), papers }))
}

it('keeps each paper with its compound when maps swap', () => {
  for (const ids of [Object.keys(papers), Object.keys(papers).reverse()]) {
    const html = render(...ids)
    expect(html).toContain('separate studies')
    const columns = html.split('<article ').slice(1)
    expect(columns).toHaveLength(2)
    ids.forEach((slug, i) => {
      const study = papers[slug]!
      expect(columns[i]).toContain(mapEntry(slug).name)
      expect(columns[i]).toContain(study.finding)
      expect(columns[i]).toContain(study.limit)
      expect(columns[i]).toContain('https://pubmed.ncbi.nlm.nih.gov/' + study.pmid + '/')
    })
  }
})

it('links to sources without implying an unfeatured compound lacks evidence', () => {
  const html = render('oxytocin', 'semaglutide')
  expect(html).toContain('/catalog/oxytocin#compound-sources')
  expect(html.match(/pubmed\.ncbi/g)).toHaveLength(1)
  expect(html).not.toContain('separate studies')
  expect(render('anserine', 'balenine')).toBe('')
})
