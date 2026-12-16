#!/usr/bin/env node
// Seed data/compounds/{slug}.json for catalog slugs that have no canonical
// record yet, from the legacy catalog (src/lib/peptides.ts) checked against
// primary sources: PubChem, UniProt, Drugs@FDA (openFDA), ClinicalTrials.gov
// and PubMed. Existing records are never touched unless --force.
//
// Rules (the same ones the first seven records were built by):
//   - A catalog value is kept. If a primary source agrees, the source is cited;
//     if one disagrees, the catalog value stays and the disagreement is stored
//     as a `conflict` for review. Nothing is overwritten.
//   - A value with no catalog entry is NOT filled from PubChem deposit fields
//     (CAS especially); candidates go into the field's note instead.
//   - A field nobody has is `unavailable` with a reason. Nothing is invented.
//   - Status fields carry asOf / reviewBy. Compounding status keeps the date
//     of its last editorial review (src/lib/regulatory-503a.ts).
//   - Trials (cap 25) and PMIDs (cap 40) are dated snapshots with their query.
//
// After seeding it rewrites src/lib/compound-index.generated.ts so the new
// files are imported.
//
// Usage:
//   npm run seed:compounds -- [--force] [--only=slug,slug] [--cache=/tmp/dir]

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import Module from 'node:module'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { Peptide } from '../src/lib/peptides'

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const SRC = path.join(ROOT, 'src')
const OUT = path.join(ROOT, 'data', 'compounds')

// ── Resolve the app's extensionless / @/ imports under plain Node ────────────
;(() => {
  const m = Module as unknown as {
    registerHooks?: (h: { resolve: (s: string, c: { parentURL?: string; importAttributes?: Record<string, string> }, n: (s: string, c: unknown) => unknown) => unknown }) => void
  }
  if (typeof m.registerHooks !== 'function') throw new Error('Node 22.15+ is required (module.registerHooks)')
  const candidate = (base: string) => {
    for (const f of [base, `${base}.ts`, `${base}.tsx`, `${base}.json`, path.join(base, 'index.ts')]) {
      if (existsSync(f) && statSync(f).isFile()) return f
    }
    return null
  }
  m.registerHooks({
    resolve(spec, ctx, next) {
      let file: string | null = null
      if (spec.startsWith('@/')) file = candidate(path.join(SRC, spec.slice(2)))
      else if ((spec.startsWith('./') || spec.startsWith('../')) && ctx.parentURL?.startsWith('file:'))
        file = candidate(path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec))
      if (file) {
        const importAttributes = file.endsWith('.json') ? { ...ctx.importAttributes, type: 'json' } : ctx.importAttributes
        return { url: pathToFileURL(file).href, importAttributes, shortCircuit: true }
      }
      return next(spec, ctx)
    },
  })
})()

const { matchesCompound, reviewedPmids } = await import('../src/lib/literature-review')
const { PEPTIDES, singleChainSequence } = await import('../src/lib/peptides')
const { regulatoryFor, REGULATORY_REVIEWED } = await import('../src/lib/regulatory-503a')

// ── CLI ──────────────────────────────────────────────────────────────────────
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=')
    return [k, v ?? true]
  }),
) as { force?: boolean; only?: string; cache?: string }
const TODAY = new Date().toISOString().slice(0, 10)
const CACHE = typeof args.cache === 'string' ? args.cache : null
if (CACHE) mkdirSync(CACHE, { recursive: true })

// ── HTTP (cached, polite, retried) ───────────────────────────────────────────
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function getJson(url: string): Promise<unknown | null> {
  const key = CACHE ? path.join(CACHE, createHash('sha256').update(url).digest('hex') + '.json') : null
  if (key && existsSync(key)) return JSON.parse(readFileSync(key, 'utf8'))
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url, { headers: { 'user-agent': 'research-catalog-seed/1.0' } }).catch(() => null)
    await sleep(400)
    if (res?.status === 404) {
      if (key) writeFileSync(key, 'null')
      return null
    }
    if (res?.ok) {
      const body = await res.json()
      if (key) writeFileSync(key, JSON.stringify(body))
      return body
    }
    await sleep(1500 * (i + 1))
  }
  throw new Error(`fetch failed: ${url}`)
}

// ── Chemistry helpers ────────────────────────────────────────────────────────
const RESIDUE: Record<string, string> = {
  G: 'C2H3NO', A: 'C3H5NO', S: 'C3H5NO2', P: 'C5H7NO', V: 'C5H9NO', T: 'C4H7NO2', C: 'C3H5NOS', L: 'C6H11NO',
  I: 'C6H11NO', N: 'C4H6N2O2', D: 'C4H5NO3', Q: 'C5H8N2O2', K: 'C6H12N2O', E: 'C5H7NO3', M: 'C5H9NOS',
  H: 'C6H7N3O', F: 'C9H9NO', R: 'C6H12N4O', Y: 'C9H9NO2', W: 'C11H10N2O',
}
// IUPAC standard atomic weights (abridged), the same table compound-freshness.test.ts checks against.
const ATOMIC_WEIGHT: Record<string, number> = {
  C: 12.011, H: 1.008, N: 14.007, O: 15.999, S: 32.06, P: 30.974, F: 18.998, Cl: 35.45, Br: 79.904, I: 126.9,
  Na: 22.99, K: 39.098, Ca: 40.078, Mg: 24.305, Zn: 65.38, Cu: 63.546, Fe: 55.845, Se: 78.971,
}
type Counts = Map<string, number>
function parse(formula: string): Counts {
  const c: Counts = new Map()
  for (const [, el, n] of formula.replace(/[+-]\d*$/, '').matchAll(/([A-Z][a-z]?)(\d*)/g)) c.set(el, (c.get(el) ?? 0) + Number(n || 1))
  return c
}
function add(a: Counts, b: Counts, sign = 1): Counts {
  const c = new Map(a)
  for (const [k, v] of b) c.set(k, (c.get(k) ?? 0) + sign * v)
  return c
}
const same = (a: Counts, b: Counts) => [...new Set([...a.keys(), ...b.keys()])].every((k) => (a.get(k) ?? 0) === (b.get(k) ?? 0))
function averageMass(formula: string): number | null {
  let m = 0
  for (const [el, n] of parse(formula)) {
    if (!(el in ATOMIC_WEIGHT)) return null
    m += ATOMIC_WEIGHT[el] * n
  }
  return m
}
const decimals = (n: number) => (String(n).split('.')[1] ?? '').length
// Round half up at d decimals. Snap to 6 dp first: a sum like 5358.15 is stored
// as 5358.1499…, and toFixed(1) on it gives 5358.1, a false conflict with 5358.2.
const roundTo = (n: number, d: number) => Math.round(Number(n.toFixed(6)) * 10 ** d) / 10 ** d

const TERMINI = [
  { nTerm: 'free amine (H-)', cTerm: 'free acid (-OH)', delta: '' },
  { nTerm: 'free amine (H-)', cTerm: 'amide (-NH2)', delta: '+NH-O' },
  { nTerm: 'acetyl (Ac-)', cTerm: 'free acid (-OH)', delta: '+C2H2O' },
  { nTerm: 'acetyl (Ac-)', cTerm: 'amide (-NH2)', delta: '+C2H2O+NH-O' },
]
/** Termini under which the residue sum equals `formula`, or null. */
function matchTermini(seq: string, formula: string) {
  let base: Counts = parse('H2O')
  for (const r of seq) base = add(base, parse(RESIDUE[r]))
  const target = parse(formula)
  for (const t of TERMINI) {
    let c = base
    for (const [, sign, f] of t.delta.matchAll(/([+-])([A-Za-z0-9]+)/g)) c = add(c, parse(f), sign === '+' ? 1 : -1)
    if (same(c, target)) return t
  }
  return null
}

// ── Query terms ──────────────────────────────────────────────────────────────
function terms(p: Peptide): string[] {
  const out: string[] = []
  // The primary name always counts; short aliases (≤3 chars) are too ambiguous to search on.
  const push = (t: string, primary = false) => {
    const s = t.trim()
    // Registry query syntax breaks on brackets, quotes and colons; such aliases are skipped.
    if (s && !/[[\]":]/.test(s) && (primary || s.length >= 4) && !out.some((o) => o.toLowerCase() === s.toLowerCase())) out.push(s)
  }
  push(p.name.replace(/\s*\(.*?\)\s*/g, ' '), true)
  for (const m of p.name.matchAll(/\(([^)]+)\)/g)) push(m[1])
  for (const a of p.aliases ?? []) push(a)
  return out.slice(0, 6)
}
const wordRe = (t: string) => new RegExp(`(^|[^a-z0-9])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`)
const quote = (t: string) => (/[\s+]/.test(t) ? `"${t}"` : t)

// ── Build one record ─────────────────────────────────────────────────────────
const addDays = (iso: string, d: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + d * 86_400_000).toISOString().slice(0, 10)
const REPO = 'repo:src/lib/peptides.ts'
const PHASE_RANK: Record<string, number> = { PHASE4: 5, PHASE3: 4, PHASE2: 3, PHASE1: 2, EARLY_PHASE1: 1, NA: 0 }

interface Flag { slug: string; field: string; detail: string }
const flags: Flag[] = []

async function build(p: Peptide) {
  const flag = (field: string, detail: string) => flags.push({ slug: p.slug, field, detail })
  // A blend has no single identity: say so instead of a generic "not on file".
  const blend = p.components?.length ? `A blend of ${p.components.join(', ')}; identifiers are recorded per component.` : null
  const unavailable = (reason: string, note?: string) => ({ unavailable: true, reason: blend ?? reason, ...(note ? { note } : {}) })
  const cid = p.pubchemCid
  let pc: { MolecularFormula?: string; MolecularWeight?: string } | null = null
  let rn: string[] = []
  if (cid) {
    const props = (await getJson(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/property/MolecularFormula,MolecularWeight/JSON`)) as
      | { PropertyTable: { Properties: { MolecularFormula?: string; MolecularWeight?: string }[] } }
      | null
    pc = props?.PropertyTable.Properties[0] ?? null
    const x = (await getJson(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/xrefs/RN/JSON`)) as
      | { InformationList: { Information: { RN?: string[] }[] } }
      | null
    rn = x?.InformationList.Information[0]?.RN ?? []
    if (!pc) flag('pubchemCid', `CID ${cid} not found on PubChem`)
  }
  const pcs = cid ? `pubchem:${cid}` : ''
  const seq = singleChainSequence(p.sequence) ?? null
  const seqAnnotation = p.sequence?.match(/\(([^)]*)\)\s*$/)?.[1]

  // Molecular formula
  let molecularFormula: object
  if (p.molecularFormula) {
    if (pc?.MolecularFormula === p.molecularFormula) molecularFormula = { value: p.molecularFormula, source: pcs }
    else if (pc?.MolecularFormula) {
      molecularFormula = { value: p.molecularFormula, source: REPO, conflict: { value: pc.MolecularFormula, source: pcs } }
      flag('molecularFormula', `catalog ${p.molecularFormula} vs PubChem ${pc.MolecularFormula}`)
    } else if (seq && matchTermini(seq, p.molecularFormula))
      molecularFormula = { value: p.molecularFormula, source: 'computed:residue-sum(sequence)', note: 'Equals the residue sum of the catalog sequence.' }
    else molecularFormula = { value: p.molecularFormula, source: REPO }
  } else molecularFormula = unavailable('No molecular formula on file from a verified source.')

  // Molecular weight
  let molecularWeight: object
  if (typeof p.molecularWeight === 'number') {
    const v = p.molecularWeight
    const d = decimals(v)
    const pcMw = pc?.MolecularWeight ? Number(pc.MolecularWeight) : null
    const avg = p.molecularFormula ? averageMass(p.molecularFormula) : null
    if (pcMw !== null && (pcMw === v || roundTo(pcMw, d) === v)) {
      molecularWeight = { value: v, unit: 'g/mol', source: pcs, ...(pcMw !== v ? { note: `PubChem reports ${pc!.MolecularWeight}.` } : {}) }
    } else if (avg !== null && roundTo(avg, d) === v) {
      molecularWeight = {
        value: v,
        unit: 'g/mol',
        source: `computed:average-mass(${p.molecularFormula === pc?.MolecularFormula ? pcs : 'molecularFormula'})`,
        note: `Average mass of ${p.molecularFormula} with IUPAC standard atomic weights${pcMw !== null ? `; PubChem reports ${pc!.MolecularWeight}` : ''}.`,
      }
    } else {
      const conflict =
        pcMw !== null
          ? { conflict: { value: pc!.MolecularWeight!, source: pcs } }
          : avg !== null
            ? { conflict: { value: String(roundTo(avg, 2)), source: 'computed:average-mass(molecularFormula)' } }
            : {}
      molecularWeight = { value: v, unit: 'g/mol', source: REPO, ...conflict, ...(avg !== null ? { note: `Average mass of the catalog formula is ${roundTo(avg, 2)}.` } : {}) }
      if (pcMw !== null || avg !== null) flag('molecularWeight', `catalog ${v} vs PubChem ${pc?.MolecularWeight ?? '—'} / computed ${avg !== null ? roundTo(avg, 2) : '—'}`)
    }
  } else molecularWeight = unavailable('No molecular weight on file from a verified source.')

  // CAS: the catalog value wins; PubChem deposit fields only corroborate or conflict.
  let cas: object
  if (p.cas) {
    if (rn.includes(p.cas)) {
      const others = rn.filter((r) => r !== p.cas)
      cas = { value: p.cas, source: `${pcs}#xrefs-RN`, ...(others.length ? { note: `PubChem also lists ${others.join(', ')}.` } : {}) }
    } else if (rn.length) {
      cas = { value: p.cas, source: REPO, note: 'Catalog value kept per policy.', conflict: { value: rn.join(', '), source: `${pcs}#xrefs-RN` } }
      flag('cas', `catalog ${p.cas} not in PubChem RN list ${rn.join(', ')}`)
    } else cas = { value: p.cas, source: REPO, note: 'No registry cross-reference available to corroborate it.' }
  } else
    cas = unavailable(
      'No CAS registry number on file from a verified source.',
      rn.length ? `PubChem deposit field lists ${rn.join(', ')} (${pcs}); not adopted until verified against a registry.` : undefined,
    )

  // Preserve which form the catalog describes when the deposit has related names.
  if (pc?.MolecularFormula === p.molecularFormula && p.molecularFormula) {
    if (cid === 3085284) Object.assign(molecularFormula, { note: 'Nonathymulin is the zinc-free peptide with N-terminal pyroglutamate. The formula and mass exclude zinc.' })
    if (cid === 167312269) Object.assign(molecularFormula, { note: 'The reference is the free peptide. PubChem includes a TFA salt synonym, but the deposited structure contains no trifluoroacetate.' })
    if (cid === 16132341) Object.assign(molecularFormula, { note: 'Timbetasin is the full-length, N-acetylated 43-residue peptide. UniProt P62328 identifies the mature chain as residues 2–44.' })
  }

  const pubchemCid = cid && pc ? { value: cid, source: pcs } : cid ? { value: cid, source: REPO, note: 'PubChem did not return this CID.' } : unavailable('No PubChem compound record on file.')

  // UniProt and sequence
  let uniprotId: object | undefined
  let uniprotSeq: string | null = null
  if (p.uniprotId) {
    const u = (await getJson(`https://rest.uniprot.org/uniprotkb/${p.uniprotId}.json?fields=accession,sequence`)) as { primaryAccession: string; sequence: { value: string } } | null
    if (u) {
      uniprotId = { value: p.uniprotId, source: `uniprot:${p.uniprotId}` }
      uniprotSeq = u.sequence.value
    } else {
      uniprotId = { value: p.uniprotId, source: REPO, note: 'UniProt did not return this accession.' }
      flag('uniprotId', `${p.uniprotId} not found on UniProt`)
    }
  }
  let sequence: object
  if (seq) {
    const t = pc?.MolecularFormula ? matchTermini(seq, pc.MolecularFormula) : null
    const at = uniprotSeq ? uniprotSeq.indexOf(seq) : -1
    const uni = at >= 0 ? `uniprot:${p.uniprotId}` : null
    const annotation = seqAnnotation ? ` Catalog annotation: ${seqAnnotation}.` : ''
    if (cid === 3085284 && seq === 'EAKSQGGSN' && pc?.MolecularFormula === 'C33H54N12O15')
      sequence = {
        value: seq,
        source: pcs,
        modifications: { nTerm: 'pyroglutamate (pGlu)', cTerm: 'free acid (-OH)' },
        note: 'E denotes the cyclized N-terminal residue in this sequence.',
      }
    else if (t)
      sequence = {
        value: seq,
        modifications: { nTerm: t.nTerm, cTerm: t.cTerm },
        source: pcs,
        ...(uni ? { corroboratedBy: uni } : {}),
        note: `Residue composition and termini verified against the PubChem molecular formula.${annotation}`,
      }
    else if (uni)
      sequence = { value: seq, source: uni, note: `Residues ${at + 1}–${at + seq.length} of the UniProt sequence; terminal state not verified.${annotation}` }
    else sequence = { value: seq, source: REPO, note: `Not yet verified against a primary source.${annotation}` }
  } else if (p.slug === 'insulin') {
    sequence = unavailable('Human insulin has two chains. This field represents a single chain, so the A and B chains are described separately in the catalog.')
  } else
    sequence = unavailable(
      p.sequence ? 'The catalog sequence is not in plain one-letter notation (cyclic, non-standard or descriptive); not yet transcribed with modifications.' : 'No residue sequence on file from a primary source.',
    )

  // FDA approval: the catalog flag is kept; Drugs@FDA corroborates or conflicts.
  // fdaApproved in the catalog means an approved product is on the market, so
  // an application whose products are all Discontinued is approved-discontinued.
  type FdaApp = { application_number: string; products?: { marketing_status?: string }[] }
  let apps: string[] = []
  let marketed = false
  let fdaQuery = ''
  // Ingredient names in Drugs@FDA are plain ASCII; openFDA rejects other characters.
  for (const term of terms(p).filter((t) => /^[\x20-\x7E]+$/.test(t)).slice(0, 4)) {
    fdaQuery = `https://api.fda.gov/drug/drugsfda.json?search=products.active_ingredients.name:%22${encodeURIComponent(term.toUpperCase())}%22&limit=100`
    const r = (await getJson(fdaQuery)) as { results: FdaApp[] } | null
    const hits = (r?.results ?? []).filter((x) => /^A?NDA\d+$|^BLA\d+$/.test(x.application_number))
    if (hits.length) {
      apps = [...new Set(hits.map((x) => x.application_number))].sort()
      marketed = hits.some((x) => (x.products ?? []).some((pr) => pr.marketing_status !== 'Discontinued'))
      break
    }
  }
  // Every mismatch is a conflict for review: a phrase match can hit another
  // ingredient (e.g. GLUTATHIONE in GLUTATHIONE DISULFIDE) or miss a name
  // Drugs@FDA spells differently (hMG as MENOTROPINS).
  const dated = { asOf: TODAY, reviewBy: addDays(TODAY, 365) }
  const found = !apps.length ? 'not-approved' : marketed ? 'fda-approved' : 'approved-discontinued'
  const catalog = p.fdaApproved ? 'fda-approved' : found === 'approved-discontinued' ? 'approved-discontinued' : 'not-approved'
  let approvalStatus: object
  if (catalog === found)
    approvalStatus = {
      value: found,
      ...(apps.length ? { applications: apps } : {}),
      ...dated,
      source: fdaQuery,
      ...(found === 'not-approved' ? { note: 'Drugs@FDA (openFDA) returned no application for this active ingredient.' } : {}),
      ...(found === 'approved-discontinued' ? { note: 'Drugs@FDA lists every product under these applications as Discontinued.' } : {}),
    }
  else {
    approvalStatus = { value: catalog, ...dated, source: REPO, conflict: { value: apps.length ? `${found}: ${apps.join(', ')}` : 'no application found', source: fdaQuery } }
    flag('approvalStatus', `catalog says ${catalog}; Drugs@FDA query gives ${found}${apps.length ? ` (${apps.join(', ')})` : ''}`)
  }

  const reg = regulatoryFor(p.slug)
  const compoundingStatus = reg
    ? { value: reg.status, detail: reg.detail, ...(reg.since ? { since: reg.since } : {}), asOf: REGULATORY_REVIEWED, reviewBy: addDays(REGULATORY_REVIEWED, 60), source: reg.source.url }
    : unavailable('No 503A compounding review on file.')

  // Trials: ClinicalTrials.gov by intervention, filtered to the compound.
  const ts = terms(p)
  // Use exact names where broad terms also match unrelated interventions.
  const exactNames: Record<string, string[]> = {
    insulin: ['human insulin', 'insulin human', 'regular human insulin', 'human regular insulin', 'recombinant human insulin', 'regular insulin', 'humulin r'],
    epo: ['erythropoietin', 'epoetin alfa', 'epogen', 'procrit', 'recombinant human erythropoietin'],
    glucagon: ['glucagon', 'glucagen', 'baqsimi', 'gvoke'],
    gonadorelin: ['gonadorelin', 'gonadorelin acetate', 'gonadorelin hydrochloride', 'factrel'],
  }
  const names = exactNames[p.slug]
  const intervention: Record<string, string> = names
    ? { 'query.term': names.map(name => 'AREA[InterventionName]COVERAGE[FullMatch]"' + name + '"').join(' OR ') }
    : { 'query.intr': ts.map(quote).join(' OR ') }
  const ctQuery =
    'https://clinicaltrials.gov/api/v2/studies?' +
    new URLSearchParams({ ...intervention, fields: 'NCTId,BriefTitle,Phase,OverallStatus,Condition,InterventionName', pageSize: '1000', countTotal: 'true' })
  type Study = { protocolSection: Record<string, Record<string, unknown>> }
  const studies: Study[] = []
  for (let token: string | undefined, page = 0; page < 20; page++) {
    const ct = (await getJson(token ? `${ctQuery}&pageToken=${encodeURIComponent(token)}` : ctQuery)) as { studies?: Study[]; nextPageToken?: string }
    studies.push(...(ct.studies ?? []))
    token = ct.nextPageToken
    if (!token) break
  }
  const res = ts.map(wordRe)
  const unique = new Map(studies.map(s => [s.protocolSection.identificationModule.nctId, s]))
  const matched = names ? [...unique.values()] : [...unique.values()].filter((s) =>
    ((s.protocolSection.armsInterventionsModule?.interventions as { name?: string }[] | undefined) ?? []).some((i) => res.some((r) => r.test((i.name ?? '').toLowerCase()))),
  )
  const trialItems = matched
    .map((s) => {
      const ps = s.protocolSection
      return {
        nctId: ps.identificationModule.nctId as string,
        title: (ps.identificationModule.briefTitle as string) ?? '',
        phases: ((ps.designModule?.phases as string[] | undefined) ?? ['NA']).length ? ((ps.designModule?.phases as string[] | undefined) ?? ['NA']) : ['NA'],
        status: ps.statusModule.overallStatus as string,
        conditions: ((ps.conditionsModule?.conditions as string[] | undefined) ?? []).filter(Boolean),
        retrieved: TODAY,
      }
    })
    .sort((a, b) => Math.max(...b.phases.map((x) => PHASE_RANK[x] ?? 0)) - Math.max(...a.phases.map((x) => PHASE_RANK[x] ?? 0)) || b.nctId.localeCompare(a.nctId))
    .slice(0, 25)

  // Literature: PubMed Best Match.
  const pmTerm = ts.map((t) => `"${t}"[tiab]`).join(' OR ')
  const pmQuery = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?' + new URLSearchParams({ db: 'pubmed', term: pmTerm, sort: 'relevance', retmax: '40', retmode: 'json' })
  const selected = reviewedPmids(p.slug)
  const es = selected ? { idlist: selected, count: String(selected.length) } : ((await getJson(pmQuery)) as { esearchresult: { count: string; idlist: string[] } }).esearchresult
  let lit: { pmid: string; title: string; year: string; journal: string; retrieved: string }[] = []
  if (es.idlist.length) {
    const sum = ((await getJson('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?' + new URLSearchParams({ db: 'pubmed', id: es.idlist.join(','), retmode: 'json' }))) as {
      result: Record<string, { title?: string; pubdate?: string; sortpubdate?: string; fulljournalname?: string; booktitle?: string }>
    }).result
    lit = es.idlist
      .map((id) => {
        const r = sum[id] ?? {}
        const year = (r.pubdate ?? '').slice(0, 4).match(/^\d{4}$/)?.[0] ?? (r.sortpubdate ?? '').slice(0, 4)
        return { pmid: id, title: (r.title ?? '').trim(), year, journal: (r.fulljournalname || r.booktitle || '').trim(), retrieved: TODAY }
      })
      .filter((a) => matchesCompound(p.slug, a.pmid) && a.title && /^\d{4}$/.test(a.year) && a.journal)
  }

  return {
    slug: p.slug,
    name: p.name,
    lastVerified: TODAY,
    molecularFormula,
    molecularWeight,
    cas,
    pubchemCid,
    ...(uniprotId ? { uniprotId } : {}),
    sequence,
    approvalStatus,
    compoundingStatus,
    trials: {
      query: ctQuery,
      retrieved: TODAY,
      matched: matched.length,
      selection: names ? 'Exact intervention name or listed brand or salt, highest phase first and then descending NCT ID, capped at 25.' : 'Interventions filtered to the compound; highest phase first, then most recently registered; capped at 25.',
      items: trialItems,
    },
    pmids: {
      query: selected
        ? 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=' + selected.join(',')
        : pmQuery,
      retrieved: TODAY,
      total: Number(es.count),
      selection: selected
        ? 'Selected PubMed records checked for compound identity against the abstracts.'
        : 'PubMed Best Match order; capped at 40. Compound-level only: not yet attached to specific claims.',
      items: lit,
    },
  }
}

// ── Run ──────────────────────────────────────────────────────────────────────
mkdirSync(OUT, { recursive: true })
const only = typeof args.only === 'string' ? new Set(args.only.split(',')) : null
let written = 0
for (const p of PEPTIDES) {
  if (only && !only.has(p.slug)) continue
  const file = path.join(OUT, `${p.slug}.json`)
  if (existsSync(file) && !args.force) continue
  const record = await build(p)
  writeFileSync(file, JSON.stringify(record, null, 2) + '\n')
  written++
  process.stderr.write(`seeded ${p.slug}\n`)
}

// Regenerate the import index from what is on disk.
const slugs = readdirSync(OUT)
  .filter((f) => f.endsWith('.json') && f !== 'stale-baseline.json')
  .map((f) => f.slice(0, -5))
  .sort()
const ident = (s: string) => `c_${s.replace(/[^a-z0-9]/g, '_')}`
writeFileSync(
  path.join(SRC, 'lib', 'compound-index.generated.ts'),
  [
    '// GENERATED by scripts/seed-compounds.ts from data/compounds/*.json. Do not edit.',
    '',
    ...slugs.map((s) => `import ${ident(s)} from '../../data/compounds/${s}.json'`),
    '',
    'export const RAW_COMPOUND_RECORDS: Record<string, unknown> = {',
    ...slugs.map((s) => `  '${s}': ${ident(s)},`),
    '}',
    '',
  ].join('\n'),
)

console.log(JSON.stringify({ written, records: slugs.length, flags }, null, 2))
