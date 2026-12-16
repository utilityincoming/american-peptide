import { savedStudies, type Study } from '@/lib/connected-citations'
import { comparisonHref } from '@/lib/comparison-ids'
import { entryHref, type LibraryEntry } from '@/lib/research-library'

interface Props {
  fromMap: boolean
  study: Study
  entries: LibraryEntry[]
  names: Record<string, string>
  select: (study: Study) => void
}

export default function CitationReader({ fromMap, study, entries, names, select }: Props) {
  const others = savedStudies(entries).filter(s => s !== study)
  const retatrutide = study.compounds.includes('retatrutide')
  const comparisons = new Set(entries.flatMap(entry => {
    if (entry.kind !== 'comparison') return []
    const ids = entry.value.split(',')
    return study.compounds.every(slug => ids.includes(slug)) && ids.every(id => Object.hasOwn(names, id))
      ? [entry.value] : []
  }))

  const group = retatrutide ? ['retatrutide', 'semaglutide', 'tirzepatide'] : ['semaglutide', 'tirzepatide']
  const alreadySaved = [...comparisons].some(value => {
    const ids = value.split(',')
    return ids.length === group.length && group.every(slug => ids.includes(slug))
  })

  return (
    <>
      <form method="dialog" className="flex items-center justify-between border-b border-hairline pb-3">
        <button>← Back to {fromMap ? 'evidence map' : 'library'}</button>
        <span className="text-sm text-ink-muted">Saved citation</span>
      </form>
      <div className="grid gap-8 py-7 md:grid-cols-[1.7fr_1fr]">
        <div>
          <p className="directory-label">{study.name} · {study.comparator}</p>
          <h2 id="citation-title" className="my-4 font-serif text-3xl leading-tight tracking-tight md:text-4xl">{study.title}</h2>
          <p className="text-sm text-ink-muted">New England Journal of Medicine · {study.year}</p>
          <p className="mt-5 font-serif text-xl">{study.context}</p>
          <div className="flex flex-wrap gap-x-5">
            <a href={entryHref({ kind: 'article', value: study.pmid })} rel="noreferrer">PubMed · {study.pmid}</a>
            <a href={entryHref({ kind: 'trial', value: study.nct })} rel="noreferrer">{study.nct}</a>
          </div>
          <p className="mt-3 border-l-2 border-[var(--crest-coral)] bg-wash p-4 text-sm leading-relaxed">
            {retatrutide ? 'Neither retatrutide study directly compared retatrutide with semaglutide or tirzepatide.'
              : study.comparator === 'Head-to-head' ? 'Check the population, doses and endpoint definition before interpreting the difference in weight change.'
                : <>STEP 1 and SURMOUNT-1 enrolled different participants. For a direct comparison, see{' '}
                  <a href="https://pubmed.ncbi.nlm.nih.gov/40353578/" rel="noreferrer">SURMOUNT-5</a>.</>}
          </p>
        </div>
        <div>
          <h3 className="font-serif text-2xl">Monographs</h3>
          {study.compounds.map(slug => <a key={slug} href={'/catalog/' + slug}>{names[slug]} →</a>)}
          <h3 className="mt-5 font-serif text-2xl">Catalog comparisons</h3>
          <p className="text-sm text-ink-muted">Pairs in the catalog may come from separate studies.</p>
          {[...comparisons].map(value => (
            <a key={value} href={comparisonHref(value.split(','))}>Saved · {value.split(',').map(id => names[id]).join(' vs ')} →</a>
          ))}
          {!alreadySaved && <a href={comparisonHref(group)}>
            {retatrutide ? 'Compare all three compounds' : 'Compare semaglutide and tirzepatide'} →
          </a>}
        </div>
      </div>
      {others.length > 0 && <div className="border-t border-hairline pt-4">
        <h3 className="font-serif text-2xl">Other saved studies</h3>
        <div className="flex flex-wrap gap-x-6">
          {others.map(other => <button key={other.nct} onClick={() => select(other)}>{other.name} →</button>)}
        </div>
      </div>}
    </>
  )
}
