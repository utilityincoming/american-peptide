import type { ReactNode } from 'react'
import Link from 'next/link'
import LocalImage from '@/components/LocalImage'
import { TierBadge } from '@/components/evidence'
import FigureDownloads from '@/components/graphics/FigureDownloads'
import { comparisonHref } from '@/lib/comparison-ids'
import { CHECKED, arms, efficacyDifference, evidenceCards, interval, notations, placebo, points, sources, timeline, trialHref } from '@/lib/enicepatide'
import { incretins } from '@/lib/incretins'
import { getPeptideBySlug } from '@/lib/peptides'

const link = 'inline-flex min-h-11 items-center text-accent underline underline-offset-4'

export const sections = [
  { id: 'estimands', label: 'Two ways to read the same trial' },
  { id: 'safety', label: 'Safety' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'literature', label: 'Literature' },
  { id: 'reconstitution', label: 'Enicepatide reconstitution' },
  { id: 'related', label: 'Related structures' },
]

function Source({ label, href }: { label: string; href: string }) {
  return <a className={link} href={href}>{label} ↗</a>
}

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full min-w-[34rem] text-left text-small tabular-nums">
        <caption className="pb-3 text-left font-semibold">{caption}</caption>
        <thead><tr>{head.map(label => <th key={label} scope="col" className="py-2 pr-4 font-medium">{label}</th>)}</tr></thead>
        <tbody>
          {rows.map(([first, ...cells], i) => (
            <tr key={i} className="border-t border-hairline align-top">
              <th scope="row" className="py-2 pr-4 font-medium">{first}</th>
              {cells.map((cell, j) => <td key={j} className="py-2 pr-4">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Numbering() {
  return (
    <div id="numbering" className="mt-5 space-y-4 border-t border-hairline pt-4 text-small">
      <div>
        <h3 className="font-semibold">CID pending</h3>
        <p className="text-ink-muted">PubChem holds an FDA-deposited substance record for enicepatide and no compound record. The Chemistry verified badge is withheld until a CID exists.</p>
        <Source {...sources.sid} />
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Two notations for the same chain</h3>
        <Table caption="How each source writes the N-terminus and counts positions"
          head={['Source', 'Count', 'Aromatic cap', 'Modified sites']}
          rows={notations.map(n => [n.source ? <a key={n.system} className={link} href={n.source.href}>{n.system}</a> : n.system, n.count, n.cap, n.sites])} />
        <p className="mt-2 text-ink-muted">The supplier puts the fluorine at a different ring position from WHO and FDA. This page follows WHO numbering throughout. In the sequence above, A stands for β-alanine at 1 and Aib at 12.</p>
      </div>
    </div>
  )
}

const bias: Record<string, string> = {
  tirzepatide: 'cAMP-biased at GLP-1R. Potency favors GIPR',
  retatrutide: 'Not assessed here',
  semaglutide: 'Not assessed here',
}

export function NearestNeighbor() {
  const peers = ['tirzepatide', 'retatrutide', 'semaglutide'].map(slug => incretins.find(item => item.slug === slug)!)
  return (
    <section aria-labelledby="how-it-compares" className="bg-surface">
      <div className="mx-auto max-w-6xl space-y-3 text-small">
        <h2 className="text-h2" id="how-it-compares">Nearest neighbor in the class</h2>
        <p>Residues 2–38 of enicepatide match residues 3–39 of tirzepatide, including the C20 diacid side chain. The N-terminus differs and the receptor balance inverts. Enicepatide favors GLP-1R (EC50 0.087 nM against 2.47 nM at GIPR), while tirzepatide favors GIPR.</p>
        <Table caption="Receptors, signaling, weight results and status"
          head={['Compound', 'Receptors', 'Signal bias', 'Largest weight result', 'Status']}
          rows={[
            ['Enicepatide', 'GIP and GLP-1', 'cAMP-biased. β-arrestin-2 about 4% at GLP-1R and 28% at GIPR', `CT388-103 · ${points(arms[arms.length - 1].efficacy)}% at 48 weeks (highest arm, efficacy estimand, congress poster). Counting people who stopped, ${points(arms[arms.length - 1].regimen!.diff)} points vs placebo`, 'Investigational · Phase 3'],
            ...peers.map(p => [<Link key={p.slug} className={link} href={'/catalog/' + p.slug}>{p.name}</Link>, p.receptors, bias[p.slug], p.trial.includes('estimate') ? p.trial : `${p.trial} (${p.arm}, ${p.strategy} estimate)`, p.status]),
          ]} />
        <p className="text-ink-muted">Each result comes from a different trial, population and length of treatment, so the rows cannot be ranked. Efficacy estimates assume everyone stayed on treatment and run higher than the other kind. No head-to-head trial of enicepatide has reported. Roche has registered two in type 2 diabetes, against tirzepatide (<a className="text-accent underline" href={trialHref('NCT07889648')}>NCT07889648</a>) and semaglutide (<a className="text-accent underline" href={trialHref('NCT07988188')}>NCT07988188</a>).</p>
        <div className="flex flex-wrap gap-x-5">
          {peers.map(p => <Link key={p.slug} className={link} href={p.slug === 'retatrutide' ? comparisonHref(['enicepatide', p.slug]) : '/compare/enicepatide-vs-' + p.slug}>Enicepatide vs {p.name}</Link>)}
          <Source {...sources.paper} />
          <Source {...sources.tirzepatide} />
        </div>
      </div>
    </section>
  )
}

export function Mechanism() {
  return (
    <figure className="mx-auto mb-5 max-w-[420px]">
      <FigureDownloads portrait name="enicepatide-mechanism" label="mechanism">
        <LocalImage src="/graphics/atlas/enicepatide-mechanism.svg" width={420} height={540} className="h-auto w-full"
          alt="Enicepatide activates GLP-1R with an EC50 of 0.087 nM and the GIP receptor with an EC50 of 2.47 nM in cell assays" />
      </FigureDownloads>
      <figcaption className="border-t border-hairline pt-3 text-small leading-relaxed text-ink-muted">
        Fig. 2. Receptor activation measured in cells. <a className="text-accent underline" href={sources.paper.href}>PMID 41319798</a>
      </figcaption>
    </figure>
  )
}

export function EvidenceCards() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {evidenceCards.map(card => (
        <li key={card.id} id={'finding-' + card.id} className="min-w-0 rounded-md border border-hairline bg-fill p-4 text-small">
          <p className="flex flex-wrap items-center gap-2 text-ink-muted"><TierBadge tier={card.tier} /> {card.format}</p>
          <h3 className="mt-2 font-semibold">{card.title}</h3>
          <p className="mt-1 text-body font-medium text-ink">{card.figure}</p>
          <ul className="mt-2 list-disc space-y-1 pl-4">{card.points.map(p => <li key={p}>{p}</li>)}</ul>
          <p className="mt-2 text-ink-muted"><strong>Limit.</strong> {card.limit}</p>
          <div className="flex flex-wrap gap-x-4">{card.sources.map(s => <Source key={s.href} {...s} />)}</div>
        </li>
      ))}
    </ul>
  )
}

export function Estimands() {
  return (
    <section id="estimands" className="monograph-section space-y-3 text-small">
      <h2 className="text-h2">Two ways to read the same trial</h2>
      <p>The highest arm shows a {points(-efficacyDifference.diff)}-point difference from placebo under the efficacy estimand (95% CI {interval(efficacyDifference.ci)}). That estimate assumes everyone stayed on treatment. The treatment-regimen estimand includes people who stopped and gives 18.3 points. Both are correct answers to different questions. The 4.2-point gap is almost a fifth of the headline.</p>
      <Table caption="CT388-103 · body weight at 48 weeks · congress poster"
        head={['Target dose arm', 'Efficacy estimand, mean change', 'Treatment-regimen estimand, placebo-adjusted (95% CI)']}
        rows={[...arms, placebo].map(arm => [arm.label, points(arm.efficacy) + '%', arm.regimen ? `${points(arm.regimen.diff)} points (${interval(arm.regimen.ci)})` : 'Comparator'])} />
      <p className="text-ink-muted">The two columns use different scales. The first is change from baseline and the second is the difference from placebo. The poster did not report mean change by arm under the treatment-regimen estimand. Dose labels identify trial arms and are not a protocol.</p>
      <div className="flex flex-wrap gap-x-4"><Source {...sources.slides} /><Source {...sources.obesity} /><Link className={link} href="/glp-1#estimands">How to read these estimates</Link></div>
    </section>
  )
}

export function Safety() {
  const pct = (n: number) => n + '%'
  return (
    <section id="safety" className="monograph-section space-y-3 text-small">
      <h2 className="text-h2">Safety</h2>
      <p>Gastrointestinal events affected 47–65% of each treated group and 28% on placebo, rising broadly with dose. No deaths were reported in the Phase 2 obesity trial.</p>
      <Table caption="CT388-103 · participants with each event, by arm · congress poster"
        head={['Arm', 'Any GI', 'Nausea', 'Vomiting', 'Diarrhea', 'Constipation', 'Serious', 'Left study for AE', 'Left for any reason', 'Reached target dose']}
        rows={[placebo, ...arms].map(a => [a.label, pct(a.gi), pct(a.nausea), pct(a.vomiting), pct(a.diarrhea), pct(a.constipation), pct(a.serious), pct(a.aeDiscontinued), pct(a.anyDiscontinued), a.reachedTarget ? pct(a.reachedTarget) : '—'])} />
      <ul className="list-disc space-y-2 pl-4">
        <li>Across the obesity trial, 5.9% of treated participants stopped treatment for an adverse event, versus 1.3% on placebo. In the type 2 diabetes trial the rates were 2.0% and 0.0% (company release).</li>
        <li>In Phase 1, heart rate rose by a mean of 15.8 beats per minute in the group with the fastest dose increases.</li>
        <li>Both Phase 2 trials excluded people with a personal or family history of medullary thyroid cancer or with past pancreatitis. Several Phase 3 records also list pancreatitis, but not all do.</li>
        <li><strong>Unknown.</strong> No results have been reported on kidney or liver impairment, drug interactions, pregnancy, or treatment beyond 48 weeks.</li>
      </ul>
      <div className="flex flex-wrap gap-x-4"><Source {...sources.slides} /><Source {...sources.diabetes} /><Source {...sources.paper} /><Source label="NCT06525935" href={trialHref('NCT06525935')} /></div>
    </section>
  )
}

export function Pipeline() {
  return (
    <section id="pipeline" className="monograph-section text-small">
      <h2 className="text-h2">Pipeline</h2>
      <ol className="border-b border-hairline">
        {timeline.map(item => (
          <li key={item.when} className="grid gap-x-4 border-t border-hairline py-2 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <span className="font-semibold">{item.when}{item.planned && <span className="block font-normal text-ink-muted">Planned</span>}</span>
            <span>{item.text} <span className="block"><Source {...item.source} /></span></span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-ink-muted">Dates checked {CHECKED}. Registry entries change, so confirm them on ClinicalTrials.gov. Roche’s “fast-track” label for this program is internal and is not an FDA designation.</p>
    </section>
  )
}

export function Literature() {
  return (
    <section id="literature" className="monograph-section text-small">
      <h2 className="text-h2">Literature</h2>
      <p>One primary journal article covers enicepatide, reporting cell, animal and Phase 1 results. Neither Phase 2 trial had a journal publication on <time dateTime={CHECKED}>{CHECKED}</time>. Those figures come from a congress poster, company releases and the trial registry.</p>
      <div className="flex flex-wrap gap-x-4"><Source {...sources.paper} /><Source label="Full text · PMC12771327" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12771327/" /></div>
    </section>
  )
}

export function RelatedMaps() {
  const slugs = ['tirzepatide', 'retatrutide', 'semaglutide', 'cagrilintide', 'petrelintide', 'mazdutide']
  return (
    <section id="related" className="monograph-section">
      <h2 className="text-h2">Related structures</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {slugs.map(slug => (
          <li key={slug}>
            <Link href={'/catalog/' + slug} className="block min-h-11 text-small font-semibold text-accent hover:underline">
              <LocalImage src={`/graphics/atlas/${slug}-thumb.svg`} alt="" width={200} height={200} loading="lazy" className="mb-2 h-auto w-full rounded-md border border-hairline" />
              {getPeptideBySlug(slug)!.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
