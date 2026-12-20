import Link from './HoverPrefetchLink'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { studyDesign } from '@/lib/map-studies'
import type { Comparison } from '@/lib/comparisons'
import type { Peptide } from '@/lib/peptides'
import { getCompoundRecord } from '@/lib/compound-records'
import { catalogEvidence } from '@/lib/catalog-evidence'
import { comparisonHref } from '@/lib/comparison-ids'

function StudyScope({ slug, name }: Peptide) {
  const intro = introductions.get(slug)
  const paper = intro && readings.get(intro.pmid)
  if (!intro || !paper) return null
  return (
    <li className="min-w-0 rounded-lg bg-wash p-4 text-sm leading-relaxed wrap-anywhere">
      <strong>{name}</strong>
      <p className="mt-2 text-ink-muted">{studyDesign(intro.pmid, paper.design)}</p>
      <p className="font-medium">{paper.subject}</p>
      <p className="mt-2">{paper.limit}</p>
      <a className="reference-link mt-2" href={'https://pubmed.ncbi.nlm.nih.gov/' + intro.pmid + '/'}>PubMed {intro.pmid}</a>
    </li>
  )
}

export default function ProfileComparisons({ peptide, guides, neighbors }: {
  peptide: Peptide
  guides: Comparison[]
  neighbors: Peptide[]
}) {
  const partner = neighbors.find(p => introductions.has(p.slug) && introductions.get(p.slug)?.pmid !== introductions.get(peptide.slug)?.pmid)
  const showPapers = partner && introductions.has(peptide.slug)
  const evidence = catalogEvidence(getCompoundRecord(peptide.slug)!)
  return (
    <section id="compare-research" className="monograph-section scroll-mt-28">
      <h2 className="text-h2">Compare research on {peptide.name}</h2>
      {showPapers && (
        <>
          <p className="mb-3 text-sm text-ink-muted">
            What did each paper measure? These studies address different questions and cannot establish which compound works better.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            <StudyScope {...peptide} />
            <StudyScope {...partner} />
          </ul>
        </>
      )}
      {!showPapers && (
        <p className="text-sm leading-relaxed text-ink-muted">
          {evidence.studies
            ? 'Check the study population and primary outcome in the registry before comparing results for ' + peptide.name + ' with other compounds.'
            : 'This profile lists no registered studies for ' + peptide.name + '. Check the original papers for the model studied before drawing conclusions about human outcomes.'}
        </p>
      )}
      <ul className="my-3 divide-y divide-hairline">
        {guides.map(c => (
          <li key={c.slug} className="py-3">
            <Link href={'/compare/' + c.slug} className="reference-link">{c.aName} vs {c.bName}</Link>
            <p className="text-sm text-ink-muted">{c.headline.charAt(0).toUpperCase() + c.headline.slice(1)}</p>
          </li>
        ))}
        {!guides.length && neighbors.map(p => (
          <li key={p.slug} className="py-3">
            <Link href={'/catalog/' + p.slug} className="reference-link">{p.name}</Link>
            <p className="my-1 text-sm text-ink-muted">{p.shortDescription}</p>
            <Link href={comparisonHref([peptide.slug, p.slug])} className="reference-link">Compare {peptide.name} and {p.name} in the tool</Link>
          </li>
        ))}
      </ul>
      <Link className="reference-link" href="/comparison-guides">Browse comparison guides by topic →</Link>
    </section>
  )
}
