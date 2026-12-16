import Link from '@/components/HoverPrefetchLink'
import { ArrowRight } from 'lucide-react'
import { topics } from './research-atlas/questions/topics'

const studies = [
  { key: 'blood-pressure', art: 'pressure' },
  { key: 'tumor-progression', art: 'progression' },
  { key: 'hormone-suppression', art: 'hormones' },
]

// Keep each outcome with its paper even when a topic's pair is reordered.
const measures: Record<string, [string, string]> = {
  '28528561': ['ATHOS-3', 'Blood pressure at 3 h'],
  '18305265': ['VASST', 'Mortality at 28 days'],
  '19704057': ['PROMID', 'Time to progression'],
  '25014687': ['CLARINET', 'Progression or death'],
  '35947347': ['Adult trial', 'Estradiol levels'],
  '26683629': ['Pediatric review', 'Pubertal suppression'],
}

export default function HomeResearch() {
  return (
    <section className="home-research" aria-labelledby="home-questions">
      <div className="research-heading">
        <h2 id="home-questions">Research questions</h2>
        <Link href="/research-atlas/questions">All questions <ArrowRight aria-hidden size={16} /></Link>
      </div>
      {studies.map(({ key, art }) => {
        const lead = key === 'blood-pressure'
        const { label, question, context, pair } = topics.find(topic => topic.key === key)!
        const url = '/research-atlas/questions?topic=' + key + '&view='
        return (
          <article key={key} className={lead ? 'research-lead' : 'research-row'}>
            <div aria-hidden className={'study-art ' + art} />
            <div className="research-copy">
              <p className="kicker">{label}</p>
              <h3><Link href={url + 'findings'}>{question}</Link></h3>
              <p className="compounds">{pair.map(paper => paper.entry.name).join(' · ')}</p>
              {lead && <p className="study-context">The trials enrolled different populations. They cannot tell us whether an early rise in blood pressure predicts survival.</p>}
              <nav aria-label={label + ' study views'}>
                {['Findings', 'Mechanisms', 'Structures'].map(view => (
                  <Link key={view} href={url + view.toLowerCase()} aria-label={view + ' for ' + label.toLowerCase()}>{view}</Link>
                ))}
              </nav>
            </div>
            <div className="outcomes">
              {lead && <h4>What the trials measured</h4>}
              <dl>
                {pair.map(({ pmid }) => {
                  const [source, outcome] = measures[pmid]
                  return (
                    <div key={pmid}>
                      <dt><a href={'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'}>{source}</a></dt>
                      <dd>{outcome}</dd>
                    </div>
                  )
                })}
              </dl>
              <details>
                <summary>Study context<span className="sr-only"> for {label}</span></summary>
                <p>{context}</p>
                <div className="flex flex-wrap gap-x-4">
                  {pair.map(({ entry, pmid }) => (
                    <a key={pmid} href={'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'}>{entry.name} · PMID {pmid}</a>
                  ))}
                </div>
              </details>
            </div>
          </article>
        )
      })}
    </section>
  )
}
