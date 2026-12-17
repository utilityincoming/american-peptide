import StudyLinks from '@/components/StudyLinks'
import ReturnTrail from '@/components/atlas/ReturnTrail'
import { MonographTitle, introductions } from './AtlanticHero'
import { MapCollections, MonographMap, RelatedStructures } from '@/components/graphics/MonographMap'
import { formulaParts } from '@/lib/chemical-formula'
import { mapSlugs } from '@/lib/map-comparison'
import { hasAtlasFigures } from '@/lib/atlas-figures'
import { AtlasMechanism, AtlasEvidence } from '@/components/graphics/AtlasFigures'
import HelixHero from '@/components/graphics/HelixHero'
import { GlassArt } from '@/components/graphics/GlassArt'
import { monographArt } from '@/lib/monograph-art'
import { estimandHeading } from '@/lib/estimands'
import EstimandTable from '@/components/EstimandTable'
import { componentBlendHref } from '@/lib/blend-math'
import { cognitionQuestions, type MonographQuestion } from '@/lib/incretin-questions'
import ResearchFindings, { hasEvidenceNotes } from '@/components/ResearchFindings'
import CitationExportBar from '@/components/CitationExportBar'
import { catalogSequence, toolHref } from '@/lib/tool-handoff'
import PartnerExit from '@/components/PartnerExit'
import { RecordCompound } from '@/components/RecentPartnerAccess'
import MindfulPartnerBridge from '@/components/MindfulPartnerBridge'
import type { Metadata } from 'next'
import { AgentQuestion } from '@/components/AgentQuestion'
import Link from 'next/link'
import citationPapers from '@/app/research/citations/featured.json'
import { notFound } from 'next/navigation'
import {
  breadcrumbJsonLd,
  buildAgentHandoff,
  buildCorrectionHandoffUrl,
  datasetJsonLd,
  faqPageJsonLd,
  molecularEntityJsonLd,
  webPageJsonLd,
} from '@/lib/schema'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Flag,
  FlaskConical,
  HelpCircle,
  Info,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Syringe,
} from 'lucide-react'
import {
  PEPTIDES,
  CATEGORIES,
  getPeptideBySlug,
  getComponents,
  getBlendsContaining,
  SYNTHESIS_DIFFICULTY_LABEL,
  type Peptide,
} from '@/lib/peptides'
import { getAreasForPeptide } from '@/lib/research-areas'
import Figure from '@/components/Figure'
import { catalogStructure } from '@/lib/peptide-visuals'
import { sequenceGrid } from '@/lib/incretin-sequence'
import { TrialCharts } from '@/components/graphics/IncretinFigures'
import IncretinOverview from '@/components/IncretinOverview'
import { incretinFor, incretins, relatedMetabolicSlugs, researchLinks, referenceEndpoints } from '@/lib/incretins'
import { curatedPairHref, comparisonsFor } from '@/lib/comparisons'
import GlossaryText from '@/components/GlossaryText'
import { monographDescription, monographTitle, fitTitle } from '@/lib/page-meta'
import { RESEARCH_AREAS } from '@/lib/research-areas'
import { IS_APP_BUILD } from '@/lib/platform'
import { getPubchemVerification } from '@/lib/verification'
import { catalogVerification } from '@/lib/catalog-verification'
import { molecularWeightClaim, molecularFormulaClaim } from '@/lib/evidence'
import { catalogClaims, isLoadBearing, reconPresetFor, publishedPresetClaims } from '@/lib/evidence/from-catalog'
import { certificateStatus, currentPurity, reconcileCompoundSources } from '@/lib/evidence/from-vendors'
import { TierBadge, EvidenceFloor } from '@/components/evidence'
import { publicationLabel } from '@/lib/literature-review'
import { getLatestResearch } from '@/lib/freshness'
import AgentPrompt from '@/components/AgentPrompt'
import PathwayDiagram from '@/components/PathwayDiagram'
import PeptideStory from '@/components/PeptideStory'
import MonographJumpRail from '@/components/MonographJumpRail'
import TrustSignalMatrix from '@/components/TrustSignalMatrix'
import WatchButton from '@/components/WatchButton'
import AffiliateDisclosure from '@/components/AffiliateDisclosure'
import LastUpdated from '@/components/LastUpdated'
import { ResidueInspectionProvider } from '@/components/ResidueInspection'
import SequencePropertyStrip from '@/components/SequencePropertyStrip'
import MonographCatalogActions from '@/components/MonographCatalogActions'
import AnalyticalMassLab from '@/components/AnalyticalMassLab'
import CompoundStructureCard from '@/components/StructurePreview'
import VendorSignalBar from '@/components/VendorSignalBar'
import ThymosinBeta4Figure from '@/components/ThymosinBeta4Figure'
import CompoundDossier, { type CompareRow } from '@/components/CompoundDossier'
import EvidenceLine from '@/components/EvidenceLine'
import { evidenceSnapshot } from '@/lib/evidence-snapshot'
import { staleFields } from '@/lib/compound-record'
import { getCompoundRecord } from '@/lib/compound-records'
import { presentCompound, compoundEntityInput, TRIAL_COUNT_LABEL } from '@/lib/compound-presenter'
import { comparisonHref } from '@/lib/comparison-ids'
import {
  vendorHref,
  type Vendor,
} from '@/lib/vendors'

const SITE = 'https://americanpeptide.com'

const exploreLink = 'inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline'

// ISR: re-render at most once per day so the live "Latest research" section
// stays current without rebuilding. External fetches in getLatestResearch are
// themselves day-cached and fail soft, so this never blocks or breaks a render.
export const revalidate = 86400

function recordOf(slug: string) {
  const record = getCompoundRecord(slug)
  if (!record) throw new Error(`no compound record for catalog slug '${slug}'`)
  return record
}

interface RouteParams {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return PEPTIDES.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const { slug } = await params
  const peptide = getPeptideBySlug(slug)
  if (!peptide) return { title: 'Not Found' }

  const url = `${SITE}/catalog/${peptide.slug}`
  const title = monographTitle(peptide.name, peptide.slug)
  const description = monographDescription(peptide.slug, peptide.shortDescription)
  return {
    title: incretinFor(slug) ? { absolute: title } : fitTitle(title),
    keywords: incretinFor(slug)?.keywords,
    description,
    alternates: {
      canonical: url,
      types: { 'text/markdown': `${url}.md` },
    },
    openGraph: {
      images: [{ url: `${url}/opengraph-image`, width: 1200, height: 630, alt: `${peptide.name} — structure, trials and sourcing evidence` }],
      title,
      description,
      url,
      type: 'article',
    },
  }
}

export default async function PeptideDetailPage({ params }: RouteParams) {
  const { slug } = await params
  const peptide = getPeptideBySlug(slug)
  if (!peptide) notFound()

  // One path for identifiers, status, trials and literature: record → presenter.
  // The page, the .md twin and the JSON-LD all print this view.
  const record = recordOf(peptide.slug)
  const view = presentCompound(record)
  const art = monographArt(peptide)
  const hasMap = mapSlugs.has(peptide.slug)
  const atlasSlug = hasAtlasFigures(peptide.slug) ? peptide.slug : null
  const incretin = incretinFor(peptide.slug)
  const approval = view.spec.find(row => row.key === 'approvalStatus')
  const evidenceCompound = incretin ?? (hasEvidenceNotes(peptide.slug) && approval
    ? { slug: peptide.slug, status: approval.display }
    : null)
  const parent = incretin ? { name: 'GLP-1 Peptides', path: '/glp-1' } : { name: 'Catalog', path: '/catalog' }

  const components = getComponents(peptide)
  const partOfBlends = getBlendsContaining(peptide.slug)

  // Rotate through category neighbours instead of linking every record to the first three.
  const position = PEPTIDES.findIndex((p) => p.slug === peptide.slug)
  const related = [...PEPTIDES.slice(position + 1), ...PEPTIDES.slice(0, position)].filter(
    (p) =>
      p.slug !== peptide.slug &&
      !p.unlisted &&
      p.categories.some((c) => peptide.categories.includes(c)) &&
      !components.some((comp) => comp.slug === p.slug),
  ).slice(0, 3)

  const areas = getAreasForPeptide(peptide)
  const latest = await getLatestResearch(peptide)
  // Fall back to listed registry entries when the live feed is empty.
  const recentTrials = latest.trials.length > 0 || !incretin ? latest.trials : view.trials.groups
    .flatMap(group => group.trials)
    .sort((a, b) => b.nctId.localeCompare(a.nctId))
    .slice(0, 3)
    .map(t => ({ ...t, phase: t.phases, url: t.href }))

  const registry = getPubchemVerification(peptide.slug)
  // The copper complexes have neutral catalog formulas and charged PubChem forms.
  const differentForm = registry?.molecularFormula && peptide.molecularFormula &&
    registry.molecularFormula !== peptide.molecularFormula
  const verification = catalogVerification(peptide)
  const mwClaim = molecularWeightClaim(verification)
  const mfClaim = molecularFormulaClaim(verification)

  const url = `${SITE}/catalog/${peptide.slug}`
  const nctIds = latest.trials.map((t) => t.nctId).filter(Boolean).slice(0, 3)

  // Strict reference-only JSON-LD: MolecularEntity derived strictly from
  // verified catalog fields (name, molecularWeight, sameAs PubChem/UniProt URLs,
  // license: CC BY 4.0). Zero Product, Offer, Drug, or MedicalEntity fields.
  const entityInput = {
    ...compoundEntityInput(view),
    shortDescription: peptide.shortDescription,
    aliases: peptide.aliases,
  }
  const entityLd = molecularEntityJsonLd(entityInput)

  const breadcrumbLd = breadcrumbJsonLd([
    parent,
    { name: peptide.name, path: `/catalog/${peptide.slug}` },
  ])

  // The live feed can refresh independently of the verified compound record.
  const webPageLd = webPageJsonLd({
    url,
    name: `${peptide.name} — AmericanPeptide.com Catalog`,
    description: peptide.shortDescription,
    dateModified: view.lastVerified,
    mainEntityId: `${url}#entity`,
  })

  // FAQPage has had no Google rich result since May 2026. It is emitted for
  // entity extraction (answer engines and knowledge graphs read the Q&A pairs),
  // not for a SERP feature.
  const questions: MonographQuestion[] = incretin
    ? [...(peptide.faqs ?? []), ...cognitionQuestions(incretin)]
    : peptide.faqs ?? []
  const faqLd = questions.length ? faqPageJsonLd(questions) : null
  const datasetLd = datasetJsonLd(entityInput)
  const headToHeads = comparisonsFor([peptide.slug]).slice(0, 2)

  // "Compare with": curated head-to-head partners first, then same-category
  // neighbours. Preserve interactive comparisons for pairs without a guide.
  const partnerSlugs = [
    ...comparisonsFor([peptide.slug]).map((c) => (c.aSlug === peptide.slug ? c.bSlug : c.aSlug)),
    ...related.map((p) => p.slug),
  ].filter((s, i, all): s is string => !!s && s !== peptide.slug && all.indexOf(s) === i && !!getPeptideBySlug(s))
  const compareRows: CompareRow[] = partnerSlugs.slice(0, 3).map((s) => {
    const other = presentCompound(recordOf(s))
    const shown = (k: string) => other.spec.find((r) => r.key === k)?.display ?? ''
    return {
      slug: s,
      name: other.name,
      formula: shown('molecularFormula'),
      weight: shown('molecularWeight'),
      approval: shown('approvalStatus').split(' (')[0],
      href: curatedPairHref([peptide.slug, s]) ?? comparisonHref([peptide.slug, s]),
    }
  })

  // Key facts beside the title: the figures a reader scans for first.
  const residueCount = catalogStructure(peptide).count
  const keyFacts: [string, string][] = [
    ['Mass', peptide.molecularWeight != null ? `${peptide.molecularWeight.toLocaleString('en-US', { maximumFractionDigits: 2 })} Da` : '—'],
    peptide.slug === 'nad-plus' ? ['Class', 'Coenzyme'] : ['Length', residueCount ? `${residueCount} aa` : '—'],
    ['Formula', peptide.molecularFormula ?? '—'],
    ['FDA', approval?.unavailable ? 'Unresolved' : peptide.fdaApproved ? 'Approved' : 'Not approved'],
  ]
  if (view.trials.listed) keyFacts.push([TRIAL_COUNT_LABEL, String(view.trials.listed)])
  if (view.literature.items.length) keyFacts.push(['Recent papers', String(view.literature.items.length)])

  const preset = reconPresetFor(peptide.slug)
  const analyticalState = {
    compound: peptide.slug, mw: peptide.molecularWeight, seq: catalogSequence(peptide.sequence),
  }
  const calcHandoffHref = toolHref('calculator', { ...analyticalState, vial: preset?.vialMg }, preset)
  const agentHandoff = buildAgentHandoff({
    slug: peptide.slug,
    name: peptide.name,
    pubchemCid: peptide.pubchemCid,
    uniprotId: peptide.uniprotId,
    nctIds,
  })
  const correctionHref = buildCorrectionHandoffUrl({
    slug: peptide.slug,
    section: 'Identity & citations',
  })

  // Authoritative external references, generated from identifiers/name — no
  // fabricated citations. Rendered as a "Further reading" block.
  const references: { label: string; href: string }[] = []

  if (peptide.pubchemCid)
    references.push({
      label: 'PubChem compound record',
      href: `https://pubchem.ncbi.nlm.nih.gov/compound/${peptide.pubchemCid}`,
    })
  if (peptide.uniprotId)
    references.push({
      label: 'UniProt entry',
      href: `https://www.uniprot.org/uniprotkb/${peptide.uniprotId}`,
    })
  if (peptide.slug === 'apelin-13') {
    references.push(
      { label: 'Exercise, apelin and aging muscle (Vinel et al.)', href: 'https://pubmed.ncbi.nlm.nih.gov/30061698/' },
      { label: 'Compare the receptor targets of retatrutide', href: '/catalog/retatrutide' },
      { label: 'Elabela, another endogenous APJ agonist', href: '/catalog/elabela' },
    )
  }
  const pubmedSearch = `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(peptide.name)}`
  const trialSearch = `https://clinicaltrials.gov/search?term=${encodeURIComponent(peptide.name)}`
  references.push(
    { label: 'PubMed literature search', href: pubmedSearch },
    { label: 'ClinicalTrials.gov search', href: trialSearch },
  )

  const intro = introductions.get(slug)
  const sections = incretin ? [
    { id: 'identity', label: 'Sequence, structure & mass' },
    { id: 'how-it-compares', label: 'How it compares' },
    { id: 'source-overview', label: 'Where to source · Research use only' },
    { id: 'overview', label: 'Overview' },
    { id: 'specification', label: 'Specification' },
    { id: 'mechanism', label: 'Mechanism' },
    { id: 'evidence', label: 'Key research findings' },
    { id: 'estimands', label: estimandHeading },
    { id: 'trial-comparison', label: 'Weight change across three trials' },
    { id: 'production', label: 'How ' + peptide.name + ' is made' },
    { id: 'areas', label: 'Research areas' },
    { id: 'latest-research', label: 'Latest research' },
    { id: 'reconstitution', label: peptide.name + ' reconstitution' },
    { id: 'questions', label: 'Frequently asked questions' },
    { id: 'related', label: 'Related peptides' },
    ...(!IS_APP_BUILD ? [{ id: 'sources', label: 'Where to source' }] : []),
    { id: 'references', label: 'Further reading' },
  ] : [
    { id: 'identity', label: 'Sequence & mass' },
    { id: 'overview', label: 'Overview' },
    { id: 'specification', label: 'Specification' },
    ...(peptide.mechanism ? [{ id: 'mechanism', label: 'Mechanism' }] : []),
    ...(peptide.keyResearch?.length ? [{ id: 'evidence', label: 'Evidence' }] : []),
    { id: 'production', label: 'Production' },
    ...(peptide.faqs?.length ? [{ id: 'questions', label: 'Questions' }] : []),
    { id: 'sources', label: peptide.researchReference ? 'Product records' : 'Sourcing' },
    { id: 'references', label: 'References' },
  ]

  const verifiedStamp = (
    <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
      <LastUpdated
        date={view.lastVerified}
        label="Last verified"
        className="text-small text-ink-muted"
      />
      <WatchButton slug={peptide.slug} />
    </div>
  )

  return (
    <div className="monograph min-h-screen bg-surface text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(entityLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageLd) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}

      {/* ── Return to the atlas view the reader came from (client, ?from=) ── */}
      <ReturnTrail name={peptide.name} />

      {/* ── Breadcrumb ── */}
      <header className={intro ? 'atlantic-actions' : 'flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6'}>
        <MonographCatalogActions slug={peptide.slug} />
        {intro && (
          <>
            <nav aria-label="Monograph shortcuts" className="ml-auto hidden gap-6 text-sm xl:flex">
              <a href="#identity">Structure</a>
              <a href="#mechanism">Mechanism</a>
              <a href="#evidence">Evidence</a>
              <a href="#references">References</a>
            </nav>
            <MonographJumpRail sections={sections} compact />
          </>
        )}
      </header>

      {/* ── Title block: summary left, key facts right ── */}
      <section className={intro ? 'hero-band atlantic-band atlantic-hero' : incretin ? 'hero-band bg-wash' : 'hero-band'}>
        <MonographTitle intro={intro} record={record} view={view} facts={keyFacts} verification={verifiedStamp}>
          {incretin && (
            <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-x-2 text-small text-ink-muted [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
              <Link href="/">Home</Link> / <Link href={parent.path}>{parent.name}</Link> /
              <span aria-current="page">{peptide.name}</span>
            </nav>
          )}
          <div className="grid items-center gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-12" data-compound-identity={incretin ? true : undefined}>
            <div className="min-w-0 wrap-anywhere">
              <p className="mb-2 flex flex-wrap gap-x-3 text-micro text-ink-muted">
                {peptide.categories.map((cat) => (
                  <Link key={cat} href={`/catalog/category/${cat}`} data-science-category={cat} className="relative after:absolute after:inset-x-0 after:-inset-y-3.5 after:content-[''] hover:text-accent hover:underline">
                    {CATEGORIES.find((c) => c.id === cat)?.label ?? cat}
                  </Link>
                ))}
              </p>
              {!intro && <h1 className="text-h1 lg:text-display">{peptide.name}</h1>}
              {incretin && (
                <p className="mt-2 text-small font-medium text-ink-muted">
                  {incretin.receptors} receptor agonist · {incretin.status}
                </p>
              )}
              <p className="mt-3 max-w-2xl text-body text-ink">
                <GlossaryText text={peptide.shortDescription} />
              </p>
              {peptide.aliases && peptide.aliases.length > 0 && (
                <p className="mt-3 text-small text-ink-muted">
                  Also known as {peptide.aliases.join(' · ')}
                </p>
              )}
              {/* Page-level evidence rollup (the Standard §3): the LOWEST tier among
                  the monograph's load-bearing figures, so a reader calibrates before
                  scrolling. Identity claims are excluded; a page with no empirical
                  figure shows no floor rather than borrowing one from its chemistry. */}
              <EvidenceFloor
                claims={catalogClaims(peptide)}
                loadBearing={isLoadBearing}
                className="mt-4"
              />
              {hasMap && !intro && <MapCollections slug={peptide.slug} />}
            </div>
            <div className={incretin ? 'min-w-0 self-center border-t-[3px] border-accent bg-surface p-3 shadow-sm sm:p-6' : 'min-w-0'}>
              {incretin && <p className="mb-3 text-micro text-accent">Compound identity</p>}
              {!intro && (hasMap ? <MonographMap slug={peptide.slug} />
                : art && <GlassArt sequence={art.seed} />)}
              <dl className={incretin ? 'grid grid-cols-[1.2fr_1fr] gap-x-3 border-b border-hairline' : 'grid grid-cols-2 border-b border-hairline sm:grid-cols-3'}>
                {keyFacts.slice(intro ? 3 : 0).map(([label, value]) => (
                  <div key={label} className="border-t border-hairline py-3">
                    <dt className="text-micro text-ink-muted">{label}</dt>
                    <dd className="mt-1 font-scientific text-body font-semibold text-ink tabular-nums wrap-anywhere">
                      {hasMap && label === 'Formula' ? formulaParts(value).map((part, i) =>
                        part.subscript ? <sub key={i}>{part.text}</sub> : part.text
                      ) : value}
                    </dd>
                  </div>
                ))}
              </dl>
              {incretin && art && (
                <details className="mt-3 text-small">
                  <summary className="cursor-pointer py-3 text-accent">Ideal helical projection</summary>
                  <HelixHero sequence={art.seed} name={peptide.name} mass={keyFacts[0][1]} length={keyFacts[1][1]} />
                </details>
              )}
            </div>
          </div>

          <nav aria-label="Explore" className="mt-6 flex flex-wrap gap-x-5 text-small">
            {/* The Agent prompt sits at the foot of a long page; this brings it
                into the first screen. */}
            <a href="#ask-agent" className={exploreLink}>Ask the Agent about {peptide.name}</a>
            {areas.map((area) => (
              <Link key={area.slug} href={`/research-areas/${area.slug}`} className={exploreLink}>
                {area.label} research
              </Link>
            ))}
            {(recentTrials.length > 0 || latest.articles.length > 0) && (
              <a href="#latest-research" className={exploreLink}>Latest studies on {peptide.name}</a>
            )}
            {headToHeads.map((item) => (
              <Link key={item.slug} href={`/compare/${item.slug}`} className={exploreLink}>
                {item.aName} vs {item.bName}
              </Link>
            ))}
          </nav>
        </MonographTitle>
      </section>

      {/* ── Tools strip: sequence, structure and mass, full width ── */}
      <section id="identity" aria-labelledby="monograph-identity" className="monograph-section bg-panel">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="monograph-identity" className="text-h2">Sequence, structure &amp; mass</h2>
            <nav aria-label={`${peptide.name} instruments`} className="flex flex-wrap gap-x-5 text-small">
              <Link href={calcHandoffHref} className={exploreLink}>Reconstitution calculator</Link>
              <Link href={toolHref('coa', analyticalState)} className={exploreLink}>COA decoder</Link>
              <Link href="/synthesis" className={exploreLink}>Synthesis guide</Link>
            </nav>
          </div>
          <ResidueInspectionProvider key={peptide.slug}>
            <SequencePropertyStrip
              grid={incretin ? sequenceGrid(incretin.slug) : undefined}
              cTerm={peptide.slug === 'retatrutide' ? view.spec.find(row => row.key === 'cTerm')?.display : undefined} showProjection sequence={peptide.sequence} features={peptide.syntheticFeatures} structureHref="#monograph-structure" />
            <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
              <CompoundStructureCard inlineOnly
                peptide={peptide}
                id="monograph-structure"
                cid={verification?.cid ?? peptide.pubchemCid}
                formula={peptide.molecularFormula}
                molecularWeight={peptide.molecularWeight}
                name={peptide.name}
                formulaEvidence={mfClaim && <TierBadge claim={mfClaim} showDate />}
                weightEvidence={mwClaim && <TierBadge claim={mwClaim} showDate />}
              />
              <AnalyticalMassLab mw={peptide.molecularWeight} raw={peptide.sequence} name={peptide.name} slug={peptide.slug} />
            </div>
          </ResidueInspectionProvider>
              {(peptide.cas || peptide.uniprotId) && (
                <dl className="mt-4 grid gap-x-6 gap-y-4 text-small sm:grid-cols-2">
                  {peptide.cas && <Row label="CAS" value={peptide.cas} mono />}
                  {peptide.uniprotId && (
                    <Row
                      label="UniProt"
                      value={
                        <a
                          href={`https://www.uniprot.org/uniprotkb/${peptide.uniprotId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="scientific-badge text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          {peptide.uniprotId}
                          <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                        </a>
                      }
                    />
                  )}
                </dl>
              )}
              {registry && (verification || differentForm) && (
                <div className="mt-5 border-t border-hairline pt-4">
                  <div className="mb-2 flex items-center gap-2">
                    {!differentForm && <ShieldCheck className="h-4 w-4 text-accent" strokeWidth={2} />}
                    <h3 className="text-small font-semibold text-accent">
                      {differentForm ? 'Different form in PubChem' : 'Chemistry verified'}
                    </h3>
                  </div>
                  {differentForm && (
                    <p className="mb-2 text-small text-ink">
                      The catalog formula and mass describe the neutral complex. The PubChem record describes a charged form.
                    </p>
                  )}
                  <p className="text-small text-ink-muted">
                    PubChem record checked on{' '}
                    <span className="text-ink-muted">{registry.checkedAt}</span>
                    {registry.molecularFormula ? (
                      <>
                        {' '}— formula{' '}
                        <span className="font-mono text-ink-muted">{registry.molecularFormula}</span>
                      </>
                    ) : null}
                    .
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <a
                      href={`https://pubchem.ncbi.nlm.nih.gov/compound/${registry.cid}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 text-small font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      Verify on PubChem · CID {registry.cid}
                      <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                    </a>
                    <Link
                      href="/methodology"
                      className="inline-flex min-h-11 items-center gap-1 text-small text-ink-faint transition-colors hover:text-accent"
                    >
                      How we verify
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              )}

              {/* Stateless tool handoffs & zero-PII correction link */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hairline pt-4">
                {!preset && (
                  <Link
                    href={calcHandoffHref}
                    className="group inline-flex min-h-11 items-center gap-1.5 text-small font-medium text-accent transition-colors hover:underline"
                  >
                    <Syringe className="h-3.5 w-3.5 shrink-0" />
                    Open in reconstitution calculator
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )}
                <AgentQuestion
                  {...agentHandoff}
                  className="group inline-flex min-h-11 items-center gap-1.5 text-small font-medium text-accent transition-colors hover:underline"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  Research {peptide.name} in Peptide Agent
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </AgentQuestion>
                <Link
                  href={`https://github.com/utilityincoming/american-peptide/issues/new?template=citation-correction.yml&slug=${encodeURIComponent(peptide.slug)}`}
                  className="group inline-flex min-h-11 items-center gap-1.5 text-small text-ink-faint transition-colors hover:text-accent"
                >
                  <Flag className="h-3.5 w-3.5 shrink-0 text-ink-faint group-hover:text-accent" />
                  Suggest correction on GitHub
                </Link>
                <Link href={correctionHref} className="inline-flex min-h-11 items-center text-small text-ink-muted underline">
                  Use the contact form
                </Link>
              </div>
        </div>
      </section>

      {incretin && <IncretinOverview current={incretin} />}

      {/* ── Body grid ── */}
      <section>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14">
          {/* Reading column */}
          <div className="reading min-w-0">
            {(peptide.slug === 'thymosin-beta-4' || peptide.slug === 'tb-500') && (
              <Block title="How the chain is used">
                <div className="rounded-md border border-hairline bg-fill p-4 text-ink">
                  <ThymosinBeta4Figure />
                </div>
              </Block>
            )}

            <Block id="overview" title="Overview">
              <p className="text-body text-ink wrap-anywhere">
                {peptide.description}
              </p>
            </Block>

            <div id="specification" className="monograph-section">
              <div className="reference-panel mb-4">
                <EvidenceLine record={evidenceSnapshot(record)} />
                {atlasSlug && <Link className="reference-link mt-3" href={'/research-atlas?compound=' + atlasSlug}>Explore {peptide.name} in the atlas</Link>}
                <p className="mt-2 text-sm text-ink-muted">Counts cover the saved records only. Registration and phase do not establish efficacy.</p>
                {peptide.slug === 'bpc-157' && (
                  <Link className="reference-link mt-3" href="/bpc-157">BPC-157 guide to mechanism and evidence</Link>
                )}
                {(peptide.slug === 'thymosin-beta-4' || peptide.slug === 'tb-500') && (
                  <Link className="reference-link mt-3" href="/thymosin-beta-4">How thymosin β4 differs from the TB-500 fragment</Link>
                )}
                {hasMap && <RelatedStructures slug={peptide.slug} />}
              </div>
              <CompoundDossier view={view} compare={compareRows} embedded />
            </div>

            {peptide.background && peptide.background.length > 0 && (
              <Block minor id="background" title="Background">
                <div className="space-y-4">
                  {peptide.background.map((para, i) => (
                    <p key={i} className="text-body text-ink">
                      {para}
                    </p>
                  ))}
                </div>
              </Block>
            )}

            {peptide.mechanism && (
              <Block id="mechanism" title="Mechanism">
                {atlasSlug ? <AtlasMechanism slug={atlasSlug} name={peptide.name} /> : <PathwayDiagram peptide={peptide} />}
                <p className="text-body text-ink-muted">
                  {peptide.mechanism}
                </p>
              </Block>
            )}

            {peptide.keyResearch && peptide.keyResearch.length > 0 && (
              <Block id="evidence" title="Key research findings">
                {atlasSlug && <AtlasEvidence record={record} />}
                {evidenceCompound ? (
                  <ResearchFindings
                    compound={evidenceCompound}
                    findings={peptide.keyResearch}
                    approval={approval?.source}
                    compounding={incretin ? undefined : view.spec.find(row => row.key === 'compoundingStatus')?.source}
                    overdue={incretin ? undefined : staleFields(record, new Date().toISOString().slice(0, 10))
                      .find(field => field.field === 'compoundingStatus')}
                  />
                ) : (
                  <ul className="border-t border-hairline">
                    {peptide.keyResearch.map((item, i) => (
                      <li key={i} className="relative py-3 pl-5 text-body before:absolute before:left-0 before:top-5 before:h-4 before:w-[3px] before:bg-accent">
                        {item.split(/(PMID \d+)/).map((part, index) => /^PMID \d+$/.test(part)
                          ? <a key={index} className="text-accent underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + part.slice(5) + '/'}>{part}</a>
                          : part)}
                      </li>
                    ))}
                  </ul>
                )}
                <StudyLinks slugs={[peptide.slug]} />
              </Block>
            )}

            {incretin && (
              <>
                <EstimandTable compound={incretin} />
                <section id="trial-comparison" className="monograph-section">
                  <h2 className="text-h2">Weight change across three trials</h2>
                  <TrialCharts />
                </section>
              </>
            )}

            {/* Per-peptide "born here" story — ties the synthesis pipeline to this molecule */}
            <PeptideStory peptide={peptide} />

            {/* Handling, storage & why purity is hard */}
            <Block minor title="Handling, storage &amp; why purity is hard">
              <p className="text-body text-ink">
                {peptide.synthesisNotes ??
                  `Producing ${peptide.name} to a genuine purity spec means solid-phase synthesis, preparative HPLC purification, and batch quality control — none of it cheap, and none of it something you can verify by eye.`}
              </p>
              {(peptide.synthesisDifficulty ||
                (peptide.syntheticFeatures && peptide.syntheticFeatures.length > 0)) && (
                <p className="mt-3 flex flex-wrap items-center gap-x-4 text-small text-ink-muted [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
                  {peptide.synthesisDifficulty && (
                    <span title="Relative difficulty of synthesizing and purifying to a genuine spec">
                      {SYNTHESIS_DIFFICULTY_LABEL[peptide.synthesisDifficulty]} synthesis
                    </span>
                  )}
                  {peptide.syntheticFeatures?.map((f) => (
                    <Link
                      key={f}
                      href={`/catalog?synthesis=${encodeURIComponent(f)}`}
                      title={`Browse peptides with: ${f}`}
                      className="text-accent underline-offset-4 hover:underline"
                    >
                      {f}
                    </Link>
                  ))}
                </p>
              )}
              {(peptide.storage || peptide.handling) && (
                <dl className="mt-4 border-b border-hairline">
                  {peptide.storage && (
                    <div className="grid gap-1 border-t border-hairline py-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                      <dt className="text-small font-medium text-ink-muted">Storage</dt>
                      <dd className="text-small text-ink">{peptide.storage}</dd>
                    </div>
                  )}
                  {peptide.handling && (
                    <div className="grid gap-1 border-t border-hairline py-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                      <dt className="text-small font-medium text-ink-muted">Handling</dt>
                      <dd className="text-small text-ink">{peptide.handling}</dd>
                    </div>
                  )}
                </dl>
              )}
              <p className="mt-4 text-small text-ink-muted">
                <span className="font-semibold text-ink">Don&apos;t judge a vial by its cake.</span>{' '}
                A fluffy, good-looking lyophilized powder reflects bulking agents and freeze-drying
                parameters — not purity. Insist on a batch-specific certificate of analysis.
              </p>
              {incretin && <div className="mt-3 max-w-52"><Figure name={peptide.name} subject="cake" /></div>}
              <Link href="/synthesis" className="group mt-3 inline-flex min-h-11 items-center gap-1.5 text-small font-semibold text-accent">
                How peptides are made — the full pipeline
                <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Block>

            {(peptide.researchAreas?.length || areas.length) ? (
              <Block id="areas" title="Research areas">
                <ul className="grid gap-x-8 border-b border-hairline sm:grid-cols-2">
                  {peptide.researchAreas?.map((area) => {
                    const specific = incretin && researchLinks[area]
                    const guide = RESEARCH_AREAS.find((item) =>
                      item.matchers.some((matcher) => area.toLowerCase().includes(matcher)),
                    )
                    return (
                      <li key={area} className="border-t border-hairline py-2.5 text-small text-ink">
                        {specific ? (
                          <Link href={specific[0]} className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">{specific[1]}</Link>
                        ) : guide ? (
                          <Link href={`/research-areas/${guide.slug}`} className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">
                            {area} research
                          </Link>
                        ) : (
                          area
                        )}
                      </li>
                    )
                  })}
                </ul>
                <div className="flex flex-wrap gap-x-5">
                  {areas.map((a) => (
                    <Link key={a.slug} href={`/research-areas/${a.slug}`} className={exploreLink}>
                      {a.label}
                    </Link>
                  ))}
                </div>
              </Block>
            ) : null}

            {(recentTrials.length > 0 || latest.articles.length > 0) && (
              <Block minor={!incretin} id="latest-research" title="Latest research">
                <p className="mb-4 text-small text-ink-muted">
                  {incretin && !latest.trials.length ? (
                    <>Trial records come from the ClinicalTrials.gov snapshot dated {view.trials.retrieved}. {latest.articles.length > 0 && 'Publications are unfiltered PubMed search results. '}</>
                  ) : (
                    <>Recent clinical trials and publications mentioning {latest.query}. The listings are refreshed daily and may include unrelated search results. </>
                  )}
                  AmericanPeptide does not endorse specific results. Search for {peptide.name} on{' '}
                  <a href={trialSearch} className="text-accent underline underline-offset-4">
                    ClinicalTrials.gov
                  </a>{' '}
                  or in{' '}
                  <a href={pubmedSearch} className="text-accent underline underline-offset-4">
                    PubMed
                  </a>.
                </p>
                <div className="grid gap-6 md:grid-cols-2">
                  {recentTrials.length > 0 && (
                    <div>
                      <h3 className="mb-2.5 flex items-center gap-2 text-micro font-semibold uppercase tracking-wider text-ink-faint">
                        <FlaskConical className="h-3.5 w-3.5 text-accent" />
                        Recent trials{incretin && ' · ClinicalTrials.gov'}
                      </h3>
                      <ul className="border-b border-hairline">
                        {recentTrials.map((t) => (
                          <li key={t.nctId} className="border-t border-hairline">
                            <a
                              href={t.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group block py-2.5"
                            >
                              <span className="block text-small text-ink group-hover:text-accent group-hover:underline">
                                {t.title}
                              </span>
                              <span className="mt-1 block text-small text-ink-muted">
                                {[t.status, t.phase].filter(Boolean).map((item) => `${item} · `)}
                                <span className="scientific-badge">{t.nctId}</span>
                              </span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {latest.articles.length > 0 && (
                    <div>
                      <h3 className="mb-2.5 flex items-center gap-2 text-micro font-semibold uppercase tracking-wider text-ink-faint">
                        <Newspaper className="h-3.5 w-3.5 text-accent" />
                        Recent publications{incretin && ' · PubMed'}
                      </h3>
                      <ul className="border-b border-hairline">
                        {latest.articles.map((a) => (
                          <li key={a.pmid} className="border-t border-hairline">
                            <a
                              href={a.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group block py-2.5"
                            >
                              <span className="block text-small text-ink group-hover:text-accent group-hover:underline">
                                {a.title}
                              </span>
                              <span className="mt-1 block text-small text-ink-muted">
                                {[publicationLabel(a), a.journal, a.date].filter(Boolean).map((item) => `${item} · `)}
                                <span className="font-scientific">PMID {a.pmid}</span>
                              </span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </Block>
            )}

            {incretin && (
              <Block id="reconstitution" title={`${peptide.name} reconstitution`}>
                <p className="text-small text-ink-faint">
                  For laboratory calculations, use the documented peptide mass in milligrams.
                  Record the diluent volume and confirm the final solution volume in milliliters.
                  Divide mass by final volume to obtain concentration in mg/mL.
                </p>
                <Link href={calcHandoffHref} className="inline-flex min-h-11 items-center text-small text-accent underline">
                  Open the {peptide.name.toLowerCase()} reconstitution calculator
                </Link>
              </Block>
            )}

            {questions.length > 0 && (
              <Block id="questions" title="Frequently asked questions">
                <div className="border-b border-hairline">
                  {questions.map((f) => (
                    <details
                      key={f.q}
                      className="group border-t border-hairline [&_summary::-webkit-details-marker]:hidden"
                    >
                      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-2 text-body font-semibold text-ink">
                        {f.q}
                        <span aria-hidden="true" className="text-accent transition-transform group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <p className="pb-4 text-body text-ink-muted">
                        {f.a}
                      </p>
                      {f.sources && (
                        <div className="flex flex-wrap gap-x-4 pb-4 text-small">
                          {f.sources.map(source => (
                            <a key={source.href} href={source.href} className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">
                              {source.label}
                            </a>
                          ))}
                        </div>
                      )}
                    </details>
                  ))}
                </div>
              </Block>
            )}

            {components.length > 0 && (
              <Block title="Components">
                <p className="mb-3 text-body text-ink-muted">
                  {peptide.name} is a blend. Each component is a single
                  compound with its own catalog monograph — purity, mechanism,
                  and research are documented per component below.
                </p>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {components.map((c) => (
                    <RelatedCard key={c.slug} peptide={c} />
                  ))}
                </ul>
              </Block>
            )}

            {partOfBlends.length > 0 && (
              <Block title="Found in these blends">
                <div className="flex flex-wrap gap-x-5">
                  {partOfBlends.map((b) => <Link key={b.slug + '-simulate'} className={exploreLink} href={componentBlendHref(b.components ?? [])}>Simulate {b.name}</Link>)}
                  {partOfBlends.map((b) => (
                    <Link key={b.slug} href={`/catalog/${b.slug}`} className={exploreLink}>
                      {b.name}
                    </Link>
                  ))}
                </div>
              </Block>
            )}

            {(incretin || related.length > 0) && (
              <Block id="related" title="Related peptides">
                {incretin && (
                  <div className="flex flex-wrap gap-x-3 text-small text-accent underline [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
                    <Link href="/glp-1">All GLP-1 compounds</Link>
                    {[...incretins.map(item => item.slug), ...relatedMetabolicSlugs]
                      .filter(slug => slug !== peptide.slug)
                      .map(slug => <Link key={slug} href={`/catalog/${slug}`}>{getPeptideBySlug(slug)?.name}</Link>)}
                  </div>
                )}
                {related.length > 0 && <>
                  <ul className="grid gap-x-8 sm:grid-cols-3">
                    {related.map((r) => (
                      <RelatedCard key={r.slug} peptide={r} />
                    ))}
                  </ul>
                  <Link href={`/catalog/compare?ids=${peptide.slug},${related[0].slug}`} className={exploreLink}>
                    Compare {peptide.name} and {related[0].name} side by side
                  </Link>
                </>}
              </Block>
            )}

            <AgentPrompt
              id="ask-agent"
              className="scroll-mt-24"
              context={{
                kind: 'compound',
                slug: peptide.slug,
                name: peptide.name,
                pubchemCid: peptide.pubchemCid,
                uniprotId: peptide.uniprotId,
                nctIds,
              }}
              heading={`Ask the Agent about ${peptide.name}`}
              subhead={`Dosing protocols, mechanism, comparisons, and the latest trials — citation-backed answers grounded in PubMed, PubChem, and ClinicalTrials.gov.`}
              examples={[
                `What does the research say about ${peptide.name} dosing protocols?`,
                `What is the mechanism of action of ${peptide.name}?`,
                `What side effects of ${peptide.name} are documented in the literature?`,
              ]}
            />
          </div>

          {/* Sidebar */}
          <aside className="min-w-0 space-y-8">
            {!intro && <MonographJumpRail sections={sections} />}
            {/* Only the community reference amount has a published claim (§9). */}
            {(() => {
              if (!preset) return null
              const [amount] = publishedPresetClaims(preset)
              const fmtAmount = (mcg: number) =>
                mcg >= 1000 ? `${(mcg / 1000).toLocaleString()} mg` : `${mcg.toLocaleString()} mcg`
              return (
                <div>
                  <h3 className="mb-2 text-small font-semibold uppercase tracking-widest text-ink">
                    Reference figures
                  </h3>
                  <p className="mb-4 text-small text-ink-muted">
                    Calculation reference points, not dosing recommendations. Tiered
                    by provenance under the Validation Tier Schema.
                  </p>
                  <dl className="space-y-3 text-small">
                    <Row
                      label="Reference amount"
                      value={
                        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                          {fmtAmount(amount.value)}
                          <TierBadge claim={amount} showDate />
                        </span>
                      }
                    />
                  </dl>
                  <p className="mt-3 text-small text-ink-muted">
                    Calculator vial strengths and volumes are editable examples. Verify both against your laboratory records.
                  </p>
                  {preset.note && (
                    <p className="mt-3 text-small text-ink-muted">{preset.note}</p>
                  )}
                  <Link
                    href={calcHandoffHref}
                    className="group mt-4 inline-flex min-h-11 items-center gap-1.5 text-small font-medium text-accent"
                  >
                    Open in the reconstitution calculator
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              )
            })()}

            {/* Sources panel — live trust-ranked vendors via generalized reconciliation helper, else status */}
            <div id="sources" className="monograph-section">
              {(() => {
                if (peptide.researchReference) {
                  const code = peptide.slug === 'carbetocin' ? '98638' : peptide.slug === 'buserelin' ? '43417' : null
                  return (
                    <div className="space-y-3 rounded-md border border-hairline bg-fill p-5 text-small">
                      <h3 className="font-semibold">Product records · Research reference only</h3>
                      <p>US approval remains unresolved. An exact ingredient or brand search cannot rule out other names or formulations.</p>
                      <a className="block text-accent underline" href="https://www.accessdata.fda.gov/scripts/cder/daf/">Search Drugs@FDA</a>
                      {code && (
                        <a className="block text-accent underline" href={'https://health-products.canada.ca/dpd-bdpp/info?lang=eng&code=' + code}>
                          Health Canada · {peptide.slug === 'carbetocin' ? 'Duratocin (DIN 02496526)' : 'Suprefact (DIN 02225166)'}
                        </a>
                      )}
                    </div>
                  )
                }
                const reconciliation = reconcileCompoundSources(peptide.slug)
                // No vendors means two different things. On the Play build it's
                // the whole directory being hidden; on the web it's a compound the
                // peptide market doesn't supply. Same emptiness, opposite reasons.
                if (!reconciliation.isReconciled)
                  return IS_APP_BUILD ? (
                    <ReferenceEdition />
                  ) : (
                    <ReferenceCompoundPanel peptide={peptide} />
                  )
                return (
                  <div className="space-y-4">
                    <SourcesPanel slug={peptide.slug} />
                    <MindfulPartnerBridge ruled variant="monograph" slug={peptide.slug} compoundName={peptide.name} />
                    {incretin && <div className="grid grid-cols-2 gap-2">
                      <Figure name={peptide.name} subject="vial" />
                      <Figure name={peptide.name} subject="coa" />
                    </div>}
                    {/* Deep link to the tiered sourcing aggregator — only where it
                        exists, gated by the same rule /sources generates from. */}
                    {reconciliation.hasSourcingPage && (
                      <Link
                        href={`/sources/${peptide.slug}`}
                        className="group inline-flex min-h-11 items-center gap-1.5 text-small font-semibold text-accent"
                      >
                        All sources by evidence tier
                        <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    )}
                  </div>
                )
              })()}
            </div>

            {/* Further reading — generated authoritative sources */}
            <div id="references" className="monograph-section">
              <h2 className="text-h2">
                Further reading
              </h2>
              <ul className="space-y-1">
                {Object.hasOwn(citationPapers, peptide.slug) && (
                  <li>
                    <Link className="inline-flex min-h-11 items-center text-accent hover:underline" href={'/research/citations?compound=' + peptide.slug}>
                      Explore {peptide.name} citations →
                    </Link>
                  </li>
                )}
                {references.map((r) => (
                  <li key={r.href}>
                    <a
                      href={r.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 text-small text-ink transition-colors hover:text-accent"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-accent" />
                      {r.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-small text-ink-muted">
                Links open external databases. AmericanPeptide does not endorse
                specific results.
              </p>
            </div>

            {!incretin && (
              <div className="border border-research-notice-border bg-research-notice px-4 py-3">
                <p className="text-small text-research-notice-ink">
                  <span className="font-semibold">
                    Research use only.
                  </span>{' '}
                  Catalog entries are educational references — not offers for sale or
                  medical guidance. Independent validation required for any
                  experimental use.
                </p>
              </div>
            )}
          </aside>
        </div>
        <CitationExportBar snapshot={{ title: peptide.name, path: `/catalog/${peptide.slug}`, references: [...references, ...latest.trials.map(t => ({ label: t.title, href: t.url })), ...latest.articles.map(a => ({ label: a.title, href: a.url }))], summary: { sequence: peptide.sequence, molecularWeightDa: peptide.molecularWeight, verification } }} />
        {incretin && (
          <nav aria-label="Programmatic access" className="my-5 flex flex-wrap gap-x-4 text-small [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
            {referenceEndpoints.map(({ href, label }) => (
              <a key={href} className="text-accent underline" href={href}>{label}</a>
            ))}
          </nav>
        )}
        {!peptide.researchReference && (
          <>
            <RecordCompound slug={peptide.slug} />
            <PartnerExit slug={peptide.slug} compoundName={peptide.name} />
          </>
        )}
      </section>
    </div>
  )
}

function Block({
  id,
  title,
  children,
  minor = false,
}: {
  id?: string
  title: string
  minor?: boolean
  children: React.ReactNode
}) {
  return (
    <div id={id} className="monograph-section">
      {minor ? <h3 className="mb-3">{title}</h3> : <h2 className="text-h2">{title}</h2>}
      {children}
    </div>
  )
}

function Row({
  label,
  value,
  mono,
}: {
  label: string
  value: React.ReactNode
  mono?: boolean
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-small font-medium text-ink-muted">
        {label}
      </dt>
      <dd
        className={
          mono
            ? 'scientific-badge break-all text-ink'
            : 'text-small text-ink'
        }
      >
        {value}
      </dd>
    </div>
  )
}

// Reference-only fallback for the Play (TWA) build, where IS_APP_BUILD hides
// every outbound vendor link. Its copy points the reader to the web, so it must
// never render ON the web — a compound with no vendors there is a different
// situation entirely, handled by ReferenceCompoundPanel below. The trust-ranked
// affiliate directory is the sourcing layer; this platform never sells peptides.
function ReferenceEdition() {
  return (
    <div className="overflow-hidden rounded-md border border-hairline bg-fill p-5">
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md border border-hairline-strong bg-fill-strong text-ink-faint">
          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
        </div>
        <h3 className="text-small font-semibold">Reference edition</h3>
      </div>
      <p className="text-small text-ink-faint">
        This edition is a research reference only — no supplier listings or
        pricing. AmericanPeptide never sells peptides; sourcing is handled on the
        web through an independently trust-ranked vendor directory.
      </p>
    </div>
  )
}

// Shown on the web for a compound the research-peptide market doesn't supply:
// a recombinant biologic, a monoclonal antibody, or an endogenous hormone the
// catalog documents for reference. Saying so plainly is the point — the failure
// mode this replaces was a broad-catalog vendor being credited with stocking
// secretin. An empty sourcing panel would read as "we haven't found sources
// yet"; this says there are none to find, and why.
function ReferenceCompoundPanel({ peptide }: { peptide: Peptide }) {
  const isHormone = peptide.categories.includes('peptide-hormone')
  const features = peptide.syntheticFeatures ?? []
  const route = features.includes('Monoclonal antibody')
    ? 'a monoclonal antibody grown in mammalian cell culture'
    : features.includes('Recombinant protein')
      ? 'a recombinant protein expressed in living cells, not assembled by peptide synthesis'
      : null

  return (
    <div className="overflow-hidden rounded-md border border-hairline bg-fill p-5">
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md border border-hairline-strong bg-fill-strong text-ink-faint">
          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
        </div>
        <h3 className="text-small font-semibold">Reference entry — no sources listed</h3>
      </div>
      <p className="text-small text-ink-faint">
        {peptide.name} is documented here for its chemistry and history, not as
        something to source.{' '}
        {route
          ? `It is ${route}, so it does not come from the research-peptide market at all.`
          : isHormone
            ? 'It is a native hormone the catalog carries as a reference point for the analogs engineered from it.'
            : ''}{' '}
        None of the vendors we track has published a claim to carry it, and we
        will not infer one from a broad &ldquo;full catalog&rdquo; statement —{' '}
        <Link href="/methodology" className="text-accent underline underline-offset-2">
          the Standard
        </Link>{' '}
        applies to availability the same way it applies to purity.
      </p>
    </div>
  )
}

function SourcesPanel({ slug }: { slug: string }) {
  // Reconciles vendor transparency bands onto the evidence-tier scale (3P / VEN / COMM)
  // via the generalized GHK-Cu reconciliation helper. A paid featured partner is
  // NOT pulled out or pinned above the tiers — it ranks in its honest tier like
  // any other vendor, carrying only a quiet inline "Featured partner · paid" badge.
  const reconciliation = reconcileCompoundSources(slug)

  const CAP = 8
  const shown = reconciliation.sources.slice(0, CAP)
  const hidden = reconciliation.sources.length - shown.length
  const shownIds = new Set(shown.map((s) => s.vendor.id))
  const groups = reconciliation.groups
    .map((g) => ({
      ...g,
      sources: g.sources.filter((s) => shownIds.has(s.vendor.id)),
    }))
    .filter((g) => g.sources.length > 0)

  return (
    <div>
      <div className="mb-3 flex items-baseline gap-2 pb-2">
        <h2 className="text-h2">Where to source</h2>
        <span className="ml-auto text-small text-ink-muted">Ranked by trust</span>
      </div>

      {groups.length > 0 && <p className="mb-3 border-b border-hairline pb-3 text-small text-ink-muted">Solid segments are verified 3P signals. Hatched segments are unverified VEN claims. Outlines indicate undocumented checks.</p>}
      <div className="space-y-5">
        {groups.map((group, gi) => (
          <div key={group.band.id}>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h3 className="font-sans text-small font-semibold uppercase tracking-widest text-ink">
                {group.band.label}
              </h3>
              <span className="text-small text-ink-muted">{group.sources.length}</span>
            </div>
            <p className="mb-2 text-small text-ink-muted">
              {group.band.blurb}
            </p>
            <div>
              {group.sources.map((src, j) => (
                <VendorCard
                  key={src.vendor.id}
                  vendor={src.vendor}
                  claim={src.claim}
                  score={src.trustScore}
                  slug={slug}
                  badge={
                    src.featured
                      ? 'featured'
                      : gi === 0 && j === 0
                        ? 'best'
                        : undefined
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {hidden > 0 && (
        <p className="mt-3 text-small text-ink-muted">
          +{hidden} more vendor{hidden > 1 ? 's' : ''} not shown.
        </p>
      )}

      <AffiliateDisclosure className="mt-4" />
    </div>
  )
}

function VendorCard({
  vendor,
  claim,
  score,
  slug,
  badge,
}: {
  vendor: Vendor
  claim: ReturnType<typeof reconcileCompoundSources>['sources'][number]['claim']
  score: number
  /** The compound being viewed — routes the outbound to its product deep link. */
  slug: string
  /** 'best' = top of the trust ranking. 'featured' = paid placement, disclosed as such. */
  badge?: 'best' | 'featured'
}) {
  const t = vendor.trust
  const purity = currentPurity(vendor)
  const hasAbsimListing =
    vendor.id === 'absim-peptides' &&
    Boolean(vendor.affiliate?.active && vendor.affiliate.productUrls?.[slug])
  const signals: { label: string; ok: boolean }[] = [
    { label: 'Independent third-party testing (HPLC/MS)', ok: t.thirdPartyTested },
    { label: 'Per-batch / lot-level testing', ok: t.perBatchTesting },
    {
      label: purity != null ? `Stated purity ${purity}%` : 'No current vendor-wide purity evidence',
      ok: purity != null,
    },
    { label: 'COA available to customers', ok: t.coaOnFile },
    { label: 'Reship on carrier loss', ok: t.reshipPolicy },
    { label: 'Published refund policy', ok: t.refundPolicy },
  ]

  return (
    <div className="mb-4 rounded-md border border-hairline bg-panel p-4">
      <div className="mb-3 flex items-start gap-2">
        <span className="font-scientific text-small font-semibold">{score}/100</span>
        <VendorSignalBar vendor={vendor} />
      </div>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-body font-semibold">{vendor.name}</span>
          {purity != null ? <TierBadge claim={claim} showDate /> : (
            <span className="text-small text-ink-muted">{claim.provenance.retrieved_at ? 'Certificate needs review' : certificateStatus(vendor)}</span>
          )}
          {badge === 'best' && (
            <span className="rounded-sm border border-accent/25 bg-accent/[0.08] px-1.5 py-0.5 text-micro font-semibold uppercase tracking-wide text-accent">
              Best trust
            </span>
          )}
          {badge === 'featured' && (
            <span className="rounded-sm bg-fill text-ink-muted px-1.5 py-0.5 text-micro font-semibold uppercase tracking-wide">
              Featured partner · paid
            </span>
          )}
        </div>
      </div>
      {vendor.sourceReview ? (
        <p className="mb-2 text-small text-ink-muted">
          Website check · <time dateTime={vendor.sourceReview.checkedAt}>{vendor.sourceReview.checkedAt}</time>.{' '}
          {vendor.sourceReview.finding}
        </p>
      ) : (
        <p className="mb-2 line-clamp-1 text-small text-ink-muted">{vendor.blurb}</p>
      )}

      {badge === 'featured' && vendor.affiliate?.offer && (
        <p className="text-ink mb-2 text-small font-semibold">
          {vendor.affiliate.offer}
        </p>
      )}

      {badge === 'featured' && vendor.spotlightNote && (
        <p className="mb-2 text-small text-ink-muted">
          {vendor.spotlightNote}
        </p>
      )}

      <TrustSignalMatrix vendor={vendor}>
        <ul className="mb-3 space-y-1.5 text-small">
          {signals.map((s) => (
            <li key={s.label} className="flex items-start gap-2">
              {s.ok ? (
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-accent" strokeWidth={2.5} />
              ) : (
                <HelpCircle className="mt-0.5 h-3 w-3 shrink-0 text-ink-faint" />
              )}
              <span className={s.ok ? 'text-ink' : 'text-ink-muted'}>{s.label}</span>
            </li>
          ))}
        </ul>
      </TrustSignalMatrix>

      <a
        href={vendorHref(vendor, slug)}
        aria-describedby={hasAbsimListing ? 'absim-listing-details' : undefined}
        target="_blank"
        rel="sponsored nofollow noopener"
        className="inline-flex min-h-11 items-center gap-1.5 text-small font-semibold text-accent underline-offset-4 hover:underline"
      >
        {hasAbsimListing ? 'View listing at ABSIM' : `Shop ${vendor.name}`}
        <ArrowUpRight className="h-3.5 w-3.5" />
      </a>

      {hasAbsimListing && (
        <p id="absim-listing-details" className="text-small text-ink-muted">
          See the Certificate of Analysis tab on the ABSIM listing. We may earn a
          commission if you purchase through this link.
        </p>
      )}

      {vendor.affiliate?.code &&
        (badge === 'featured' && vendor.affiliate?.offer ? (
          // Discount case: the offer above is pure benefit; this line carries the
          // redemption mechanics so a reader knows it will actually land — the
          // referral param applies it automatically, the code is the fallback.
          <p className="mt-1 text-small text-ink-muted">
            Discount applies automatically — or enter{' '}
            <span className="font-mono font-semibold text-ink">
              {vendor.affiliate.code}
            </span>{' '}
            at checkout.
          </p>
        ) : (
          <p className="mt-1 text-small text-ink-muted">
            Referral code{' '}
            <span className="font-mono font-semibold text-ink">
              {vendor.affiliate.code}
            </span>
          </p>
        ))}

      {vendor.notes && (
        <p className="caution-ink mt-2 flex items-start gap-1.5 text-small">
          <Info className="mt-0.5 h-3 w-3 shrink-0" strokeWidth={2} />
          <span>{vendor.notes}</span>
        </p>
      )}
    </div>
  )
}

function RelatedCard({ peptide }: { peptide: Peptide }) {
  return (
    <li className="border-t border-hairline py-4">
      <Link href={`/catalog/${peptide.slug}`} className="group inline-flex min-h-11 items-center gap-2 text-h3 font-semibold text-ink hover:text-accent">
        {peptide.name}
        <ArrowRight aria-hidden="true" className="h-4 w-4 text-accent transition-transform group-hover:translate-x-0.5" />
      </Link>
      <p className="line-clamp-2 text-small text-ink-muted">{peptide.shortDescription}</p>
    </li>
  )
}
