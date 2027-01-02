import Link from 'next/link'
import type { CompoundRecord } from '@/lib/compound-record'
import type { SpecRow } from '@/lib/compound-presenter'
import { evidenceSnapshot } from '@/lib/evidence-snapshot'
import { profileCorrections } from '@/lib/profile-history'
import { introductions, readings } from './AtlanticHero'
import { posterStudies } from './PosterStudies'

const link = 'inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline'

export default function ProfileReview({ record, approval, hasFindings }: {
  record: CompoundRecord
  approval?: SpecRow
  hasFindings: boolean
}) {
  const { slug, name } = record
  const { citations, studies, pubmed, registry, verified, overdue } = evidenceSnapshot(record)
  const correction = profileCorrections.get(slug)
  const pmid = introductions.get(slug)?.pmid
  const poster = posterStudies.get(slug)
  const paper = poster ?? (pmid && readings.get(pmid))
  const antibody = slug === 'apitegromab'

  return (
    <section id="record-review" aria-label="Evidence overview" className="scroll-mt-24 border-y border-hairline bg-wash px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl text-sm leading-relaxed">
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
          <p className="text-micro text-accent">Evidence overview</p>
          <p className="text-ink-muted">Record verified <time dateTime={verified}>{verified}</time></p>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-[1.2fr_1fr] md:gap-10">
          <div>
            <p className="font-serif text-2xl leading-tight text-ink">
              {antibody ? 'Apitegromab is a monoclonal antibody' : paper ? paper.design : 'Scope of the saved evidence'}
            </p>
            {antibody ? (
              <div className="mt-2 space-y-2">
                <p><a className="font-semibold text-accent underline" href="https://pubmed.ncbi.nlm.nih.gov/40818473/">SAPPHIRE</a> studied motor function in people with spinal muscular atrophy (SMA).</p>
                <p><a className="font-semibold text-accent underline" href="https://pubmed.ncbi.nlm.nih.gov/42260100/">EMBRAZE</a> studied lean mass during weight loss with tirzepatide. A change in lean mass alone cannot establish a change in strength.</p>
                <Link href="/muscle-preservation" className={link}>Explore muscle preservation research →</Link>
              </div>
            ) : paper ? (
              <>
                <p className="mt-2 text-ink-muted">{paper.limit}</p>
                {poster
                  ? <a href={poster.source.href} className={link}>Open the featured poster · {poster.source.label} ↗</a>
                  : <a href={'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'} className={link}>Read the featured paper · PMID {pmid} ↗</a>}
              </>
            ) : (
              <p className="mt-2 text-ink-muted">
                {studies ? 'A trial registration describes a study plan. Check for published outcomes and the population studied.'
                  : 'This snapshot lists no registered study. Other trials may exist under different names.'}
                {' '}{citations ? 'The publications may include reviews, animal research or laboratory studies.' : 'No PubMed citations are listed in this snapshot.'}
              </p>
            )}
          </div>
          <div>
            <p className="font-semibold text-ink">
              US status · {approval && !approval.unavailable ? approval.display.split(' (')[0] : 'Not verified'}
            </p>
            <p className="mt-1 text-ink-muted">{antibody
              ? 'The listed approval concerns SMA. The lean mass indication remains investigational.'
              : 'Approval applies to specific products and uses. Check the source record for details.'}</p>
            {overdue.length > 0 && <p className="font-medium text-action">{overdue.join(' and ')} review overdue</p>}
            <div className="flex flex-wrap gap-x-4">
              <a className={link} href="#specification">Check source records</a>
              {hasFindings && <a className={link} href="#evidence">Research findings</a>}
              <a className={link} href="#compare-research">Compare {name}</a>
            </div>
          </div>
        </div>
        <details className="mt-2 border-t border-hairline">
          <summary className="min-h-11 cursor-pointer content-center font-medium text-ink">
            Sources and review history · {citations} PubMed {citations === 1 ? 'record' : 'records'} · {studies} registered {studies === 1 ? 'study' : 'studies'}
          </summary>
          <p>PubMed retrieved <time dateTime={pubmed}>{pubmed}</time> · ClinicalTrials.gov retrieved <time dateTime={registry}>{registry}</time></p>
          <p className="mt-1 text-ink-muted">These counts cover saved records. The latest research feed can change independently.</p>
          <div className="flex flex-wrap gap-x-5">
            <Link href="/about#editorial-review" className={link}>American Peptide editorial policy</Link>
            <Link href="/methodology#evidence-dates" className={link}>What these dates mean</Link>
            <Link href="/about/contact" className={link}>Report a correction</Link>
          </div>
        </details>
        {correction && (
          <div className="mt-2 border-l-2 border-accent pl-4">
            <strong>Correction · <time dateTime={correction.date}>{correction.date}</time></strong>
            <p className="mt-1 max-w-3xl">{correction.note}</p>
            <div className="flex flex-wrap gap-x-4">
              {correction.sources.map(id => <a key={id} className={link} href={'https://clinicaltrials.gov/study/' + id}>{id} ↗</a>)}
              <Link href="/data/2026.12.13" className={link}>Archived release</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
