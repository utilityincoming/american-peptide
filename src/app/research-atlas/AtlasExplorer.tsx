'use client'

import StudyCorrection from '@/components/StudyCorrection'
import Image from 'next/image'
import Link from 'next/link'
import { pushAtlasView, useAtlasSearch } from './use-atlas-search'
import { mapHref } from '@/lib/map-comparison'
import { atlasHref, initial, lenses, resolveAtlas, type Lens } from '@/lib/atlas-view'
import CatalogFloor from '@/components/CatalogFloor'
import type { DiscoveryFields } from '@/lib/catalog-discovery'
import CopyComparison from '@/components/CopyComparison'
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Network, Orbit, Layers } from 'lucide-react'
import { atlasPath, type AtlasSlug } from '@/lib/atlas-figures'
import { comparisonHref } from '@/lib/comparison-ids'
import styles from './map.module.css'

type Entry = {
  floor: DiscoveryFields['floor']
  slug: AtlasSlug
  name: string
  mass: number
  setting: string
  mechanism: string
  status: string
  context: string
  title: string
  verified: string
  retrieved: string
  year: string
  pmid: string
} & Record<Lens, string[]>

const icons = [Orbit, Network, Layers]
const legend = {
  Receptors: 'Lines show established receptor targets. Select a molecule to see its other connections.',
  Mechanisms: 'Dashed lines indicate a proposed or unresolved mechanism.',
  'Research areas': 'Lines group research topics. They do not imply shared targets or clinical effects.',
}
const perPage = 6
const number = (n: number) => String(n).padStart(2, '0')

function position(count: number, i: number) {
  if (count === 1) return { x: 50, y: 20 }
  if (count === 2) return { x: i ? 80 : 20, y: 50 }
  if (count === 3) return [{ x: 50, y: 18 }, { x: 79, y: 71 }, { x: 21, y: 71 }][i]
  if (count === 4) return [{ x: 22, y: 21 }, { x: 78, y: 21 }, { x: 78, y: 77 }, { x: 22, y: 77 }][i]
  const angle = 2 * Math.PI * i / count - Math.PI / 2
  return { x: 50 + 38 * Math.cos(angle), y: 49 + 34 * Math.sin(angle) }
}

export default function AtlasExplorer({ entries, areas }: { entries: Entry[]; areas: Record<string, string> }) {
  const search = useAtlasSearch()
  const { lens, topic, topics, matches, active } = resolveAtlas(entries, search)
  const href = atlasHref(lens, topic, active.slug)
  const areaSlug = lens === 'Research areas' ? areas[topic] : null
  const page = Math.floor(matches.indexOf(active) / perPage)
  const offset = page * perPage
  const visible = matches.slice(offset, offset + perPage)
  const peers = matches.filter(entry => entry !== active)
  const center = visible.length === 1 ? 66 : 50
  function explore(next: Lens, label: string, focus?: AtlasSlug) {
    const nextHref = atlasHref(next, label, focus ?? entries.find(entry => entry[next].includes(label))!.slug)
    if (href === nextHref) return
    pushAtlasView(nextHref)
  }

  function setSlug(slug: AtlasSlug) {
    explore(lens, topic, slug)
  }

  return (
    <section id="connections" aria-labelledby="connections-title" className="mt-10 scroll-mt-24 border-t border-hairline-strong pt-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="connections-title" className="font-serif text-3xl font-medium tracking-tight">Research connections</h2>
          <p className="mt-2 text-ink-muted">Explore receptors, mechanisms and selected studies for {entries.length} compounds.</p>
        </div>
        <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
          <label className="grid min-w-0 flex-1 gap-1 text-xs font-medium text-ink-muted sm:w-60 sm:flex-none">
            Jump to compound
            <select className={styles.select + ' w-full'} value={active.slug} onChange={e => {
              const entry = entries.find(item => item.slug === e.target.value)!
              const next = entry[lens].length ? lens : 'Mechanisms'
              explore(next, entry[next].includes(topic) ? topic : entry[next][0], entry.slug)
            }}>
              {[...entries].sort((a, b) => a.name.localeCompare(b.name)).map(entry =>
                <option key={entry.slug} value={entry.slug}>{entry.name}</option>)}
            </select>
          </label>
          <div key={href} className="max-w-full rounded-md border border-hairline-strong bg-panel px-3 text-sm font-medium text-accent">
            <CopyComparison href={href} subject="atlas view" />
          </div>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link className="reference-link" href={mapHref([active.slug])}>Compare {active.name} <ArrowRight size={16} /></Link>
        <div role="group" aria-label="Group compounds by" className="flex w-full justify-between gap-1 sm:w-auto sm:gap-3">
          {lenses.map((key, i) => {
            const Icon = icons[i]
            return <button key={key} aria-pressed={key === lens} onClick={() => {
              if (key === lens) return
              if (active[key].length) explore(key, active[key][0], active.slug)
              else explore(key, initial[key])
            }}
              className="flex min-h-11 items-center gap-2 rounded-md px-1 text-xs font-medium hover:bg-fill aria-pressed:bg-ink aria-pressed:text-surface min-[375px]:px-2 sm:px-4 sm:text-sm">
              <Icon aria-hidden className="hidden size-4 sm:block" />{key}
            </button>
          })}
        </div>
        <select aria-label="Map topic" className={styles.select + ' w-full sm:w-80'} value={topic} onChange={e => explore(lens, e.target.value)}>
          {topics.map(label => <option key={label}>{label}</option>)}
        </select>
      </div>
      <div className="grid border border-hairline-strong lg:grid-cols-[1.85fr_1fr]">
        <section className={styles.plate} aria-label="Connection map">
          <div className="flex items-center justify-between gap-2 px-4 pt-4 font-scientific text-xs tracking-widest text-[#b8d4e6] sm:px-6">
            <span>FIG. {number(lenses.indexOf(lens) + 1)} / {lens.toUpperCase()}</span>
            <span>{matches.length > perPage && `${number(offset + 1)}–${number(offset + visible.length)} / `}{number(matches.length)} {matches.length === 1 ? 'COMPOUND' : 'COMPOUNDS'}</span>
          </div>
          <div className={styles.graph}>
            <div className={styles.bearings} aria-hidden="true" />
            <svg className="absolute inset-0 size-full" aria-hidden="true">
              {visible.map((entry, i) => {
                const { x, y } = position(visible.length, i)
                const color = entry === active ? '#87edc1' : '#71aaca'
                return <g key={entry.slug}>
                  <line x1="50%" y1={center + '%'} x2={x + '%'} y2={y + '%'} stroke={color} strokeWidth={entry === active ? 2 : 1.25}
                    strokeDasharray={lens === 'Mechanisms' && entry.status !== 'Established' ? '5 6' : undefined} />
                  <circle cx={(x + 50) / 2 + '%'} cy={(y + center) / 2 + '%'} r="3.5" fill={color} stroke="#0b2135" />
                </g>
              })}
            </svg>
            <div className={styles.hub} style={{ top: center + '%' }}>
              {lens === 'Receptors' ? <Orbit size={24} aria-hidden /> : lens === 'Mechanisms'
                ? <Network size={24} aria-hidden /> : <Layers size={24} aria-hidden />}
              <h2 className={topic.length < 13 ? styles.short : ''}>{topic}</h2>
            </div>
            {visible.map((entry, i) => {
              const { x, y } = position(visible.length, i)
              return <button key={entry.slug} className={styles.node} style={{ left: x + '%', top: y + '%' }}
                aria-pressed={entry === active} onClick={() => setSlug(entry.slug)}>
                <Image unoptimized src={atlasPath(entry.slug) + '/' + entry.slug + '-thumb.svg'} width={112} height={112} alt="" />
                <span>{entry.name}</span>
              </button>
            })}
          </div>
          <div className="flex min-h-14 items-center justify-between gap-3 border-t border-white/20 px-4 py-2 text-xs leading-relaxed text-[#cce3ef] sm:px-6">
            <span>{legend[lens]}</span>
            {matches.length > perPage && <div className="flex items-center gap-2">
              <button className="size-11 disabled:opacity-40" aria-label="Previous group" disabled={!page} onClick={() => setSlug(matches[offset - perPage].slug)}><ChevronLeft /></button>
              {page + 1}/{Math.ceil(matches.length / perPage)}
              <button className="size-11 disabled:opacity-40" aria-label="Next group" disabled={offset + perPage >= matches.length} onClick={() => setSlug(matches[offset + perPage].slug)}><ChevronRight /></button>
            </div>}
          </div>
          <a href="#study" className="flex min-h-11 items-center justify-between gap-2 border-t border-white/20 px-4 text-sm text-[#9ceccb] lg:hidden">
            <span>{active.name}</span><span className="shrink-0">View evidence ↓</span>
          </a>
        </section>
        <article id="study" className="min-w-0 scroll-mt-24 bg-panel p-5 sm:p-7" aria-live="polite">
          <div className="mb-3 flex items-center justify-between gap-2 font-scientific text-xs text-ink-muted">
            <span>COMPOUND {number(entries.indexOf(active) + 1)} / {entries.length}</span>
            <span>{active.slug === 'ghk-cu' ? 'Neutral mass · ' : ''}{active.mass} Da</span>
          </div>
          <h2 className="font-serif text-3xl font-semibold">{active.name}</h2>
          <CatalogFloor floor={active.floor} />
          <p className="mt-2 text-sm text-ink-muted"><strong className="text-accent">{active.status}</strong> · {active.mechanism}</p>
          {active.slug === 'ghk-cu' && <p className="mt-1 text-xs text-ink-muted">The molecular map shows the anion.</p>}
          <div className="reference-panel my-4">
            <p className="mb-2 text-xs font-semibold tracking-wide text-accent uppercase">{active.setting} · Publication · {active.year}</p>
            <p className="text-sm leading-relaxed">{active.context}</p>
            <a href={'https://pubmed.ncbi.nlm.nih.gov/' + active.pmid + '/'} aria-label={'PMID ' + active.pmid + ', ' + active.title} title={active.title} className="mt-1 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline">PMID {active.pmid}<ArrowUpRight size={15} /></a>
            <StudyCorrection pmid={active.pmid} />
          </div>
          <div className="mb-5 text-xs leading-relaxed text-ink-muted">
            <p>Record verified <time dateTime={active.verified}>{active.verified}</time></p>
            <p>PubMed retrieved <time dateTime={active.retrieved}>{active.retrieved}</time></p>
            <Link href="/methodology#evidence-dates" className="inline-block py-1 text-accent underline">How evidence dates work</Link>
          </div>
          <h3 className="mb-2 text-sm font-semibold">Explore connections</h3>
          <div className="flex flex-wrap gap-2">
            {lenses.flatMap(key => active[key].filter(item => item !== topic).map(item =>
              <button key={key + item} onClick={() => explore(key, item, active.slug)}
                className="inline-flex min-h-10 items-center gap-1 rounded-md border border-hairline-strong bg-wash px-2.5 py-1 text-left text-xs text-ink hover:border-accent">
                {item}<ArrowRight aria-hidden size={14} className="shrink-0 text-accent" />
              </button>))}
          </div>
          <Link href={'/catalog/' + active.slug} className="reference-button mt-5 w-full">Read monograph <ArrowRight size={17} /></Link>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 text-sm font-medium text-accent">
            <Link className="inline-flex min-h-11 items-center gap-1 hover:underline" href={areaSlug ? '/catalog?area=' + areaSlug : '/catalog?q=' + encodeURIComponent(active.name)}>
              {areaSlug ? 'Browse area in catalog' : 'Find in catalog'} <ArrowRight size={14} />
            </Link>
            {areaSlug && <Link className="inline-flex min-h-11 items-center hover:underline" href={'/research-areas/' + areaSlug}>Area guide</Link>}
          </div>
          {peers.length > 0 && <details key={href} className="border-t border-hairline-strong text-sm text-accent">
            <summary className="cursor-pointer py-3 font-medium">Compare with another compound</summary>
            {peers.map(peer => <Link className="flex min-h-11 items-center underline" key={peer.slug} href={comparisonHref([active.slug, peer.slug])}>{peer.name}</Link>)}
          </details>}
        </article>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-ink-muted">Research use only. Maps show heavy atom connectivity and omit bond order and stereochemistry. Study settings describe the selected paper only.</p>
    </section>
  )
}
