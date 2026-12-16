'use client'

import { COMPARE, DESIGN_LAB, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  FlaskConical,
  Layers,
  Compass,
  CornerDownLeft,
  ArrowDown,
  ArrowUp,
  X,
} from 'lucide-react'
import { CATEGORIES } from '@/lib/peptide-taxonomy'
import { matchesResearch, researchTerms } from '@/lib/research-search'
import type { SearchCard } from '@/lib/search-index-client'
import { loadSearchIndex } from '@/lib/search-index-client'

import { commandFilters, createSequenceIndex, matchesFacets, searchSequences, type MotifHit, type SequenceIndex } from '@/lib/catalog-search'
import MotifSnippet, { describeMotif } from './MotifSnippet'

type ItemKind = 'peptide' | 'category' | 'page'

interface CommandItem {
  id: string
  hit?: MotifHit
  kind: ItemKind
  label: string
  subtitle?: string
  hint?: string
  href: string
  keywords: string
}

const PAGES: CommandItem[] = [
  { id: 'page-map-gallery', kind: 'page', label: 'Molecular gallery', href: '/research-atlas/gallery', keywords: 'atlas structure formula molecular weight mass pubchem cid svg zoom' },
  { id: 'page-map-comparison', kind: 'page', label: 'Compare molecular maps', href: '/research-atlas/compare', keywords: 'atlas structure side by side peptide molecular weight mass pubchem svg' },
  { id: 'page-evidence-dates', kind: 'page', label: 'How evidence dates work', subtitle: 'Record reviews, retrieval dates and certificate limits', href: '/methodology#evidence-dates', keywords: 'verified verification overdue certificate coa dates evidence' },
  { id: 'page-compare', kind: 'page', label: COMPARE.label, subtitle: COMPARE.description, href: COMPARE.href, keywords: 'compare head to head comparison guides' },
  { id: 'page-tools', kind: 'page', label: 'Tools', href: '/tools', keywords: 'tools directory calculators lab' },
  { id: 'page-calculator-beta', kind: 'page', label: 'Peptide Calculator (Beta)', href: '/tools/calculator-beta', keywords: 'calculator beta experimental conversions' },
  {
    id: 'page-home',
    kind: 'page',
    label: 'Home',
    href: '/',
    keywords: 'home landing americanpeptide',
  },
  {
    id: 'page-catalog',
    kind: 'page',
    label: 'Catalog',
    subtitle: 'Browse the full peptide reference',
    href: '/catalog',
    keywords: 'catalog browse peptides reference',
  },
  {
    id: 'page-learn',
    kind: 'page',
    label: 'Learn',
    subtitle: 'Synthesis, research areas & glossary',
    href: '/learn',
    keywords: 'learn education hub resources guides synthesis glossary research areas terminology',
  },
  {
    id: 'page-synthesis',
    kind: 'page',
    label: 'Synthesis',
    subtitle: 'How peptides are made — cost & cold chain',
    href: '/synthesis',
    keywords: 'synthesis manufacturing how peptides are made spps hplc purification lyophilization cost coa cold chain quality purity',
  },
  {
    id: 'page-compatibility',
    kind: 'page',
    label: 'Compatibility & Stability',
    subtitle: 'Mixing, degradation & handling chemistry',
    href: '/learn/compatibility',
    keywords: 'compatibility stability mixing blend combine pairing stacking degradation reconstitution storage handling matrix',
  },
  {
    id: 'page-blend-calculator',
    kind: 'page',
    label: 'Blend Calculator',
    subtitle: 'Combine peptides into one vial — blend math',
    href: '/tools/blend-calculator',
    keywords: 'blend calculator combine mix multiple peptides one vial doses draw volume beta',
  },
  {
    id: 'page-design-lab',
    kind: 'page',
    label: DESIGN_LAB.label,
    subtitle: DESIGN_LAB.description,
    href: DESIGN_LAB.href,
    keywords: 'design lab sequence properties molecular weight net charge isoelectric point pi gravy hydropathy extinction coefficient builder beta',
  },
  {
    id: 'page-research-workspace',
    kind: 'page',
    label: RESEARCH_WORKSPACE.label,
    subtitle: RESEARCH_WORKSPACE.description,
    href: RESEARCH_WORKSPACE.href,
    keywords: 'research workspace compare peptides clinical trials hydropathy gravy sequence forge pulse',
  },
  {
    id: 'page-research-atlas',
    kind: 'page',
    label: 'Research Atlas',
    subtitle: 'Map peptide connections and explore cited studies',
    href: '/research-atlas',
    keywords: 'atlas illustrated molecule receptor target mechanism research area',
  },
  {
    id: 'page-research-areas',
    kind: 'page',
    label: 'Research Areas',
    subtitle: 'Browse peptides by indication',
    href: '/research-areas',
    keywords: 'research areas indication use case weight loss wound healing cognition longevity guide',
  },
  {
    id: 'page-glossary',
    kind: 'page',
    label: 'Glossary',
    subtitle: 'Peptide terms & definitions',
    href: '/glossary',
    keywords: 'glossary terms definitions dictionary meaning what is reconstitution glp-1 gravy',
  },
  {
    id: 'page-research',
    kind: 'page',
    label: 'Peptide Agent',
    subtitle: 'AI research assistant',
    href: '/research',
    keywords: 'peptide agent research chat ai assistant',
  },
  {
    id: 'page-trials',
    kind: 'page',
    label: 'Clinical Trials',
    subtitle: 'ClinicalTrials.gov search',
    href: '/trials',
    keywords: 'trials clinical clinicaltrials studies recruiting phase',
  },
  {
    id: 'page-compounds',
    kind: 'page',
    label: 'Compound Search',
    subtitle: 'Verified monographs + PubChem lookup',
    href: '/compounds',
    keywords: 'compounds monograph catalog pubchem structure molecule chemistry cid',
  },
  {
    id: 'page-builder',
    kind: 'page',
    label: PEPTIDE_FORGE.label,
    subtitle: PEPTIDE_FORGE.description,
    href: PEPTIDE_FORGE.href,
    keywords: 'peptideforge builder build amino acid sequence game xp challenge',
  },
  {
    id: 'page-calculator',
    kind: 'page',
    label: 'Reconstitution Calculator',
    subtitle: 'Dose, dilution, and syringe-unit math',
    href: '/tools/reconstitution-calculator',
    keywords: 'tools calculator reconstitution dose dilution syringe insulin units',
  },
  {
    id: 'page-coa-decoder',
    kind: 'page',
    label: 'COA Decoder',
    subtitle: 'Read & grade a Certificate of Analysis',
    href: '/tools/coa-decoder',
    keywords: 'coa certificate of analysis purity hplc mass spec peptide content endotoxin quality grade transparency',
  },
  {
    id: 'page-lab-tools',
    kind: 'page',
    label: 'Lab Tools',
    subtitle: 'Batch COAs, catalog feed, sourcing intake',
    href: '/tools/lab',
    keywords: 'lab tools batch coa catalog api key sourcing standard intake scorecard',
  },
  {
    id: 'page-tracker',
    kind: 'page',
    label: 'Protocol Tracker',
    subtitle: 'Private local-first log, protocols & vial stock',
    href: '/tools/tracker',
    keywords: 'tracker protocol log logbook plan stock vial dose cost per dose private local offline bench record beta',
  },
  {
    id: 'page-workspace',
    kind: 'page',
    label: 'Saved Workspace',
    subtitle: 'Your watchlist, latest research & saved designs',
    href: '/workspace',
    keywords: 'workspace watchlist saved designs my peptides tracking latest research personal',
  },
  {
    id: 'page-melanocortin',
    kind: 'page',
    label: 'Melanocortin Research Hub',
    href: '/melanocortin',
    keywords: 'melanocortin mc1r mc3r mc4r mc5r pt-141 bremelanotide',
  },
  {
    id: 'page-developers',
    kind: 'page',
    label: 'Developers / API',
    subtitle: 'Open catalog JSON API',
    href: '/developers',
    keywords: 'developers api json open data catalog endpoint integrate cc-by',
  },
]

// Built from the fetched search index (see loadSearchIndex).
interface PeptideSearch {
  cards: SearchCard[]
  items: CommandItem[]
  sequences: SequenceIndex
}

function peptideSearch(cards: SearchCard[]): PeptideSearch {
  return { cards, items: cards.map(peptideItem), sequences: createSequenceIndex(cards) }
}

const peptideItem = (p: SearchCard): CommandItem => ({
  id: `peptide-${p.slug}`,
  kind: 'peptide',
  label: p.name,
  subtitle: p.shortDescription,
  hint: p.aliases?.length ? `aka ${p.aliases.join(', ')}` : undefined,
  href: `/catalog/${p.slug}`,
  keywords: [
    p.name,
    ...(p.aliases ?? []),
    p.shortDescription,
    ...p.categories,
    p.topics,
  ]
    .join(' ')
    .toLowerCase(),
})

const CATEGORY_ITEMS: CommandItem[] = CATEGORIES.map((c) => ({
  id: `cat-${c.id}`,
  kind: 'category',
  label: `${c.label} peptides`,
  subtitle: c.blurb,
  href: `/catalog/category/${c.id}`,
  keywords: [c.label, c.id, c.blurb].join(' ').toLowerCase(),
}))

interface Group {
  title: string
  Icon: typeof FlaskConical
  items: CommandItem[]
}

function buildGroups(query: string, search: PeptideSearch | null): Group[] {
  const { text, facets } = commandFilters(query)
  const q = text.toLowerCase()
  const terms = researchTerms(text)
  const includes = (item: CommandItem) => item.keywords.includes(q) || matchesResearch(item.keywords, terms)
  const filter = (items: CommandItem[]) =>
    q ? items.filter(includes) : items

  const matches = search ? searchSequences(search.sequences, text, facets.get('exact') === 'yes' ? 0 : 1) : new Map<string, MotifHit>()
  const peptides = (search?.items ?? []).flatMap((item, index) => {
    if (!search || !matchesFacets(search.cards[index], facets)) return []
    const hit = matches.get(item.id.slice('peptide-'.length))
    if (!hit && !includes(item)) return []
    const card = search.cards[index]
    const exact = [card.name, ...(card.aliases ?? [])].some(name =>
      terms.length && researchTerms(name).join(' ') === terms.join(' '),
    )
    const hint = !hit && !exact && card.topics && matchesResearch(card.topics, terms)
      ? card.topics
      : item.hint
    return [{ ...item, hit, exact, hint }]
  })
  if (terms.length && !matches.size) peptides.sort((a, b) => Number(b.exact) - Number(a.exact))
  const categories = filter(CATEGORY_ITEMS)
  const pages = filter(
    PAGES.map((p) => ({
      ...p,
      keywords: `${p.keywords} ${p.label.toLowerCase()}`,
    })),
  )

  return [
    { title: 'Peptides', Icon: FlaskConical, items: q || facets.size ? peptides : peptides.slice(0, 8) },
    { title: 'Categories', Icon: Layers, items: facets.size ? [] : categories },
    { title: 'Pages', Icon: Compass, items: facets.size ? [] : pages },
  ].filter((g) => g.items.length > 0)
}

/**
 * The search dialog itself: catalog index, motif search and results. Loaded on
 * demand by the header's CommandPalette shell (see CommandPalette.tsx) so the
 * peptide catalog isn't in every page's initial JavaScript. It is mounted only
 * while open, so closing discards the query and selection.
 */
export default function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  // undefined while loading, null if the index could not be fetched.
  const [search, setSearch] = useState<PeptideSearch | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    void loadSearchIndex().then((cards) => {
      if (live) setSearch(cards ? peptideSearch(cards) : null)
    })
    return () => {
      live = false
    }
  }, [])
  const groups = useMemo(() => buildGroups(query, search ?? null), [query, search])
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])

  // A new query restarts the selection at the top (adjusted during render).
  const [selectedFor, setSelectedFor] = useState(query)
  if (selectedFor !== query) {
    setSelectedFor(query)
    setSelected(0)
  }

  useEffect(() => {
    const previousFocus = document.activeElement
    const t = window.setTimeout(() => inputRef.current?.focus(), 10)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(t)
      document.body.style.overflow = prevOverflow
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [])

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-cmd-index="${selected}"]`,
    )
    el?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  const choose = useCallback(
    (item: CommandItem) => {
      onClose()
      router.push(item.href)
    },
    [onClose, router],
  )

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelected((s) => (flat.length ? (s + 1) % flat.length : 0))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelected((s) =>
        flat.length ? (s - 1 + flat.length) % flat.length : 0,
      )
      return
    }
    if (e.key === 'Enter') {
      const item = flat[selected]
      if (item) {
        e.preventDefault()
        choose(item)
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Site search"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
        if (event.key === 'Tab') {
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([tabindex="-1"]), input',
          )
          const first = controls[0]
          const last = controls[controls.length - 1]
          const from = event.shiftKey ? first : last
          const to = event.shiftKey ? last : first
          if (event.target === from) {
            event.preventDefault()
            to?.focus()
          }
        }
      }}
      className="fixed inset-0 z-[60] flex items-start justify-center px-2 pt-3 pb-4 sm:px-4 sm:pt-[8vh]"
    >
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => onClose()}
        className="absolute inset-0 bg-surface-deep/75 backdrop-blur-sm"
      />

      <div className="relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface sm:max-h-[84dvh] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
        <div className="directory-label search-heading">Search the library</div>
        <div className="flex items-center gap-3 border-b-2 border-hairline bg-wash px-4 pb-3 focus-within:border-[var(--crest-wave)]">
          <Search className="h-4 w-4 shrink-0 text-ink-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Search names, mechanisms, questions or motifs…"
            className="min-w-0 flex-1 bg-transparent font-serif text-2xl text-ink placeholder:text-ink-subtle focus:outline-none sm:text-3xl"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-label="Search query"
            aria-controls="cmd-results"
            aria-activedescendant={
              flat[selected] ? `cmd-${flat[selected].id}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); inputRef.current?.focus() }}
              aria-label="Clear search"
              className="min-h-11 text-sm text-[var(--crest-wave)] hover:underline"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => onClose()}
            aria-label="Close search"
            className="absolute top-1 right-3 grid size-11 place-items-center rounded-md text-ink hover:bg-fill-strong"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {search === undefined && (
          <p role="status" className="px-3 py-2 text-xs text-ink-subtle">
            Loading peptides…
          </p>
        )}
        {search === null && (
          <p role="status" className="px-3 py-2 text-xs text-ink-subtle">
            Peptide search is unavailable right now. Pages and categories still work.
          </p>
        )}
        <div
          ref={listRef}
          id="cmd-results"
          role="listbox"
          aria-label="Search results"
          className="max-h-[73dvh] overflow-y-auto overscroll-contain px-2 sm:max-h-[60dvh] sm:px-4"
        >
          {flat.length === 0 && search === undefined ? null : flat.length === 0 ? (
            <div className="px-3 py-10 text-center text-sm text-ink-subtle">
              No results for{' '}
              <span className="text-ink/70">&ldquo;{query}&rdquo;</span>.
              Try a peptide name, alias, or category.
            </div>
          ) : (
            groups.map((g) => {
              const startIndex = flat.indexOf(g.items[0])
              return (
                <div key={g.title} className="mb-1">
                  <div className="flex items-center gap-2 px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-widest text-[var(--crest-wave)]">
                    <g.Icon className="h-3 w-3 text-accent" />
                    {g.title}
                  </div>
                  {g.items.map((item, i) => {
                    const idx = startIndex + i
                    const active = idx === selected
                    return (
                      <button
                        type="button"
                        key={item.id}
                        id={`cmd-${item.id}`}
                        role="option"
                        aria-label={item.hit ? item.label + '. ' + describeMotif(item.hit) : undefined}
                        aria-selected={active}
                        data-cmd-index={idx}
                        onMouseEnter={() => setSelected(idx)}
                        onClick={() => choose(item)}
                        className={
                          'flex w-full items-center gap-3 border-t border-hairline px-3 py-3 text-left transition-colors ' +
                          (active
                            ? 'bg-panel text-ink shadow-[inset_3px_0_var(--crest-coral)]'
                            : 'text-ink/80 hover:bg-fill-strong')
                        }
                      >
                        <div className="min-w-0 flex-1">
                          <div className="items-baseline gap-2 sm:flex">
                            <span className="block max-w-full shrink-0 truncate font-serif text-xl text-ink">
                              {item.label}
                            </span>
                            {item.hint && (
                              <span className="block truncate text-[11px] text-ink-subtle">
                                {item.hint}
                              </span>
                            )}
                          </div>
                          <MotifSnippet hit={item.hit} />
                          {item.subtitle && (
                            <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                        <CornerDownLeft
                          className={
                            'h-3.5 w-3.5 shrink-0 transition-opacity ' +
                            (active
                              ? 'text-accent opacity-100'
                              : 'opacity-0')
                          }
                        />
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-hairline bg-fill px-4 py-2 text-[11px] text-ink-subtle">
          <div className="flex items-center gap-3">
            <Hint icon={<ArrowDown className="h-3 w-3" />}>
              <Hint icon={<ArrowUp className="h-3 w-3" />}>navigate</Hint>
            </Hint>
            <Hint icon={<CornerDownLeft className="h-3 w-3" />}>open</Hint>
          </div>
          <span>
            {flat.length} result{flat.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </div>
  )
}

function Hint({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-hairline-strong bg-fill text-ink-subtle">
        {icon}
      </span>
      <span>{children}</span>
    </span>
  )
}
