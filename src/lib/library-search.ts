import { COMPARE, DESIGN_LAB, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import { suggestCatalogMatches } from './catalog-query'
import { CATEGORIES } from '@/lib/peptide-taxonomy'
import { matchesResearch, researchTerms } from '@/lib/research-search'
import type { SearchCard } from '@/lib/search-index-client'
import { commandFilters, createSequenceIndex, matchesFacets, searchSequences, type MotifHit, type SequenceIndex } from '@/lib/catalog-search'

type ItemKind = 'peptide' | 'category' | 'page'

export interface CommandItem {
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
export interface PeptideSearch {
  cards: SearchCard[]
  items: CommandItem[]
  sequences: SequenceIndex
}

export function peptideSearch(cards: SearchCard[]): PeptideSearch {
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
  items: CommandItem[]
}

export function buildGroups(query: string, search: PeptideSearch | null): Group[] {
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
    { title: 'Peptides', items: q || facets.size ? peptides : peptides.slice(0, 8) },
    { title: 'Categories', items: facets.size ? [] : categories },
    { title: 'Pages', items: facets.size ? [] : pages },
  ].filter((g) => g.items.length > 0)
}

// Reserve space for navigation matches even when many profiles mention a term.
// Enter keeps the full catalog search for names, aliases and sequence fragments.
export function homeResults(query: string, search: PeptideSearch | null) {
  const text = query.trim().toLowerCase()
  const groups = buildGroups(text, search)
  const peptides = groups.find(g => g.items[0].kind === 'peptide')?.items ?? []
  const rank = (item: CommandItem) => {
    const label = item.label.toLowerCase()
    return label === text ? 0 : label.startsWith(text) ? 1 : label.includes(text) ? 2 : 3
  }
  const links = groups.flatMap(g => g.items[0].kind === 'peptide' ? [] : g.items)
    .sort((a, b) => rank(a) - rank(b))
  const first = links[0]
  const direct = first && (rank(first) === 0 || (
    text.length >= 3 && !peptides.length && rank(first) < 3 && (!links[1] || rank(links[1]) > rank(first))
  ))
  const pages = links.slice(0, Math.max(2, 5 - peptides.length))
  const profiles = !peptides.length && !pages.length && search && !commandFilters(query).facets.size
    ? suggestCatalogMatches(search.cards, text).map(peptideItem)
    : peptides.slice(0, 5 - pages.length)
  return {
    items: direct ? [...pages, ...profiles] : [...profiles, ...pages],
    destination: direct ? first.href : null,
  }
}
