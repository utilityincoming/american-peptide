import { describe, it, expect, vi } from 'vitest'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import StudyPair from '@/components/StudyPair'
import { NextRequest } from 'next/server'
import { COMPOUND_RECORDS, getCompoundRecord } from './compound-records'
import { presentCompound, compoundEntityInput, UNAVAILABLE_TEXT, type CompoundView } from './compound-presenter'
import { molecularEntityJsonLd } from './schema'
import { isUnavailable } from './compound-record'
import { getPeptideBySlug, LISTED_PEPTIDES, singleChainSequence } from './peptides'
import { discoveryRecord } from './discovery-record'
import { mapEntries } from './map-entries'
import { monographEvidenceSummary } from './evidence/from-catalog'
import { serializePeptide } from './catalog-api'
import { regulatoryFor } from './regulatory-503a'
import { getPubchemVerification } from './verification'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { ALL_SLUGS } from './compound-fixtures'

// The .md route also appends live "Latest research"; keep the suite offline.
vi.mock('@/lib/freshness', () => ({
  getLatestResearch: async () => ({ query: '', trials: [], articles: [], fetchedAt: '2026-12-10T00:00:00.000Z' }),
}))
const { GET: mdGET } = await import('@/app/md/catalog/[slug]/route')

const viewOf = (slug: string): CompoundView => presentCompound(getCompoundRecord(slug)!)

// Pin the featured paper independently of the whole monograph's evidence floor.
// Slug, PMID, citation, study design, population or model, evidence floor.
const featuredStudies = [
  ['adipotide', '22072637', 'Barnhart et al. · Sci Transl Med · 2011', 'Animal study', 'Obese monkeys · Imaging and metabolic measurements', 'preclinical'],
  ['caerulein', '43165142', 'Hosomi et al. · J Biochem · 2026', 'Animal study', 'Mouse model · Pancreatic swelling and serum enzymes', 'preclinical'],
  ['ghk', '37035833', 'Rosenfeld et al. · Aging Pathobiol Ther · 2023', 'Animal study', 'Sleep-deprived mice · Learning and hippocampal markers', 'preclinical'],
  ['gonadorelin', '25890780', 'Picard-Hagen et al. · Theriogenology · 2015', 'Comparative study', '12 Holstein cattle · Four-period crossover study', 'clinical'],
  ['leu-enkephalin', '1207728', 'Hughes et al. · Nature · 1975', 'Analytical study', 'Peptide sequencing and mass spectrometry', 'preclinical'],
  ['met-enkephalin', '1901393', 'Tang · Neuroendocrinology · 1991', 'Literature review', 'Hypothalamus and pituitary · Experimental models', 'preclinical'],
  ['somatostatin', '14507421', 'Møller et al. · Biochim Biophys Acta · 2003', 'Literature review', 'Somatostatin receptors · Pharmacology and anatomy', 'preclinical'],
  ['thymogen', '1300740', 'Anisimov et al. · Vopr Onkol · 1992', 'Animal study', 'Female rats · Long-term radiation exposure model', 'clinical'],
  ['vesugen', '39518916', 'Kraskovskaya et al. · Int J Mol Sci · 2024', 'Cell study', 'Induced neurons from skin cells of older donors', 'preclinical'],
  ['vilon', '12420071', 'Khavinson et al. · Bull Exp Biol Med · 2002', 'Intestinal tissue study', 'Aged rats · Isolated segments of the small intestine', 'preclinical'],
  ['angiotensin-i', '42134073', 'Yin et al. · J Chromatogr B Analyt Technol Biomed Life Sci · 2026', 'Analytical study', 'Human plasma · Ten analytes', 'preclinical'],
  ['bradykinin', '41178473', 'Zhao et al. · Ann Med · 2025', 'Literature review', 'Cell signaling across different tissues', 'preclinical'],
  ['bronchogen', '21240358', 'Monaselidze et al. · Bull Exp Biol Med · 2011', 'Laboratory study', 'Isolated DNA from calf thymus and mouse liver', 'preclinical'],
  ['buserelin', '2109679', 'Brogden et al. · Drugs · 1990', 'Literature review', 'Review of pharmacology and clinical studies', 'preclinical'],
  ['dermorphin', '25376170', 'Robinson et al. · J Vet Pharmacol Ther · 2015', 'Animal study', 'Ten horses · Plasma concentrations and heart rate', 'preclinical'],
  ['dihexa', '25674052', 'Uribe et al. · Front Cell Neurosci · 2015', 'Animal study', 'Larval zebrafish · Lateral line model', 'preclinical'],
  ['neurokinin-b', '41953732', 'Szysiak et al. · J Vet Res · 2026', 'Animal study', '24 ewe lambs · Ages 4 to 10 months', 'preclinical'],
  ['neurotensin', '42976971', 'Xu et al. · Neurosci Biobehav Rev · 2027', 'Literature review', 'Published online in 2026 · 2027 journal issue', 'preclinical'],
  ['sermorelin', '34665524', 'Memdouh et al. · Drug Test Anal · 2021', 'Analytical study', 'Four analogs · Laboratory samples', 'preclinical'],
  ['substance-p', '42932923', 'Parks et al. · Am J Physiol Lung Cell Mol Physiol · 2026', 'Literature review', 'Respiratory rhythm and responses to carbon dioxide', 'preclinical'],
  ['pt-141', '31599840', 'Kingsberg et al. · Obstet Gynecol · 2019', 'Phase 3 trials', '1,267 premenopausal women randomized · 24 weeks', 'clinical'],
  ['leuprolide', '36404242', 'Eitel et al. · J Adolesc Health · 2023', 'Retrospective study', '48 transgender and gender-diverse young people', 'clinical'],
  ['gastrin-17', '42438996', 'Yao et al. · Cardiovasc Ther · 2026', 'Retrospective study', '334 patients at one center · 69 with bleeding', 'preclinical'],
  ['abarelix', '20053189', 'Kirby et al. · BJU Int · 2009', 'Literature review', 'Review of clinical studies of GnRH antagonists', 'preclinical'],
  ['angiotensin-iii', '35489649', "O’Connor et al. · Peptides · 2022", 'Literature review', 'Review of central and peripheral signaling', 'preclinical'],
  ['angiotensin-iv', '39857655', 'Papp et al. · Biomedicines · 2024', 'Electrophysiology study', 'Rat prefrontal cortex · Pyramidal cells', 'preclinical'],
  ['anserine', '42776684', 'Kaewkhow et al. · Methods Protoc · 2026', 'Analytical study', 'Chicken, pork, beef and buffalo meat samples', 'preclinical'],
  ['balenine', '40077698', 'Jędrejko et al. · Nutrients · 2025', 'Literature review', 'Narrative review of histidine-containing compounds', 'preclinical'],
  ['secretin-16129665', '42887002', 'Andersen et al. · Annu Rev Physiol · 2026', 'Literature review', 'Review of digestive and kidney physiology', 'preclinical'],
  ['neurokinin-a', '42779250', 'Miller et al. · Neurogastroenterol Motil · 2026', 'Mouse tissue study', 'Colon tissue and fecal samples from female mice aged 5 and 22 months', 'preclinical'],
  ['ganirelix', '41142490', 'Li et al. · Womens Health Rep (New Rochelle) · 2025', 'Prospective cohort', '1,025 women in China · 16 centers', 'clinical'],
  ['sincalide', '34874343', 'Vasireddi et al. · Clin Nucl Med · 2022', 'Retrospective study', '302 patients · Retrospective scan review', 'clinical'],
  ['cjc-1295-with-dac', '16352683', 'Teichman et al. · J Clin Endocrinol Metab · 2006', 'Randomized trials', 'Healthy adults aged 21–61 · Two placebo-controlled trials', 'clinical'],
  ['thymosin-alpha-1', '36056913', 'Shehadeh et al. · J Infect Dis · 2023', 'Randomized pilot trial', '49 hospitalized patients · Open-label trial', 'clinical'],
  ['nafarelin', '1531576', 'Burry · Am J Obstet Gynecol · 1992', 'Literature review', 'Review of nafarelin and danazol studies', 'clinical'],
  ['apelin-13', '37716542', 'Zeng et al. · Curr Probl Cardiol · 2024', 'Literature review', 'Review of vascular disease research', 'preclinical'],
  ['oxytocin', '37460365', 'Hermesch et al. · Am J Obstet Gynecol · 2024', 'Literature review', 'Review of labor management trials', 'clinical'],
  ['melanotan-2', '37478579', 'Wekwejt et al. · Biomed Pharmacother · 2023', 'Zebrafish study', 'Zebrafish · Three weeks of dietary exposure', 'clinical'],
  ['ghrp-2', '15645295', 'Hirotani et al. · Naunyn Schmiedebergs Arch Pharmacol · 2005', 'Animal and cell study', 'Conscious rats and isolated rat pituitary cells', 'clinical'],
  ['kassinin', '11245256', 'Grace et al. · J Biomol Struct Dyn · 2001', 'NMR spectroscopy', 'Water and a model membrane system', 'preclinical'],
  ['ara-290', '32674280', 'Lois et al. · J Clin Med · 2020', 'Phase 2 trial', '9 enrolled · 8 completed 12 weeks', 'clinical'],
  ['argireline', '23417317', 'Wang et al. · Am J Clin Dermatol · 2013', 'Randomized trial', '60 participants in China · 4 weeks', 'preclinical'],
  ['melanotan-1', '25230094', 'Lim et al. · JAMA Dermatol · 2015', 'Randomized trial', '55 adults · Skin phototypes III to VI', 'clinical'],
  ['triptorelin', '35947347', 'Li et al. · Adv Ther · 2022', 'Phase 3 trial', '300 women in China · 24 centers', 'clinical'],
  ['ghrelin', '25785049', 'Seyhanli et al. · Int J Clin Exp Med · 2015', 'Observational study', '30 patients · 30 control volunteers', 'preclinical'],
  ['vip', '36044317', 'Youssef et al. · Crit Care Med · 2022', 'Randomized trial', '196 patients · 10 US hospitals', 'preclinical'],
  ['elabela', '32686917', 'Pan et al. · J Cell Mol Med · 2020', 'Mouse study', 'Mice · Four weeks of observation', 'preclinical'],
  ['glucagon', '39614598', 'Cohen et al. · J Feline Med Surg · 2024', 'Crossover study', '6 healthy cats · Randomized crossover', 'clinical'],
  ['histrelin', '26683629', 'Eugster · Endocr Dev · 2016', 'Literature review', 'Pediatric studies · Central precocious puberty', 'clinical'],
  ['desmopressin', '40728007', 'Hahn et al. · Cochrane Database Syst Rev · 2025', 'Systematic review', '16 studies · 1,267 participants in this analysis', 'clinical'],
  ['exenatide', '28910237', 'Holman et al. · N Engl J Med · 2017', 'Randomized trial', '14,752 patients · Median follow-up of 3.2 years', 'clinical'],
  ['octreotide', '19704057', 'Rinke et al. · J Clin Oncol · 2009', 'Randomized trial', '85 patients · Interim analysis', 'clinical'],
  ['lanreotide', '25014687', 'Caplin et al. · N Engl J Med · 2014', 'Randomized trial', '204 patients · 96-week study', 'clinical'],
  ['teriparatide', '11346808', 'Neer et al. · N Engl J Med · 2001', 'Randomized trial', '1,637 women · Median observation of 21 months', 'clinical'],
  ['terlipressin', '33657294', 'Wong et al. · N Engl J Med · 2021', 'Randomized trial', '300 adults with cirrhosis', 'clinical'],
  ['carbetocin', '29949473', 'Widmer et al. · N Engl J Med · 2018', 'Randomized trial', '29,645 women · 10 countries', 'preclinical'],
  ['goserelin', '25738668', 'Moore et al. · N Engl J Med · 2015', 'Randomized trial', '257 women randomized · 135 with complete outcome data', 'clinical'],
  ['vasopressin', '18305265', 'Russell et al. · N Engl J Med · 2008', 'Randomized trial', '778 patients · 28-day endpoint', 'clinical'],
  ['angiotensin-ii', '28528561', 'Khanna et al. · N Engl J Med · 2017', 'Randomized trial', '344 randomized · 321 included in the analysis', 'clinical'],
  ['semax', '29798983', 'Gusev et al. · Zh Nevrol Psikhiatr Im S S Korsakova · 2018', 'Clinical study', '110 patients · Early or later rehabilitation', 'clinical'],
  ['selank', '26356395', 'Medvedev et al. · Zh Nevrol Psikhiatr Im S S Korsakova · 2015', 'Clinical comparison', '70 patients · Two treatment groups', 'clinical'],
  ['dsip', '265572', 'Schoenenberger and Monnier · Proc Natl Acad Sci U S A · 1977', 'Animal study', '58 rabbits including controls', 'preclinical'],
  ['pinealon', '22567179', 'Arutjunyan et al. · Int J Clin Exp Med · 2012', 'Animal study', 'Rat offspring · Prenatal metabolic stress', 'preclinical'],
  ['ss-31', '38602181', 'Thompson et al. · Genet Med · 2024', 'Open-label extension', 'Barth syndrome · 10 participants', 'clinical'],
  ['glutathione', '37404670', 'Zhang et al. · J Dent Sci · 2023', 'Case-control study', '87 patients · 90 matched controls', 'preclinical'],
  ['carnosine', '43108190', 'Sheikhhayat et al. · Naunyn Schmiedebergs Arch Pharmacol · 2026', 'Mouse study', '30 male mice · Five groups', 'preclinical'],
  ['petrelintide', '41217931', 'Fischer Munch et al. · J Med Chem · 2025', 'Laboratory study', 'Chemical and biological assays', 'clinical'],
  ['tesamorelin', '25038357', 'Stanley et al. · JAMA · 2014', 'Randomized trial', '50 participants randomized · 6 months', 'clinical'],
  ['amylin', '30919775', 'Ling et al. · Curr Protein Pept Sci · 2019', 'Literature review', 'Pancreatic function and protein aggregation', 'preclinical'],
  ['ghk-cu', '37062921', 'Jiang et al. · J Cosmet Dermatol · 2023', 'Lab study', 'Cultured fibroblasts and isolated skin', 'preclinical'],
  ['tb-500', '38382158', 'Rahaman et al. · J Chromatogr B · 2024', 'Lab study', 'Fibroblasts · TB-500 and its breakdown products', 'preclinical'],
  ['mots-c', '25738459', 'Lee et al. · Cell Metab · 2015', 'Mouse study', 'Mice · Aging and high-fat diet models', 'preclinical'],
  ['epitalon', '40908429', 'Al-Dulaimi et al. · Biogerontology · 2025', 'Cell study', 'Normal cells and breast cancer cell lines', 'preclinical'],
  ['ipamorelin', '9849822', 'Raun et al. · Eur J Endocrinol · 1998', 'Animal study', 'Hormone responses in pigs', 'preclinical'],
  ['kpv', '18061177', 'Dalmasso et al. · Gastroenterology · 2008', 'Cells and mice', 'Intestinal cells and two mouse models of colitis', 'preclinical'],
  ['kisspeptin-10', '41301510', 'Sridhar et al. · Biomolecules · 2025', 'Mouse study', 'Female mice · 21 days', 'clinical'],
  ['ghrp-6', '41327290', 'Zhao et al. · J Nanobiotechnology · 2025', 'Mouse study', 'Mice with acute kidney injury · GHRP-6 hydrogel', 'preclinical'],
  ['hexarelin', '37710348', 'Guan et al. · Eur J Med Res · 2023', 'Rats and cells', 'Rat kidneys and cultured kidney cells', 'preclinical'],
  ['pramlintide', '38493922', 'Kern et al. · Peptides · 2024', 'Rat study', 'Male rats · 1 week', 'clinical'],
  ['tirzepatide', '35658024', 'Jastreboff et al. · N Engl J Med · 2022', 'Phase 3 trial', '2,539 adults · 72 weeks', 'clinical'],
  ['retatrutide', '43001755', 'Schnitzer et al. · N Engl J Med · 2026', 'Phase 3 trial', '445 adults · 68 weeks', 'clinical'],
  ['liraglutide', '26284720', 'Davies et al. · JAMA · 2015', 'Randomized trial', '846 adults · 56 weeks', 'clinical'],
  ['cagrilintide', '34798060', 'Lau et al. · Lancet · 2021', 'Phase 2 trial', '706 adults · 26 weeks', 'clinical'],
  ['survodutide', '38330987', 'le Roux et al. · Lancet Diabetes Endocrinol · 2024', 'Phase 2 trial', '387 adults enrolled', 'clinical'],
  ['eloralintide', '41207310', 'Billings et al. · Lancet · 2025', 'Phase 2 trial', '263 adults', 'clinical'],
  ['mazdutide', '40421736', 'Ji et al. · N Engl J Med · 2025', 'Phase 3 trial', '610 adults · 32 weeks', 'clinical'],
  ['semaglutide', '33567185', 'Wilding et al. · N Engl J Med · 2021', 'Randomized trial', '1,961 adults · 68 weeks', 'clinical'],
  ['bpc-157', '14554208', 'Staresinic et al. · J Orthop Res · 2003', 'Animal study', 'Achilles tendon injury in rats', 'preclinical'],
  ['humanin', '37917869', 'Atreya et al. · Shock · 2024', 'Observational cohort', '140 children with septic shock', 'preclinical'],
  ['ll-37', '26556394', 'Xhindoli et al. · Biochim Biophys Acta · 2016', 'Literature review', 'Membranes and immune signaling', 'preclinical'],
  ['nad-plus', '32906142', 'Luongo et al. · Nature · 2020', 'Cell study', 'NAD+ transport in mammalian cells', 'preclinical'],
] as const

describe('featured studies', () => {
  it('covers every study card exactly once', () => {
    expect(featuredStudies.map(row => row[1]).sort()).toEqual([...readings.keys()].sort())
  })

  it.each(featuredStudies)('keeps the reviewed source and context for %s', (slug, pmid, citation, design, sample, floor) => {
    expect(introductions.get(slug)?.pmid).toBe(pmid)
    const study = readings.get(pmid)!
    expect(study.citation).toBe(citation)
    const paper = getCompoundRecord(slug)!.pmids.items.find(item => item.pmid === pmid)
    if (paper) expect(citation.endsWith(' · ' + paper.year)).toBe(true)
    expect(study.design).toBe(design)
    expect([study.subject, study.details]).toContain(sample)
    expect(monographEvidenceSummary({ slug }).primaryFloor?.floor).toBe(floor)
    expect(study.finding.trim()).toMatch(/\w/)
    expect(study.limit.trim()).toMatch(/\w/)
    expect(study.limit.trim()).not.toBe(study.finding.trim())
  })
})

describe('study comparisons', () => {
  const pairs = featuredStudies.flatMap((left, index) =>
    featuredStudies.slice(index + 1).map(right => ({ left, right })),
  )

  it('covers all 4,095 distinct pairs', () => {
    expect(new Set(pairs.map(({ left, right }) => [left[0], right[0]].sort().join(','))).size).toBe(4095)
  })

  it.each(pairs)('keeps the evidence in column order for $left.0 and $right.0', ({ left, right }) => {
    const html = renderToStaticMarkup(createElement(StudyPair, { slugs: [left[0], right[0]] }))
    expect(html).toContain('separate studies')
    expect(html).toContain('prevent a direct ranking')
    const columns = html.split('<article ').slice(1)
    expect(columns).toHaveLength(2)
    for (const [i, [slug, pmid, citation, design, , floor]] of [left, right].entries()) {
      expect(columns[i]).toContain('/catalog/' + slug + '#specification')
      expect(columns[i]).toContain('https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/')
      expect(columns[i]).toContain(citation)
      expect(columns[i]).toContain(design)
      expect(columns[i]).toContain('>' + floor + '<')
      expect(columns[i]).toContain(readings.get(pmid)!.limit)
      expect(columns[i]).toContain('role="img"')
    }
  })

  it('omits incomplete, repeated and larger selections', () => {
    for (const slugs of [[], ['ghk-cu'], ['ghk-cu', 'ghk-cu'], ['homocarnosine', 'ghk-cu'], ['ghk-cu', 'tb-500', 'bpc-157']]) {
      expect(renderToStaticMarkup(createElement(StudyPair, { slugs }))).toBe('')
    }
  })
})

describe('monograph sources', () => {
  it.each([...introductions.keys()])(
    'links the %s introduction to a study saved for that compound',
    slug => {
      const { items } = getCompoundRecord(slug)!.pmids
      const { pmid } = introductions.get(slug)!
      const paper = items.find(item => item.pmid === pmid)
      // Pivotal incretin trials are cited directly in the monograph text.
      if (!paper && ['semaglutide', 'tirzepatide', 'retatrutide'].includes(slug)) {
        const { background = [], keyResearch = [] } = getPeptideBySlug(slug)!
        expect([...background, ...keyResearch].join(' ')).toMatch(new RegExp('PMID ' + pmid + '\\b'))
        return
      }
      expect(paper?.title).toBeTruthy()
      expect(paper?.year).toMatch(/^\d{4}$/)
    },
  )

  it.each(['b7-33', 'cortagen', 'pe-22-28', 'pnc-27'])(
    'traces %s formula and mass to the same verified CID',
    slug => {
      const { cid, molecularFormula, molecularWeight } = getPubchemVerification(slug)!
      const source = `pubchem:${cid}`
      expect(getCompoundRecord(slug)).toMatchObject({
        pubchemCid: { value: cid, source },
        molecularFormula: { value: molecularFormula, source },
        molecularWeight: { value: molecularWeight, source },
      })
    },
  )
})

describe('record coverage', () => {
  it('every data/compounds/*.json file is registered in COMPOUND_RECORDS', () => {
    const dir = join(process.cwd(), 'data/compounds')
    const onDisk = readdirSync(dir)
      .filter((f) => f.endsWith('.json') && f !== 'stale-baseline.json')
      .map((f) => f.replace(/\.json$/, ''))
    expect(onDisk.sort()).toEqual([...COMPOUND_RECORDS.keys()].sort())
  })

  it(`every one of the ${ALL_SLUGS.length} catalog slugs has a canonical record (no adapter fallback remains)`, () => {
    expect(ALL_SLUGS.filter((s) => !COMPOUND_RECORDS.has(s))).toEqual([])
    expect([...COMPOUND_RECORDS.keys()].filter((s) => !ALL_SLUGS.includes(s))).toEqual([])
  })
})

// The calculators, the catalog API and the search index still read identity
// fields from src/lib/peptides.ts. The page, the .md twin and JSON-LD read the
// record. This holds the two to the same values, so a correction made in one
// place fails CI until it is made in the other.
describe('peptides.ts ↔ data/compounds drift guard', () => {
  it.each([
    ['thymulin', 3085284, 'C33H54N12O15', 858.9],
    ['thymosin-beta-4', 16132341, 'C212H350N56O78S', 4963.5],
    ['foxo4-dri', 167312269, 'C228H388N86O64', 5358.15],
  ] as const)('pins the reviewed molecular form for %s', (slug, pubchemCid, molecularFormula, molecularWeight) => {
    expect(getPeptideBySlug(slug)).toMatchObject({ pubchemCid, molecularFormula, molecularWeight })
    expect(getCompoundRecord(slug)!.molecularFormula).toMatchObject({ source: 'pubchem:' + pubchemCid })
  })

  it('keeps a labeled chain out of the single-chain field', () => {
    expect(singleChainSequence(getPeptideBySlug('insulin')!.sequence)).toBeUndefined()
    expect(singleChainSequence('ABC chain: DEF')).toBeUndefined()
    expect(singleChainSequence('KE')).toBe('KE')
    expect(singleChainSequence('GHK (copper complex)')).toBe('GHK')
    expect(getCompoundRecord('insulin')!.sequence).toMatchObject({ unavailable: true })
    expect(viewOf('insulin').spec.find(row => row.key === 'sequence')?.display).toBe('Two chains (A and B)')
  })

  const val = (f: unknown) => (isUnavailable(f) ? undefined : (f as { value: unknown } | undefined)?.value)
  for (const slug of ALL_SLUGS) {
    it(slug, () => {
      const p = getPeptideBySlug(slug)!
      const r = getCompoundRecord(slug)!
      expect(val(r.molecularFormula), 'molecularFormula').toBe(p.molecularFormula)
      expect(val(r.molecularWeight), 'molecularWeight').toBe(p.molecularWeight)
      expect(val(r.cas), 'cas').toBe(p.cas)
      expect(val(r.pubchemCid), 'pubchemCid').toBe(p.pubchemCid)
      expect(val(r.uniprotId), 'uniprotId').toBe(p.uniprotId)
      expect(val(r.sequence), 'sequence').toBe(singleChainSequence(p.sequence))
      // fdaApproved means an approved product is on the market; approved-then-discontinued is false.
      if (p.researchReference) {
        expect(p.unlisted).toBe(true)
        expect(p.fdaApproved).toBeUndefined()
        expect(serializePeptide(p).fdaStatus).toBe('unresolved')
        expect(isUnavailable(r.approvalStatus)).toBe(true)
      } else if (p.fdaApproved) expect(val(r.approvalStatus), 'approvalStatus').toBe('fda-approved')
      else expect(['not-approved', 'approved-discontinued'], 'approvalStatus').toContain(val(r.approvalStatus))
      const reg = regulatoryFor(slug)
      expect(val(r.compoundingStatus), 'compoundingStatus').toBe(reg?.status)
      if (reg) expect(r.compoundingStatus).toMatchObject({ source: reg.source.url, detail: reg.detail })
    })
  }
})

describe('JSON ↔ .md ↔ JSON-LD byte identity (all slugs, over the .md HTTP handler)', () => {
  const IDS = [
    { key: 'molecularFormula', label: 'Molecular formula', ld: (e: Record<string, unknown>) => e.molecularFormula },
    { key: 'molecularWeight', label: 'Molecular weight', ld: (e: Record<string, unknown>) => (e.molecularWeight as { value?: number } | undefined)?.value },
    { key: 'cas', label: 'CAS number', ld: (e: Record<string, unknown>) => idOf(e, 'CAS') },
    { key: 'pubchemCid', label: 'PubChem CID', ld: (e: Record<string, unknown>) => idOf(e, 'PubChem CID') },
  ] as const
  function idOf(e: Record<string, unknown>, prop: string) {
    return (e.identifier as { propertyID: string; value: string }[] | undefined)?.find((i) => i.propertyID === prop)?.value
  }
  function mdCell(md: string, label: string): string | undefined {
    const line = md.split('\n').find((l) => l.startsWith(`| ${label} | `))
    if (!line) return undefined
    return line.split(' | ')[1].replace(/ \[\^\d+\]$/, '').replace(/^\[(.*)\]\(.*\)$/, '$1')
  }

  for (const slug of ALL_SLUGS) {
    it(slug, async () => {
      const res = await mdGET(new NextRequest(`https://americanpeptide.com/catalog/${slug}.md`), { params: Promise.resolve({ slug }) })
      expect(res.status).toBe(200)
      expect(res.headers.get('link')).toContain(`<https://americanpeptide.com/catalog/${slug}>; rel="canonical"`)
      const md = await res.text()
      const record = getCompoundRecord(slug)!
      const ld = molecularEntityJsonLd(compoundEntityInput(viewOf(slug))) as Record<string, unknown>

      for (const f of IDS) {
        const field = record[f.key]
        const cell = mdCell(md, f.label)
        if (isUnavailable(field)) {
          expect(cell, `${slug}.${f.key} md`).toBe(UNAVAILABLE_TEXT)
          expect(f.ld(ld), `${slug}.${f.key} JSON-LD`).toBeUndefined()
          continue
        }
        const json = String(field.value)
        expect(cell, `${slug}.${f.key} md`).toBe(f.key === 'molecularWeight' ? `${json} g/mol` : json)
        expect(String(f.ld(ld)), `${slug}.${f.key} JSON-LD`).toBe(json)
      }

      const seq = record.sequence
      if (isUnavailable(seq)) expect(md).not.toContain('## Sequence')
      else expect(md).toContain(['```text', seq.value, '```'].join('\n'))

      for (const t of record.trials.items) expect(md).toContain(`[${t.nctId}](https://clinicaltrials.gov/study/${t.nctId})`)
      for (const a of record.pmids.items) expect(md).toContain(`PMID [${a.pmid}](https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/)`)
      expect(md).toContain(`Canonical: https://americanpeptide.com/catalog/${slug}\n`)
      expect(md).toContain('License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)')
      expect(md).toContain('Commercial Status: Reference only — AmericanPeptide.com does not sell peptides; outbound vendor links may be affiliate links.')
    })
  }
})

it('keeps a single entry per registry study in each compound snapshot', () => {
  for (const { slug, trials } of COMPOUND_RECORDS.values()) {
    expect(new Set(trials.items.map(item => item.nctId)).size, slug).toBe(trials.items.length)
    expect(trials.matched, slug).toBeGreaterThanOrEqual(trials.items.length)
  }
})

it('keeps saved PubMed citations consistent across compounds and retrieval snapshots', () => {
  // Sources may abbreviate the journal differently. Compare publication identity.
  const papers = new Map<string, string>()
  for (const { slug, pmids } of COMPOUND_RECORDS.values()) {
    expect(new Set(pmids.items.map(item => item.pmid)).size, slug).toBe(pmids.items.length)
    for (const { pmid, title, year, retrieved } of pmids.items) {
      const identity = year + ' ' + title.trim()
      expect(retrieved, slug + ' PMID ' + pmid).toBe(pmids.retrieved)
      if (papers.has(pmid)) expect(identity, slug + ' PMID ' + pmid).toBe(papers.get(pmid))
      papers.set(pmid, identity)
    }
  }
})

it('uses the monograph evidence floor across discovery and the molecular atlas', () => {
  const cards = LISTED_PEPTIDES.map(p => ({ slug: p.slug, floor: discoveryRecord(p).floor }))
  for (const { slug, floor } of [...cards, ...mapEntries()]) {
    expect(['clinical', 'preclinical'], slug).toContain(floor)
    expect(floor, slug).toBe(monographEvidenceSummary({ slug }).primaryFloor?.floor)
  }
})
