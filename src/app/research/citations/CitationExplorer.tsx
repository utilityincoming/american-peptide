import { correctionReview } from '@/lib/correction-reviews'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, Search, X } from 'lucide-react'
import { MapGraph } from '@/components/graphics/MapGraph'
import type { Collection } from './collection'

const filters = ['All', 'Trials', 'Reviews', 'Case reports', 'Preprints', 'Other'] as const
type Filter = typeof filters[number]
const pubmed = (pmid: string) => 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'

function group(types: string[]): Filter {
  if (types.includes('Retracted Publication')) return 'Other'
  if (types.includes('Preprint')) return 'Preprints'
  if (types.some(t => /Review|Meta-Analysis/.test(t))) return 'Reviews'
  if (types.some(t => /\bTrial\b/.test(t))) return 'Trials'
  if (types.includes('Case Reports')) return 'Case reports'
  return 'Other'
}

function label(types: string[]) {
  const preferred = ['Preprint', 'Network Meta-Analysis', 'Meta-Analysis', 'Systematic Review', 'Scoping Review',
    'Review', 'Randomized Controlled Trial', 'Case Reports', 'Editorial', 'Letter', 'Comment']
  const type = preferred.find(t => types.includes(t)) ?? types[0]
  if (!type) return 'Journal article'
  if (type === 'Preprint') return 'Preprint · Not peer reviewed'
  if (type === 'Randomized Controlled Trial') return 'Randomized trial'
  if (type === 'Case Reports') return 'Case report'
  if (type === 'Systematic Review') return 'Systematic review'
  if (type === 'Meta-Analysis') return 'Meta-analysis'
  if (type === 'Comparative Study') return 'Comparative study'
  return type
}

function Notices({ paper }: { paper: Collection['papers'][number] }) {
  if (!paper.notices) return null
  const review = correctionReview(paper.pmid)
  return (
    <p className="ce-notice">
      {Object.entries(paper.notices).map(([label, id]) => id
        ? <a key={label} href={pubmed(id)}>{label} · PMID {id} ↗</a>
        : label === 'Correction' && review?.href
          ? <a key={label} href={review.href}>Publisher correction ↗</a>
          : <strong key={label}>{label}</strong>)}
      {review && <span className="block font-normal text-ink-muted">{review.summary}</span>}
    </p>
  )
}

export default function CitationExplorer({ record, options, onSelect }: {
  record: Collection
  options: { slug: string; name: string }[]
  onSelect: (slug: string) => void
}) {
  const params = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [filter, setFilter] = useState<Filter>(filters.find(f => f === params.get('type')) ?? 'All')
  const [order, setOrder] = useState(['oldest', 'saved'].find(o => o === params.get('sort')) ?? 'newest')
  const [limit, setLimit] = useState(6)
  const { name, slug, papers, featured, layout } = record
  useEffect(() => {
    const url = new URL(window.location.href)
    for (const [key, value] of Object.entries({ compound: slug, q: query, type: filter === 'All' ? '' : filter, sort: order === 'newest' ? '' : order })) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    if (url.href !== window.location.href) window.history.replaceState(null, '', url)
  }, [slug, query, filter, order])

  const terms = query.trim().toLowerCase().split(/\s+/)
  const searched = papers.filter(p => {
    const text = [p.title, p.journal, p.date, p.pmid].join(' ').toLowerCase()
    return terms.every(term => text.includes(term))
  })
  const matches = (f: Filter) => searched.filter(p => f === 'All' || group(p.types) === f)
  const results = matches(filter)
  if (order !== 'saved') results.sort((a, b) => order === 'newest' ? b.key.localeCompare(a.key) : a.key.localeCompare(b.key))
  const reset = () => { setQuery(''); setFilter('All'); setOrder('newest'); setLimit(6) }

  return (
    <div className="citations">
      <header className="ce-head">
        <div>
          <p className="ce-kicker">Research library</p>
          <h1>Citation explorer</h1>
          <p>Browse saved PubMed records and open the original papers.</p>
        </div>
        <label className="ce-choice">
          <span>Compound</span>
          <select value={slug} onChange={e => onSelect(e.target.value)}>
            {options.map(option => <option key={option.slug} value={option.slug}>{option.name}</option>)}
          </select>
          <ChevronDown size={18} aria-hidden />
        </label>
        <a className="ce-skip" href="#featured-paper">Featured paper <ArrowDown size={15} aria-hidden /></a>
      </header>
      <div className="ce-columns">
        <section aria-label="Saved citations">
          <div className="ce-input">
            <Search size={19} aria-hidden />
            <input type="search" aria-label="Search citations" value={query} placeholder="Search title, journal, year or PMID"
              onChange={e => { setQuery(e.target.value); setLimit(6) }} />
            {query && <button aria-label="Clear search" onClick={() => { setQuery(''); setLimit(6) }}><X size={18} aria-hidden /></button>}
          </div>
          <div className="ce-filters" role="group" aria-label="Publication type">
            {filters.filter(f => f === 'All' || f === filter || papers.some(p => group(p.types) === f)).map(f => (
              <button key={f} aria-pressed={filter === f} onClick={() => { setFilter(f); setLimit(6) }}>
                {f} <span>{matches(f).length}</span>
              </button>
            ))}
          </div>
          <div className="ce-meta">
            <strong role="status">{results.length} {results.length === 1 ? 'paper' : 'papers'}</strong>
            {(query || filter !== 'All' || order !== 'newest') && <button onClick={reset}>Reset</button>}
            <label><select aria-label="Sort citations" value={order} onChange={e => { setOrder(e.target.value); setLimit(6) }}>
              <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
              <option value="saved">Saved order</option>
            </select><ChevronDown size={16} aria-hidden /></label>
          </div>
          <ol className="ce-list">
            {results.slice(0, limit).map(p => (
              <li key={p.pmid}>
                <a href={pubmed(p.pmid)} target="_blank" rel="noopener noreferrer">
                  <div className="ce-line">{p.pmid === featured.pmid && <strong>Featured</strong>}<span data-type={group(p.types)}>{label(p.types)}</span><span>{p.date}</span></div>
                  <h2>{p.title}</h2>
                  <div className="ce-line ce-source"><span>{p.journal}</span><span>PMID {p.pmid}</span></div>
                  <ArrowUpRight size={20} aria-hidden />
                  <span className="sr-only">Open in PubMed in a new tab</span>
                </a>
                <Notices paper={p} />
              </li>
            ))}
          </ol>
          {!results.length && <div className="ce-empty">No matching papers. <button onClick={reset}>Clear filters</button></div>}
          {results.length > limit && <button className="ce-more" onClick={() => setLimit(limit + 6)}>Show {Math.min(6, results.length - limit)} more <ChevronDown size={17} aria-hidden /></button>}
          <details className="ce-about">
            <summary>About these citations</summary>
            <p>Catalog snapshot from {record.retrieved}. We screen titles and abstracts for compound names and aliases. We withheld {record.held} uncertain matches. A listing does not establish that a paper supports a specific claim.</p>
            <p>Publication dates and types come from PubMed. Types are grouped for browsing. Other includes papers with no specific study design indexed. The featured paper is counted once. Correction notes distinguish publisher details from changes that could not be verified.</p>
          </details>
        </section>
        <aside id="featured-paper" aria-label="Featured paper">
          <div className="ce-map map-palette">
            <svg viewBox="0 0 480 280" role="img" aria-label={name + ' molecular connectivity'}>
              <g transform={`translate(240 140) scale(${layout.fit / layout.unit})`}><MapGraph layout={layout} /></g>
            </svg>
            <a href={'/catalog/' + slug}>{name} monograph <ArrowRight size={16} aria-hidden /></a>
          </div>
          <div className="ce-feature">
            <p className="ce-kicker"><BookOpen size={16} aria-hidden />Featured paper</p>
            <h2>{featured.subject}</h2>
            <p className="ce-design">{featured.design} · {featured.date}</p>
            <Notices paper={featured} />
            <p>{featured.finding}</p>
            <div><strong>Study limit</strong>{featured.limit}</div>
            <p className="ce-byline">{featured.citation}</p>
            <a href={pubmed(featured.pmid)} target="_blank" rel="noopener noreferrer" title={featured.title}>
              PubMed · PMID {featured.pmid} <ArrowUpRight size={17} aria-hidden />
            </a>
          </div>
        </aside>
      </div>
      <p className="ce-foot">Research and education only. This resource does not provide medical advice.</p>
    </div>
  )
}
