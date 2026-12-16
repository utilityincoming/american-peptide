import { useState } from 'react'
import Image from 'next/image'
import { evidenceMap, studies, type Study } from '@/lib/connected-citations'
import { entryHref, type LibraryEntry } from '@/lib/research-library'

interface Props {
  entries: LibraryEntry[]
  names: Record<string, string>
  thumbnails: Record<string, string>
  explore: (study: Study) => void
  save: (study: Study) => boolean
}

// Each column has equal-height rows. Join their centres in a shared 0–100 scale.
function centre(index: number, count: number) {
  return (index + 0.5) * 100 / count
}

function paper(study: Study) {
  return entryHref({ kind: 'article', value: study.pmid })
}

export default function EvidenceMap({ entries, names, thumbnails, explore, save }: Props) {
  const { trials, compounds } = evidenceMap(entries)
  const [initiallyEmpty] = useState(trials.length === 0)
  const [selected, setSelected] = useState<Study | null>(null)
  const current = selected && trials.includes(selected) ? selected
    : trials.find(study => study.comparator === 'Head-to-head') ?? trials[0]

  return (
    <section className="evidence-map py-5" aria-label="Evidence map">
      {current ? (
        <>
          <p className="text-sm text-ink-muted">
            Choose a trial to trace its compounds and paper. Lines show which compounds each trial studied.
          </p>
          <div className="map-columns map-labels" aria-hidden="true">
            <span>Compound</span><span>Trial</span><span>PubMed</span>
          </div>
          <div className="map-columns">
            <div className="map-stack">
              {compounds.map(slug => (
                <a key={slug} href={'/catalog/' + slug} className="map-compound" data-active={current.compounds.includes(slug)}>
                  <Image src={thumbnails[slug]} unoptimized alt="" width={54} height={54} />
                  {names[slug]}
                </a>
              ))}
            </div>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
              {trials.flatMap((study, i) => study.compounds.map(slug => {
                const start = centre(compounds.indexOf(slug), compounds.length)
                const end = centre(i, trials.length)
                return <path key={study.nct + slug} data-active={current === study} vectorEffect="non-scaling-stroke"
                  d={`M0 ${start} C50 ${start} 50 ${end} 100 ${end}`} />
              }))}
            </svg>
            <div className="map-stack">
              {trials.map(study => (
                <button key={study.nct} aria-pressed={current === study} onClick={() => setSelected(study)}>
                  {study.name}
                  <small>{study.comparator}</small>
                  <span className="sr-only">{study.compounds.map(slug => names[slug]).join(' and ')}, PMID {study.pmid}</span>
                </button>
              ))}
            </div>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
              {trials.map((study, i) => (
                <path key={study.nct} data-active={current === study} vectorEffect="non-scaling-stroke"
                  d={`M0 ${centre(i, trials.length)} H100`} />
              ))}
            </svg>
            <div className="map-stack">
              {trials.map(study => (
                <a key={study.nct} href={paper(study)} rel="noreferrer" data-active={current === study}>
                  <span><span className="sr-only">PubMed </span>{study.pmid}</span>
                  <small>{study.year}</small>
                </a>
              ))}
            </div>
          </div>
          <article className="border-t border-hairline py-5" aria-live="polite">
            <p className="directory-label">{current.name} · {current.comparator} · {current.year}</p>
            <h3 className="my-3 font-serif text-2xl leading-tight tracking-tight sm:text-3xl">{current.title}</h3>
            <p className="max-w-3xl text-ink-muted">{current.context}</p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              <a className="library-action" href={entryHref({ kind: 'trial', value: current.nct })} rel="noreferrer">{current.nct} →</a>
              <a className="library-action" href={paper(current)} rel="noreferrer">Read paper →</a>
              <button aria-haspopup="dialog" onClick={() => explore(current)}>Explore citation →</button>
            </div>
          </article>
        </>
      ) : (
        <div className="pb-5">
          <h3 className="font-serif text-2xl">Start your evidence map</h3>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Save a paper below to see how it connects to a trial and its compounds.
          </p>
        </div>
      )}
      <details className="border-t border-hairline pt-2" open={initiallyEmpty}>
        <summary>Supported studies · {trials.length} of {studies.length} mapped</summary>
        <p className="mb-3 text-sm text-ink-muted">
          Saving either the paper or its trial adds one study to the map. Other citations stay in your library.
        </p>
        {studies.map(study => (
          <div key={study.nct} className="flex flex-wrap items-center justify-between gap-x-5 border-t border-hairline py-2">
            <a className="library-action" href={paper(study)} rel="noreferrer">{study.name} · PMID {study.pmid}</a>
            <button aria-disabled={trials.includes(study)} onClick={() => {
              if (!trials.includes(study) && save(study)) setSelected(study)
            }}>
              {trials.includes(study) ? 'On map' : 'Save paper'}<span className="sr-only"> · {study.name}</span>
            </button>
          </div>
        ))}
      </details>
    </section>
  )
}
