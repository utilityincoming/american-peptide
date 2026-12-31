import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import SourceComparison from '@/components/SourceComparison'
import SourcingCard from '@/components/SourcingCard'
import { describe, it, expect } from 'vitest'
import {
  SCHEMA_VERSION,
  SCOPE_NOTES,
  TIER_ORDER,
  canSupersede,
  computeEvidenceFloor,
  freshnessFor,
  revalidationWindowMs,
  validateClaim,
  type Claim,
} from '@/lib/evidence/types'
import {
  catalogClaims,
  isCommunityContextClaim,
  isLoadBearing,
  monographEvidenceSummary,
  reconPresetClaims,
  reconPresetFor,
} from '@/lib/evidence/from-catalog'
import { currentPurity, reconcileCompoundSources, vendorPurityClaim } from '@/lib/evidence/from-vendors'
import {
  RESEARCH_AREAS,
  computeAreaRelevanceScore,
  getPeptidesForArea,
  getResearchAreaBySlug,
} from '@/lib/research-areas'
import { VENDORS, type Vendor } from '@/lib/vendors'
import { FIXTURE_VENDOR } from '@/lib/fixtures/vendor'
import { RECON_PRESETS, RECON_PRESETS_CURATED_AT } from '@/lib/reconstitution-presets'
import {
  checkNormativeClaimRules,
  formatTerminalReport,
  runEvidenceAudit,
  validateAgainstJsonSchema,
  verifyFloorNeverExceedsWeakest,
} from '../../../scripts/audit-evidence'

// The Standard is the trust layer under every number on the site. These tests
// pin the schema rules (§3–§9) and the catalog bridge so a data or logic edit
// can't silently promote a claim or hide a floor.

const DAY = 86_400_000

function mkClaim(overrides: Partial<Claim> = {}): Claim {
  return {
    field: 'half_life',
    value: 4,
    unit: 'h',
    tier: 'preclinical',
    freshness: 'current',
    estimate_kind: 'pharmacokinetic',
    scope_note: SCOPE_NOTES.preclinical,
    provenance: {
      source_type: 'publication',
      source_name: 'PubMed',
      retrieved_at: '2026-01-01',
      schema_version: SCHEMA_VERSION,
    },
    ...overrides,
  }
}

describe('TIER_ORDER', () => {
  it('runs strongest → weakest', () => {
    expect(TIER_ORDER).toEqual([
      'reference',
      'clinical',
      'preclinical',
      'third_party',
      'vendor_reported',
      'community',
    ])
  })
})

describe('freshness (§4)', () => {
  it('lets the commercial kind override the tier window', () => {
    expect(revalidationWindowMs({ tier: 'vendor_reported', estimate_kind: 'commercial' })).toBe(
      30 * DAY,
    )
    expect(revalidationWindowMs({ tier: 'vendor_reported', estimate_kind: 'purity' })).toBe(
      180 * DAY,
    )
    expect(revalidationWindowMs({ tier: 'reference', estimate_kind: 'identity' })).toBeNull()
  })

  it('stales a claim past its window and never stales reference', () => {
    const retrieved = Date.parse('2026-01-01')
    const c = mkClaim({ tier: 'third_party', estimate_kind: 'purity' })
    expect(freshnessFor(c, retrieved + 100 * DAY)).toBe('current')
    expect(freshnessFor(c, retrieved + 400 * DAY)).toBe('stale')
    expect(freshnessFor(mkClaim({ tier: 'reference' }), retrieved + 10_000 * DAY)).toBe('current')
  })

  it('keeps superseded / retracted over recomputed staleness', () => {
    expect(freshnessFor(mkClaim({ freshness: 'superseded' }))).toBe('superseded')
    expect(freshnessFor(mkClaim({ freshness: 'retracted' }))).toBe('retracted')
  })
})

describe('canSupersede (§8)', () => {
  const rat = mkClaim({ tier: 'preclinical', scope: 'rat.im' })
  it('requires same field and a strictly higher tier', () => {
    expect(canSupersede(rat, mkClaim({ tier: 'clinical', field: 'tmax' }))).toBe(false)
    expect(canSupersede(rat, mkClaim({ tier: 'preclinical' }))).toBe(false)
    expect(canSupersede(rat, mkClaim({ tier: 'community' }))).toBe(false)
    expect(canSupersede(rat, mkClaim({ tier: 'clinical' }))).toBe(true)
  })
  it('refuses a human value over a rodent one when both carry a scope', () => {
    expect(canSupersede(rat, mkClaim({ tier: 'clinical', scope: 'human.sc' }))).toBe(false)
    expect(canSupersede(rat, mkClaim({ tier: 'clinical', scope: 'rat.im' }))).toBe(true)
  })
})

describe('validateClaim (§5, §9)', () => {
  it('demands a scope note below clinical and a retrieval date everywhere', () => {
    expect(validateClaim(mkClaim())).toEqual([])
    expect(validateClaim(mkClaim({ scope_note: '  ' }))).toHaveLength(1)
    expect(validateClaim(mkClaim({ tier: 'clinical', scope_note: '' }))).toEqual([])
    const undated = mkClaim()
    undated.provenance = { ...undated.provenance, retrieved_at: '' }
    expect(validateClaim(undated)).toHaveLength(1)
  })
})

describe('computeEvidenceFloor (§3)', () => {
  it('takes the lowest load-bearing tier and counts the distribution', () => {
    const floor = computeEvidenceFloor([
      mkClaim({ tier: 'reference', estimate_kind: 'identity' }),
      mkClaim({ tier: 'clinical' }),
      mkClaim({ tier: 'community' }),
    ])
    expect(floor?.floor).toBe('community')
    expect(floor?.distribution).toEqual({ reference: 1, clinical: 1, community: 1 })
  })
  it('returns null when nothing qualifies', () => {
    expect(computeEvidenceFloor([mkClaim({ estimate_kind: 'identity' })], isLoadBearing)).toBeNull()
  })
})

describe('catalog bridge', () => {
  it('derives three community-tier figures from a preset, all valid', () => {
    const preset = reconPresetFor('bpc-157')!
    const claims = reconPresetClaims(preset)
    expect(claims.map((c) => c.field)).toEqual([
      'reference_amount',
      'common_vial_strength',
      'typical_reconstitution_volume',
    ])
    expect(claims.every((c) => c.tier === 'community')).toBe(true)
    expect(claims[0].estimate_kind).toBe('dose_convention')
    expect(claims[0].value).toBe(preset.doseMcg)
    for (const c of claims) {
      expect(validateClaim(c)).toEqual([])
      expect(c.provenance.retrieved_at).toBe(RECON_PRESETS_CURATED_AT)
    }
  })

  it('every preset yields valid claims', () => {
    for (const p of RECON_PRESETS) {
      for (const c of reconPresetClaims(p)) expect(validateClaim(c)).toEqual([])
    }
  })

  it('floors a monograph on its load-bearing primary research evidence (CLIN/PRE), separating optional community preset conventions (COMM)', () => {
    // Cagrilintide: REF chemistry (2) + CLIN research/PK (2) + optional COMM reference amount (1)
    const cagriClaims = catalogClaims({ slug: 'cagrilintide' })
    const cagriFloor = computeEvidenceFloor(cagriClaims, isLoadBearing)
    expect(cagriFloor?.floor).toBe('clinical')
    expect(cagriFloor?.distribution).toEqual({
      clinical: 2,
    })
    const cagriSummary = monographEvidenceSummary({ slug: 'cagrilintide' })
    expect(cagriSummary.primaryFloor?.floor).toBe('clinical')
    expect(cagriSummary.primaryFloor?.distribution).toEqual({
      clinical: 2,
    })
    expect(cagriSummary.referenceCount).toBe(2)
    expect(cagriSummary.communityCount).toBe(1)
    expect(cagriClaims.filter(isCommunityContextClaim)).toHaveLength(1)

    // BPC-157: REF chemistry (2) + PRE research (1) + optional COMM reference amount (1)
    const bpcClaims = catalogClaims({ slug: 'bpc-157' })
    expect(bpcClaims.some((c) => c.estimate_kind === 'identity')).toBe(true)
    const bpcFloor = computeEvidenceFloor(bpcClaims, isLoadBearing)
    expect(bpcFloor?.floor).toBe('preclinical')
    expect(bpcFloor?.distribution).toEqual({
      preclinical: 1,
    })
    const bpcSummary = monographEvidenceSummary({ slug: 'bpc-157' })
    expect(bpcSummary.referenceCount).toBe(2)
    expect(bpcSummary.communityCount).toBe(1)

    // The charged PubChem deposits do not verify the neutral copper complexes.
    const ghkFloor = computeEvidenceFloor(catalogClaims({ slug: 'ghk-cu' }), isLoadBearing)
    expect(ghkFloor?.floor).toBe('preclinical')
    const ahkFloor = computeEvidenceFloor(catalogClaims({ slug: 'ahk-cu' }), isLoadBearing)
    expect(ahkFloor?.floor).toBe('preclinical')

    // Glutathione: no preset (0 COMM), verified REF chemistry (2) + PRE research (1)
    expect(reconPresetFor('glutathione')).toBeUndefined()
    const glutFloor = computeEvidenceFloor(catalogClaims({ slug: 'glutathione' }), isLoadBearing)
    expect(glutFloor?.floor).toBe('preclinical')
    expect(glutFloor?.distribution).toEqual({
      preclinical: 1,
    })
  })

  it('compares mixed-tier evidence floors: monograph (REF + CLIN + COMM) vs sourcing (REF + 3P + VEN + COMM)', () => {
    // Monograph mixed tiers (REF + CLIN + optional COMM): floor is CLIN when using monograph isLoadBearing
    const mixedMonograph: Claim[] = [
      mkClaim({ field: 'molecular_weight', tier: 'reference', estimate_kind: 'identity' }),
      mkClaim({ field: 'primary_research_evidence', tier: 'clinical', estimate_kind: 'pharmacodynamic', scope_note: '' }),
      mkClaim({ field: 'reference_amount', tier: 'community', estimate_kind: 'dose_convention', scope_note: SCOPE_NOTES.dose_convention }),
    ]
    expect(computeEvidenceFloor(mixedMonograph, isLoadBearing)?.floor).toBe('clinical')

    // Sourcing mixed tiers (REF + 3P + VEN): identity is excluded from sourcing floor, so VEN is the floor
    const mixedSourcing: Claim[] = [
      mkClaim({ field: 'molecular_weight', tier: 'reference', estimate_kind: 'identity' }),
      mkClaim({ field: 'listed_purity', tier: 'third_party', estimate_kind: 'purity', scope_note: SCOPE_NOTES.third_party }),
      mkClaim({ field: 'listed_purity', tier: 'vendor_reported', estimate_kind: 'purity', scope_note: SCOPE_NOTES.vendor_reported }),
    ]
    expect(
      computeEvidenceFloor(mixedSourcing, (c) => c.estimate_kind !== 'identity')?.floor,
    ).toBe('vendor_reported')

    // Sourcing mixed tiers with an unvetted community source (REF + VEN + COMM purity): floor drops to COMM
    const mixedSourcingWithComm: Claim[] = [
      ...mixedSourcing,
      mkClaim({ field: 'listed_purity', tier: 'community', estimate_kind: 'purity', scope_note: SCOPE_NOTES.community }),
    ]
    expect(
      computeEvidenceFloor(mixedSourcingWithComm, (c) => c.estimate_kind !== 'identity')?.floor,
    ).toBe('community')
  })
})

describe('generalized GHK-Cu compound source reconciliation', () => {
  it.each(['insulin', 'matrixyl', 'calcitonin', 'thymulin', 'thymosin-beta-4', 'foxo4-dri'])('uses the matched catalog form for %s identity claims', (slug) => {
    expect(monographEvidenceSummary({ slug }).referenceCount).toBe(2)
    expect(reconcileCompoundSources(slug).identityClaims).toHaveLength(2)
  })

  it.each(['ghk-cu', 'ahk-cu'])('withholds identity claims for unmatched PubChem records (%s)', (slug) => {
    expect(monographEvidenceSummary({ slug }).referenceCount).toBe(0)
    expect(reconcileCompoundSources(slug).identityClaims).toEqual([])
  })

  it('reconciles GHK-Cu vendors as vendor-reported, since none names its lab, without treating vendor statements as dated evidence', () => {
    const ghk = reconcileCompoundSources('ghk-cu')
    expect(ghk.isReconciled).toBe(true)
    expect(ghk.hasSourcingPage).toBe(true)
    expect(ghk.identityTier).toBeNull()
    expect(ghk.identityClaims).toEqual([])
    expect(ghk.topSourceTier).toBe('third_party')
    expect(ghk.sourcingFloor).toBeNull()
    expect(ghk.tierCounts).toEqual({ third_party: 1, vendor_reported: 2 })
    expect(ghk.sources.map((s) => s.vendor.id)).toEqual(['biolongevity-labs', 'paramount-peptides', 'absim-peptides'])
  })

  it('lets any compound opt into 3P / VEN / COMM badges via verified vendor records while keeping unreconciled compounds cleanly unpopulated', () => {
    // Per-lot certificates cannot certify a whole vendor.
    const igf = reconcileCompoundSources('igf-1-lr3')
    expect(igf.isReconciled).toBe(true)
    expect(igf.sourcingFloor).toBeNull()
    expect(igf.tierCounts).toEqual({ third_party: 1, vendor_reported: 1 })

    // A compound we name no supplier for reconciles to nothing.
    const cagri = reconcileCompoundSources('cagrilintide')
    expect(cagri.isReconciled).toBe(false)
    expect(cagri.sources).toEqual([])

    // Unreconciled reference-only compound (e.g. insulin / secretin) stays cleanly unpopulated
    const secretin = reconcileCompoundSources('secretin')
    expect(secretin.isReconciled).toBe(false)
    expect(secretin.hasSourcingPage).toBe(false)
    expect(secretin.sources).toEqual([])
    expect(secretin.groups).toEqual([])
    expect(secretin.sourcingFloor).toBeNull()
    expect(secretin.topSourceTier).toBeNull()

    // Custom vendor injection with 3P + VEN + COMM tiers reconciles and orders strictly by tier weight then trustScore
    const mockVendors: Vendor[] = [
      {
        id: 'unvetted-source',
        name: 'Unvetted Source',
        url: 'https://unvetted.example',
        blurb: 'No COA on file',
        peptides: ['ghk-cu'],
        shipsTo: ['us'],
        trust: {
          coaOnFile: false,
          thirdPartyTested: false,
          perBatchTesting: false,
          reshipPolicy: false,
          refundPolicy: false,
        },
      },
      {
        id: 'claimed-source',
        name: 'Claimed Source',
        url: 'https://claimed.example',
        blurb: 'Static COA on file',
        peptides: ['ghk-cu'],
        shipsTo: ['us'],
        trust: {
          coaOnFile: true,
          thirdPartyTested: false,
          perBatchTesting: false,
          purityPct: 98,
          reshipPolicy: false,
          refundPolicy: true,
        },
      },
      {
        id: 'documented-source',
        name: 'Documented Source',
        url: 'https://documented.example',
        blurb: 'Per-batch 3P COA',
        peptides: ['ghk-cu'],
        shipsTo: ['us'],
        trust: {
          namedLab: 'Fixture Analytical',
          coaOnFile: true,
          thirdPartyTested: true,
          perBatchTesting: true,
          purityPct: 99,
          coaDate: '2026-11-01',
          reshipPolicy: true,
          refundPolicy: true,
        },
      },
    ]
    const custom = reconcileCompoundSources('ghk-cu', { vendors: mockVendors })
    expect(custom.sources.map((s) => s.tier)).toEqual([
      'third_party',
      'vendor_reported',
      'community',
    ])
    expect(custom.sourcingFloor).toBeNull()
    expect(custom.tierCounts).toEqual({
      third_party: 1,
      vendor_reported: 1,
      community: 1,
    })
    expect(custom.purityClaims).toEqual([])
    mockVendors[1].trust.coaDate = '2026-11-01'
    const now = Date.parse('2026-11-02')
    const dated = reconcileCompoundSources('ghk-cu', { vendors: mockVendors, now })
    expect(currentPurity(mockVendors[1], now)).toBe(mockVendors[1].trust.purityPct)
    const later = Date.parse('2027-05-05')
    expect(currentPurity(mockVendors[1], later)).toBeUndefined()
    expect(reconcileCompoundSources('ghk-cu', { vendors: mockVendors, now: later }).purityClaims).toEqual([])
    expect(dated.sourcingFloor?.floor).toBe('vendor_reported')
    expect(dated.purityClaims).toHaveLength(1)
    expect(validateClaim(dated.purityClaims[0])).toEqual([])
  })
})

describe('third_party provenance', () => {
  it('requires a named lab as well as per-batch third-party COAs', () => {
    const named = vendorPurityClaim(FIXTURE_VENDOR)
    expect(named.tier).toBe('third_party')
    expect(named.provenance.source_type).toBe('assay')

    for (const namedLab of [undefined, '']) {
      const unnamed = vendorPurityClaim({ ...FIXTURE_VENDOR, trust: { ...FIXTURE_VENDOR.trust, namedLab } })
      expect(unnamed.tier).toBe('vendor_reported')
      expect(unnamed.provenance.source_type).toBe('vendor')
      expect(unnamed.provenance.method).toBe('vendor-stated purity')
      expect(unnamed.scope_note).toBe(SCOPE_NOTES.vendor_reported)
    }
  })

  it('is not granted by a named lab alone', () => {
    const trust = { ...FIXTURE_VENDOR.trust, perBatchTesting: false }
    expect(vendorPurityClaim({ ...FIXTURE_VENDOR, trust }).tier).toBe('vendor_reported')
  })

  it('is granted to a live vendor only when its record names the lab', () => {
    for (const v of VENDORS) {
      if (!v.trust.namedLab) expect(vendorPurityClaim(v).tier, v.id).not.toBe('third_party')
    }
  })
})

describe('research-areas primary-indication ranking', () => {
  it('ranks canonical primary-indication compounds ahead of secondary matches on Sleep & Circadian and Cognition & Neuroprotection', () => {
    const sleepArea = getResearchAreaBySlug('sleep-circadian')!
    const sleepPeptides = getPeptidesForArea(sleepArea)
    expect(sleepPeptides.slice(0, 2).map((p) => p.slug)).toEqual(['dsip', 'epitalon'])
    // Secondary metabolic/GH matches (Tirzepatide for OSA, MK-677) sort after primary sleep/circadian peptides
    expect(
      computeAreaRelevanceScore(sleepPeptides[0], sleepArea),
    ).toBeGreaterThan(
      computeAreaRelevanceScore(
        sleepPeptides.find((p) => p.slug === 'tirzepatide')!,
        sleepArea,
      ),
    )

    const cogArea = getResearchAreaBySlug('cognition-neuroprotection')!
    const cogPeptides = getPeptidesForArea(cogArea)
    expect(cogPeptides.slice(0, 3).map((p) => p.slug)).toEqual([
      'semax',
      'selank',
      'cerebrolysin',
    ])
    // Secondary matches (EPO, Tesamorelin) sort after canonical cognitive peptides
    const semaxScore = computeAreaRelevanceScore(
      cogPeptides.find((p) => p.slug === 'semax')!,
      cogArea,
    )
    const epoScore = computeAreaRelevanceScore(
      cogPeptides.find((p) => p.slug === 'epo')!,
      cogArea,
    )
    const tesaScore = computeAreaRelevanceScore(
      cogPeptides.find((p) => p.slug === 'tesamorelin')!,
      cogArea,
    )
    expect(semaxScore).toBeGreaterThan(epoScore)
    expect(semaxScore).toBeGreaterThan(tesaScore)
  })

  it('orders featured canonical compounds first across every research area', () => {
    for (const area of RESEARCH_AREAS) {
      const peptides = getPeptidesForArea(area)
      expect(peptides.length).toBeGreaterThan(0)
      if (area.featuredSlugs && area.featuredSlugs.length > 0) {
        const presentFeatured = area.featuredSlugs.filter((slug) =>
          peptides.some((p) => p.slug === slug),
        )
        expect(peptides.slice(0, presentFeatured.length).map((p) => p.slug)).toEqual(
          presentFeatured,
        )
      }
    }
  })
})

describe('audit-evidence CLI & schema-0.1.1 validation', () => {
  it('validates compliant claims against schema-0.1.1.json and rejects invalid ones', () => {
    expect(validateAgainstJsonSchema(mkClaim(), 'test:ok')).toEqual([])

    const badSchemaVersion = mkClaim({
      provenance: {
        source_type: 'publication',
        source_name: 'PubMed',
        retrieved_at: '2026-01-01',
        schema_version: '0.1.0' as typeof SCHEMA_VERSION,
      },
    })
    expect(
      validateAgainstJsonSchema(badSchemaVersion, 'test:ver').some((i) =>
        i.message.includes('schema_version'),
      ),
    ).toBe(true)
  })

  it('enforces normative scope-note, verification-window, and floor rules', () => {
    const missingScope = mkClaim({ tier: 'third_party', scope_note: '' })
    expect(
      checkNormativeClaimRules(missingScope, 'test:scope').some((i) => i.rule === 'scope-note'),
    ).toBe(true)

    const staleCommercial = mkClaim({
      tier: 'vendor_reported',
      estimate_kind: 'commercial',
      provenance: {
        source_type: 'vendor',
        source_name: 'Vendor',
        retrieved_at: '2026-01-01',
        schema_version: SCHEMA_VERSION,
      },
    })
    const staleIssues = checkNormativeClaimRules(
      staleCommercial,
      'test:stale',
      Date.parse('2026-03-01'),
    )
    expect(staleIssues.some((i) => i.rule === 'verification-window')).toBe(true)

    const floorCheck = verifyFloorNeverExceedsWeakest(
      'sources:ghk-cu',
      [
        mkClaim({ tier: 'third_party', estimate_kind: 'purity' }),
        mkClaim({ tier: 'vendor_reported', estimate_kind: 'purity' }),
      ],
      () => true,
    )
    expect(floorCheck.passed).toBe(true)
    expect(floorCheck.floor).toBe('vendor_reported')
  })

  it('counts multiple overdue claim fields on one source record separately', () => {
    const afterPresetWindow = Date.parse(RECON_PRESETS_CURATED_AT) + 35 * 86_400_000
    const { summary } = runEvidenceAudit(afterPresetWindow)
    expect(summary.staleWindowsByField.common_vial_strength).toBeGreaterThan(0)
    expect(summary.staleWindowsByField.typical_reconstitution_volume).toBeGreaterThan(0)
    expect(summary.staleWindowWarnings).toBe(
      Object.values(summary.staleWindowsByField).reduce((sum, count) => sum + count, 0),
    )
    expect(summary.staleWindowSourceCount).toBeLessThan(summary.staleWindowWarnings)
  })

  it('keeps every withdrawn supply claim auditable without publishing it as evidence', () => {
    const afterPresetWindow = Date.parse(RECON_PRESETS_CURATED_AT) + 35 * 86_400_000
    const { reviewQueue } = runEvidenceAudit(afterPresetWindow)
    for (const { slug } of RECON_PRESETS) {
      expect(reviewQueue.presets.filter(item => item.slug === slug && item.freshness === 'stale')
        .map(item => item.field)).toEqual(['common_vial_strength', 'typical_reconstitution_volume'])
      expect(catalogClaims({ slug }).filter(isCommunityContextClaim).map(c => c.field)).toEqual(['reference_amount'])
    }
  })

  it('separates historical and certificate findings without dropping raw records', () => {
    const report = runEvidenceAudit(Date.parse(RECON_PRESETS_CURATED_AT) + 35 * DAY)
    const { issues, reviewQueue, summary } = report
    const withdrawn = issues.filter(i => i.scope === 'withdrawn' && i.rule === 'verification-window')
    expect(withdrawn).toHaveLength(reviewQueue.presets.length)
    expect(issues.filter(i => i.scope === 'certificate' && i.rule === 'json-schema'))
      .toHaveLength(reviewQueue.certificates.length)
    expect(issues.filter(i => i.scope === 'publication')).toEqual([])
    const output = formatTerminalReport(report, 1)
    const [active, review] = output.split('── Review queue')
    expect(active).toContain(`${summary.eligibleClaims} checked, 0 with findings`)
    expect(active).not.toMatch(/withdrawn|overdue|missing dates/i)
    expect(review).toContain(`${reviewQueue.presets.length} withdrawn supply claims`)
    expect(review).toContain('Lot-specific certificate')
  })

  it('withholds unsupported numeric purity on source comparisons and class cards', () => {
    const comparison = renderToStaticMarkup(createElement(SourceComparison, { slug: 'ghk-cu' }))
    const card = renderToStaticMarkup(createElement(SourcingCard, { slugs: ['ghk-cu'] }))
    expect(comparison.replace(/<[^>]+>/g, '')).toContain('Supplier states: Lot-specific certificate')
    expect(comparison.replace(/<[^>]+>/g, '')).toContain('Supplier states: Undated certificate')
    expect(comparison).toContain('Website check')
    expect(card).toContain('Supplier states independent HPLC/MS testing')
    expect(comparison).toContain('States independent HPLC/MS')
    for (const html of [comparison, card]) {
      const text = html.replace(/<[^>]+>/g, ' ')
      expect(text).not.toMatch(/(?:Listed purity|Stated purity|Purity evidence)\s*≥?\s*\d+(?:\.\d+)?\s*%/i)
    }
  })

  it('keeps website checks separate from assay evidence', () => {
    for (const vendor of VENDORS) {
      expect(vendor.sourceReview?.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      const { sourceReview, ...withoutReview } = vendor
      expect(vendorPurityClaim(withoutReview)).toEqual(vendorPurityClaim({ ...withoutReview, sourceReview }))
    }
  })

  it('accounts for vendors without assigning a lot date to a whole catalog', () => {
    const { reviewQueue } = runEvidenceAudit()
    for (const { vendor: id } of reviewQueue.certificates) {
      const vendor = VENDORS.find(v => v.id === id)!
      expect(currentPurity(vendor), id).toBeUndefined()
      expect(vendor.blurb, id).not.toMatch(/\d(?:[.,]\d+)?\s*%\s*(?:HPLC\s+)?purity/i)
    }
    expect(reviewQueue.certificates).toEqual([
      { vendor: 'absim-peptides', status: 'Undated certificate' },
      { vendor: 'paramount-peptides', status: 'Lot-specific certificate' },
      { vendor: 'biolongevity-labs', status: 'Lot-specific certificate' },
      { vendor: 'peptide-pro', status: 'Lot-specific certificate' },
    ])
    const vendor = VENDORS.find(v => v.trust.perBatchTesting)!
    const claim = vendorPurityClaim({ ...vendor, trust: { ...vendor.trust, coaDate: '2026-11-01' } })
    expect(claim.provenance.retrieved_at).toBe('')
  })

  it('produces a deterministic read-only audit report with GHK-Cu reconciliation and compound gaps', () => {
    const report = runEvidenceAudit(Date.parse('2026-11-01'))
    expect(report.schemaVersion).toBe('0.1.1')
    expect(report.summary.floorChecksFailed).toBe(0)
    expect(report.summary.normativeViolations).toBe(0)
    expect(report.ghkCuReconciliation.slug).toBe('ghk-cu')
    expect(report.ghkCuReconciliation.identityTier).toBeNull()
    expect(report.ghkCuReconciliation.computedFloor).toBeNull()
    expect(report.summary.eligibleClaims).toBe(report.summary.totalClaimsAudited
      - report.reviewQueue.presets.length - report.reviewQueue.certificates.length)
    expect(report.summary.eligibleFindings).toBe(0)
    expect(report.ghkCuReconciliation.floorMatchesWeakestLoadBearing).toBe(true)
    expect(report.compoundGaps.length).toBe(report.summary.totalCatalogCompounds)
    // Top gap compound must be missing REF and 3P coverage
    expect(report.compoundGaps[0].refComplete).toBe(false)
    expect(report.compoundGaps[0].missing3p).toBe(true)
  })
})

describe('source review dates', () => {
  it('applies the commercial window only to vial strength and volume', () => {
    const reviewed = Date.parse(RECON_PRESETS_CURATED_AT)
    for (const preset of RECON_PRESETS) {
      expect(reconPresetClaims(preset, reviewed).every(c => c.freshness === 'current')).toBe(true)
      expect(reconPresetClaims(preset, reviewed + 31 * 86_400_000).map(c => c.freshness))
        .toEqual(['current', 'stale', 'stale'])
    }
  })

  it('requires a real certificate date and a valid percentage before counting a purity claim', () => {
    const vendor = VENDORS.find(v => v.id === 'absim-peptides')!
    const now = Date.parse('2026-12-14')
    const claims = (coaDate: string, purityPct?: number) => reconcileCompoundSources('ghk-cu', {
      vendors: [{ ...vendor, trust: { ...vendor.trust, coaDate, purityPct } }], now,
    }).purityClaims
    for (const date of ['2026-02-30', '2026-12-15', 'invalid']) expect(claims(date, 98)).toEqual([])
    for (const pct of [undefined, 0, 101, NaN]) expect(claims('2026-12-01', pct)).toEqual([])
    expect(claims('2026-12-01', 98)).toHaveLength(1)
  })

  it('does not treat a missing certificate date as current', () => {
    const vendor = VENDORS[0]
    const claim = vendorPurityClaim({ ...vendor, trust: { ...vendor.trust, coaDate: undefined } })
    expect(claim.freshness).toBe('stale')
    expect(claim.provenance.retrieved_at).toBe('')
  })
})
