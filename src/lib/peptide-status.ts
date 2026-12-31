// U.S. peptide compounding, board, and pharmacy-shipping tracker.
//
// Informational snapshot for the /status dashboard. Federal entries follow the
// same distinctions as lib/regulatory-503a.ts: an HHS enforcement policy is not
// FDA approval, a proposed rule is not a final one, Category 1 is not a final bulks-list rule, and shortage resolution
// restores copy restrictions. State rows are licensing and board postures, not
// legal advice. Citation URLs point at the issuing agency or a placeholder
// marked for independent verification.

export const STATUS_VERIFIED = '2026-12-31'
export const STATUS_VERIFIED_LABEL = 'Dec 2026'

export type StatusTone = 'permitted' | 'conditional' | 'restricted' | 'unverified'

export type FederalPathway =
  | 'fda-approved'
  | 'hhs-policy'
  | 'category-1'
  | 'category-2'
  | 'proposed-exclusion'
  | 'shortage-ended'
  | 'ineligible'
  | 'ruo'

export type BoardPosture =
  | 'baseline-federal'
  | 'strict-nonresident-sterile'
  | 'active-board-restriction'

export type DirectoryFilter =
  | 'all'
  | 'fda-approved'
  | 'hhs-policy'
  | 'category-1'
  | 'restricted'

export type ChangelogScope = 'federal' | 'state-board' | 'carrier'

export interface SourceRef {
  label: string
  url: string
}

export interface PeptideRule {
  id: string
  name: string
  form: string
  salt: string
  route: string
  displayLabel: string
  federalStatus: FederalPathway
  federalLabel: string
  allowedFormRoute: string
  eligible503A: boolean
  eligible503B: boolean
  patientSpecificRx: boolean
  caveat: string
  shipping: {
    coldChain: string
    carriers: string
  }
  source: SourceRef & { effectiveDate: string; reason: string }
  lastUpdated: string
  directoryTags: DirectoryFilter[]
}

export interface BoardAction {
  date: string
  title: string
  detail: string
}

export interface StatePeptideOverride {
  tone: StatusTone
  badge: string
  where: string
  who?: string
  how?: string
  why: string
}

export interface StateRule {
  code: string
  name: string
  posture: BoardPosture
  nonresidentPharmacyLicense: boolean
  nonresidentSterilePermit: boolean
  telehealthNotes: string
  licensingNotes: string[]
  boardActions: BoardAction[]
  peptideOverrides?: Record<string, StatePeptideOverride>
}

export interface ChangelogEvent {
  id: string
  date: string
  scope: ChangelogScope
  title: string
  summary: string
  states?: string[]
  peptides?: string[]
  source: SourceRef
}

export interface Verdict {
  peptide: PeptideRule
  state: StateRule
  tone: StatusTone
  badge: string
  what: string
  where: string
  who: string
  how: string
  why: string
  source: PeptideRule['source']
}

export const TONE_LABEL: Record<StatusTone, string> = {
  permitted: 'Permitted / Approved',
  conditional: 'Enforcement Discretion / Conditional',
  restricted: 'Restricted / Prohibited',
  unverified: 'Unverified / RUO',
}

export const POSTURE_LABEL: Record<BoardPosture, string> = {
  'baseline-federal': 'Baseline Federal',
  'strict-nonresident-sterile': 'Strict Nonresident Sterile Permit Required',
  'active-board-restriction': 'Active Board Restriction / Warning',
}

export const FEDERAL_LABEL: Record<FederalPathway, string> = {
  'fda-approved': 'FDA Approved',
  'hhs-policy': 'HHS 503A Policy',
  'category-1': 'Category 1',
  'category-2': 'Category 2',
  'proposed-exclusion': 'Proposed Off List',
  'shortage-ended': 'Shortage Ended',
  ineligible: 'Ineligible',
  ruo: 'RUO / Unapproved',
}

// HHS's own PDFs refuse automated requests. The substances and conditions follow
// McDermott's analysis of the final policy; the routes are those of the October
// 2026 Appendix B and still need checking against the final text.
const HHS_FINAL: SourceRef = {
  label: 'McDermott Will & Schulte — Final HHS peptide policy',
  url: 'https://www.mcdermottlaw.com/insights/hhs-finalizes-enforcement-discretion-policy-for-503a-peptide-compounding-by-pharmacies/',
}

const HHS_APPENDIX_B: SourceRef = {
  label: 'HHS — October 2026 interim policy, Appendix B',
  url: 'https://www.hhs.gov/sites/default/files/hhs-503a-peptide-enforcement-discretion-policy-appendix-b.pdf',
}

const FDA_PROPOSED_RULE: SourceRef = {
  label: 'FDA — Proposed 503A bulks list rule',
  url: 'https://www.federalregister.gov/documents/2026/12/15/2026-25439/amendments-to-the-final-rule-regarding-the-list-of-bulk-drug-substances-that-can-be-used-to-compound',
}

const FDA_CAT1: SourceRef = {
  label: 'FDA — 503A nomination categories',
  url: 'https://www.fda.gov/media/94155/download',
}

const FDA_GLP1: SourceRef = {
  label: 'FDA — Compounding policies as GLP-1 supply stabilizes',
  url: 'https://www.fda.gov/drugs/drug-alerts-and-statements/fda-clarifies-policies-compounders-national-glp-1-supply-begins-stabilize',
}

const FDA_EGRIFTA: SourceRef = {
  label: 'FDA — Egrifta approval',
  url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=022505',
}

const FDA_RUO: SourceRef = {
  label: 'FDA — Unapproved GLP-1 and research-use products (placeholder index)',
  url: 'https://www.fda.gov/drugs/human-drug-compounding',
}

const COLD_LYO =
  'Most lyophilized vials ship insulated with gel packs. Confirm the pharmacy’s beyond-use dating and excursion policy before the carton leaves the facility.'
const COLD_STERILE =
  'Sterile injectables typically require 2–8 °C cold-chain. Dry ice is a pharmacy/carrier arrangement, not a consumer packing instruction.'
const CARRIER_RX =
  'USPS, UPS, and FedEx accept pharmacy Rx parcels under each carrier’s hazardous-materials and adult-signature rules. The shipping pharmacy remains responsible for the label, chain of custody, and destination-state license.'

function hhsPeptide(
  partial: Pick<PeptideRule, 'id' | 'name' | 'form' | 'salt' | 'route' | 'displayLabel' | 'allowedFormRoute' | 'caveat'>,
): PeptideRule {
  return {
    ...partial,
    federalStatus: 'hhs-policy',
    federalLabel: 'HHS 503A Policy',
    eligible503A: true,
    eligible503B: false,
    patientSpecificRx: true,
    shipping: { coldChain: COLD_LYO, carriers: CARRIER_RX },
    source: {
      ...HHS_FINAL,
      effectiveDate: '2026-12-23',
      reason:
        'The final HHS policy covers this form when a state-licensed pharmacy meets its conditions. It is not FDA approval and does not add the substance to the 503A bulks list. The route shown is from the October 2026 Appendix B; check the current HHS policy for route limits.',
    },
    lastUpdated: '2026-12-23',
    directoryTags: ['hhs-policy'],
  }
}

function proposedOffList(
  partial: Pick<PeptideRule, 'id' | 'name' | 'form' | 'route'> & { substances: string; vote: string; note?: string },
): PeptideRule {
  const { substances, vote, note, ...rest } = partial
  return {
    ...rest,
    salt: partial.form,
    displayLabel: `${partial.name} (Compounded)`,
    federalStatus: 'proposed-exclusion',
    federalLabel: 'Proposed Off List',
    allowedFormRoute: `FDA proposes not to include ${substances} on the 503A bulks list. It is not on the list today.`,
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: false,
    caveat: `This is a proposed rule, not a final one. Comments close February 16, 2027.${note ? ` ${note}` : ''}`,
    shipping: { coldChain: COLD_LYO, carriers: CARRIER_RX },
    source: {
      ...FDA_PROPOSED_RULE,
      effectiveDate: '2026-12-15',
      reason: `FDA’s advisory committee voted against inclusion on ${vote}, and FDA proposed the same outcome on December 15, 2026. The final HHS enforcement policy does not cover this substance.`,
    },
    lastUpdated: '2026-12-15',
    directoryTags: ['restricted'],
  }
}

export const PEPTIDE_RULES: PeptideRule[] = [
  hhsPeptide({
    id: 'bpc-157-acetate',
    name: 'BPC-157',
    form: 'Acetate',
    salt: 'Acetate',
    route: 'SubQ / Oral',
    displayLabel: 'BPC-157 (Acetate - SubQ/Oral)',
    allowedFormRoute: 'BPC-157 acetate under the final HHS 503A conditions. Route tracked from the October 2026 appendix: subcutaneous or oral.',
    caveat: 'HHS discretion covers the acetate form only. Other salts, research-chemical vials, and 503B office-stock are outside the policy.',
  }),
  hhsPeptide({
    id: 'tb-500-acetate',
    name: 'TB-500',
    form: 'Acetate',
    salt: 'Acetate',
    route: 'SubQ',
    displayLabel: 'TB-500 (Acetate - SubQ)',
    allowedFormRoute: 'TB-500 acetate under the final HHS 503A conditions. Route tracked from the October 2026 appendix: subcutaneous.',
    caveat: 'TB-500 is not an FDA-approved drug. Discretion is limited to the named acetate form and 503A patient-specific compounding.',
  }),
  hhsPeptide({
    id: 'semax-free-base',
    name: 'Semax',
    form: 'Free base',
    salt: 'Free base',
    route: 'Intranasal',
    displayLabel: 'Semax (Free Base - Intranasal)',
    allowedFormRoute: 'Semax free base under the final HHS 503A conditions. Route tracked from the October 2026 appendix: intranasal.',
    caveat: 'The policy covers the free base, not its salts. An analysis of the final policy notes that its syringe-only device rule is hard to square with intranasal use.',
  }),
  hhsPeptide({
    id: 'mots-c-acetate',
    name: 'MOTS-c',
    form: 'Acetate',
    salt: 'Acetate',
    route: 'SubQ',
    displayLabel: 'MOTS-c (Acetate - SubQ)',
    allowedFormRoute: 'MOTS-c acetate under the final HHS 503A conditions. Route tracked from the October 2026 appendix: subcutaneous.',
    caveat: 'MOTS-c remains unapproved. 503A compounding still needs a patient-specific prescription and a licensed pharmacy.',
  }),
  hhsPeptide({
    id: 'kpv-acetate',
    name: 'KPV',
    form: 'Acetate',
    salt: 'Acetate',
    route: 'Topical / Oral',
    displayLabel: 'KPV (Acetate - Topical/Oral)',
    allowedFormRoute: 'KPV acetate under the final HHS 503A conditions. Route tracked from the October 2026 appendix: topical or oral.',
    caveat: 'Injectable KPV is outside the named topical/oral routes in this tracker snapshot.',
  }),
  hhsPeptide({
    id: 'epitalon-acetate',
    name: 'Epitalon',
    form: 'Acetate',
    salt: 'Acetate',
    route: 'SubQ',
    displayLabel: 'Epitalon (Acetate - SubQ)',
    allowedFormRoute: 'Epitalon acetate under the final HHS 503A conditions. Route tracked from the October 2026 appendix: subcutaneous.',
    caveat: 'Epitalon is unapproved. The HHS listing does not authorize research-chemical sales labeled for human use.',
  }),
  {
    id: 'ghk-cu-topical',
    name: 'GHK-Cu',
    form: 'Copper complex',
    salt: 'Copper complex',
    route: 'Topical',
    displayLabel: 'GHK-Cu (Topical)',
    federalStatus: 'category-1',
    federalLabel: 'Category 1',
    allowedFormRoute: 'FDA lists GHK-Cu in 503A Category 1 for non-injectable routes only.',
    eligible503A: true,
    eligible503B: false,
    patientSpecificRx: true,
    caveat: 'Category 1 means FDA is still evaluating the nomination. It is not a final bulks-list inclusion.',
    shipping: { coldChain: 'Topical preparations usually ship ambient or cool; follow the pharmacy’s labeled storage.', carriers: CARRIER_RX },
    source: {
      ...FDA_CAT1,
      effectiveDate: '2026-05-14',
      reason: 'FDA’s 503A category list places GHK-Cu in Category 1 for non-injectable use. The injectable nomination was withdrawn.',
    },
    lastUpdated: '2026-05-14',
    directoryTags: ['category-1'],
  },
  {
    id: 'ghk-cu-injectable',
    name: 'GHK-Cu',
    form: 'Copper complex',
    salt: 'Copper complex',
    route: 'Injectable',
    displayLabel: 'GHK-Cu (Injectable)',
    federalStatus: 'ineligible',
    federalLabel: 'Restricted route',
    allowedFormRoute: 'Injectable GHK-Cu is outside the Category 1 non-injectable listing.',
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: true,
    caveat: 'The withdrawn injectable nomination leaves no current 503A Category 1 path for injection.',
    shipping: { coldChain: COLD_STERILE, carriers: CARRIER_RX },
    source: {
      ...FDA_CAT1,
      effectiveDate: '2026-05-14',
      reason: 'FDA lists GHK-Cu for non-injectable routes. Injectable use is not covered by that Category 1 entry.',
    },
    lastUpdated: '2026-05-14',
    directoryTags: ['restricted'],
  },
  proposedOffList({ id: 'ipamorelin-compounded', name: 'Ipamorelin', form: 'Free base / acetate', route: 'Any', substances: 'ipamorelin (free base) or ipamorelin acetate', vote: 'October 29, 2024' }),
  proposedOffList({ id: 'cjc-1295-compounded', name: 'CJC-1295', form: 'All reviewed forms, with and without DAC', route: 'Any', substances: 'any of the five CJC-1295 forms it reviewed, with or without DAC,', vote: 'December 4, 2024' }),
  proposedOffList({ id: 'aod-9604-compounded', name: 'AOD-9604', form: 'Free base / acetate', route: 'Any', substances: 'AOD-9604 (free base) or AOD-9604 acetate', vote: 'December 4, 2024' }),
  proposedOffList({ id: 'thymosin-alpha-1-compounded', name: 'Thymosin alpha-1', form: 'Free base / acetate', route: 'Any', substances: 'thymosin alpha-1 (free base) or thymosin alpha-1 acetate', vote: 'December 4, 2024' }),
  proposedOffList({ id: 'kisspeptin-10-compounded', name: 'Kisspeptin-10', form: 'Kisspeptin-10', route: 'Any', substances: 'kisspeptin-10', vote: 'October 29, 2024' }),
  proposedOffList({ id: 'mk-677-compounded', name: 'MK-677 (ibutamoren)', form: 'Mesylate', route: 'Oral', substances: 'ibutamoren mesylate', vote: 'October 29, 2024', note: 'MK-677 is a small molecule, not a peptide.' }),
  {
    id: 'semaglutide-approved',
    name: 'Semaglutide',
    form: 'Approved injection / oral',
    salt: 'Base (approved products)',
    route: 'SubQ / Oral',
    displayLabel: 'Semaglutide (Approved)',
    federalStatus: 'fda-approved',
    federalLabel: 'FDA Approved',
    allowedFormRoute: 'FDA-approved semaglutide products (Ozempic, Wegovy, Rybelsus) dispensed as labeled.',
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: true,
    caveat: 'Approved-product dispensing is a pharmacy practice question, distinct from compounding a copy.',
    shipping: { coldChain: COLD_STERILE, carriers: CARRIER_RX },
    source: {
      ...FDA_GLP1,
      effectiveDate: '2025-02-21',
      reason: 'Semaglutide is an FDA-approved drug. Shortage resolution does not affect lawful dispensing of the approved product.',
    },
    lastUpdated: '2025-02-21',
    directoryTags: ['fda-approved'],
  },
  {
    id: 'semaglutide-compounded',
    name: 'Semaglutide',
    form: 'Compounded copy',
    salt: 'Varies',
    route: 'SubQ',
    displayLabel: 'Semaglutide (Compounded)',
    federalStatus: 'shortage-ended',
    federalLabel: 'Shortage Ended',
    allowedFormRoute: 'Essentially copies of commercially available semaglutide injection are restricted now that the shortage is resolved.',
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: true,
    caveat: 'A salt or excipient change does not automatically make a compounded product different from the approved drug.',
    shipping: { coldChain: COLD_STERILE, carriers: CARRIER_RX },
    source: {
      ...FDA_GLP1,
      effectiveDate: '2025-02-21',
      reason: 'FDA resolved the semaglutide injection shortage. Section 503A restricts regular or inordinate compounding of essentially identical copies.',
    },
    lastUpdated: '2025-02-21',
    directoryTags: ['restricted'],
  },
  {
    id: 'tirzepatide-approved',
    name: 'Tirzepatide',
    form: 'Approved injection',
    salt: 'Base (approved products)',
    route: 'SubQ',
    displayLabel: 'Tirzepatide (Approved)',
    federalStatus: 'fda-approved',
    federalLabel: 'FDA Approved',
    allowedFormRoute: 'FDA-approved tirzepatide products (Mounjaro, Zepbound) dispensed as labeled.',
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: true,
    caveat: 'Approved-product shortage status can change; check the current FDA shortage list before relying on a snapshot.',
    shipping: { coldChain: COLD_STERILE, carriers: CARRIER_RX },
    source: {
      ...FDA_GLP1,
      effectiveDate: '2024-12-19',
      reason: 'Tirzepatide is an FDA-approved drug. Dispensing the approved product is distinct from compounding a copy.',
    },
    lastUpdated: '2024-12-19',
    directoryTags: ['fda-approved'],
  },
  {
    id: 'tirzepatide-compounded',
    name: 'Tirzepatide',
    form: 'Compounded copy',
    salt: 'Varies',
    route: 'SubQ',
    displayLabel: 'Tirzepatide (Compounded)',
    federalStatus: 'shortage-ended',
    federalLabel: 'Shortage Ended',
    allowedFormRoute: 'Essentially copies of commercially available tirzepatide injection are restricted now that the shortage is resolved.',
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: true,
    caveat: 'Compounded tirzepatide copies lost the shortage-era enforcement discretion when FDA declared the shortage resolved.',
    shipping: { coldChain: COLD_STERILE, carriers: CARRIER_RX },
    source: {
      ...FDA_GLP1,
      effectiveDate: '2024-12-19',
      reason: 'FDA resolved the tirzepatide injection shortage. Copy restrictions under 503A and 503B apply again.',
    },
    lastUpdated: '2024-12-19',
    directoryTags: ['restricted'],
  },
  {
    id: 'tesamorelin',
    name: 'Tesamorelin',
    form: 'Approved injection',
    salt: 'Acetate (Egrifta)',
    route: 'SubQ',
    displayLabel: 'Tesamorelin',
    federalStatus: 'fda-approved',
    federalLabel: 'FDA Approved',
    allowedFormRoute: 'Tesamorelin is approved as Egrifta for HIV-associated lipodystrophy.',
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: true,
    caveat: 'The compounding question does not arise in the same way for an approved product with a current label.',
    shipping: { coldChain: COLD_STERILE, carriers: CARRIER_RX },
    source: {
      ...FDA_EGRIFTA,
      effectiveDate: '2010-11-10',
      reason: 'FDA approved tesamorelin (Egrifta) in 2010. Use outside the labeled indication is a prescribing question, not a bulks-list question.',
    },
    lastUpdated: '2010-11-10',
    directoryTags: ['fda-approved'],
  },
  {
    id: 'ruo-research-vial',
    name: 'RUO peptide vial',
    form: 'Research chemical',
    salt: 'Unspecified',
    route: 'Unlabeled / any',
    displayLabel: 'RUO vial labeled for human use',
    federalStatus: 'ruo',
    federalLabel: 'RUO / Unapproved',
    allowedFormRoute: 'Research Use Only peptides labeled or intended for human use are unapproved drugs under federal law.',
    eligible503A: false,
    eligible503B: false,
    patientSpecificRx: false,
    caveat: 'An RUO legend does not convert an unapproved drug into a lawful compounded prescription product.',
    shipping: {
      coldChain: 'Research-chemical shippers often use gel packs; that packaging does not create a pharmacy license or a lawful Rx pathway.',
      carriers: 'Carrier acceptance of a parcel is not FDA or board authorization to ship an unapproved drug for human use.',
    },
    source: {
      ...FDA_RUO,
      effectiveDate: '2026-01-01',
      reason: 'FDA treats products intended for human use as drugs regardless of an RUO label. Warning letters in 2026 restated that position for peptide sellers.',
    },
    lastUpdated: '2026-06-15',
    directoryTags: ['restricted'],
  },
]

const US_STATES: { code: string; name: string }[] = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

const STRICT_STERILE = new Set(['CA', 'NY', 'MA', 'NJ', 'WA', 'NC', 'IL', 'TX', 'FL'])

function baselineState(code: string, name: string): StateRule {
  const sterile = STRICT_STERILE.has(code)
  return {
    code,
    name,
    posture: sterile ? 'strict-nonresident-sterile' : 'baseline-federal',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: sterile,
    telehealthNotes: `${name} generally requires the prescriber to hold a license or registration recognized by the state medical or osteopathic board before issuing a patient-specific prescription for shipment into ${code}.`,
    licensingNotes: [
      `A nonresident pharmacy license or registration is typically required before shipping prescription drugs into ${name}.`,
      sterile
        ? `${name} is tracked as requiring a separate nonresident sterile-compounding permit for sterile preparations.`
        : `${name} is tracked on the federal baseline: confirm whether a sterile permit is separate from the nonresident pharmacy license.`,
      'Patient-specific 503A compounding still requires a valid prescription and a pharmacy licensed for the destination state.',
    ],
    boardActions: [],
  }
}

const KEY_STATES: Record<string, Partial<StateRule> & Pick<StateRule, 'code'>> = {
  CA: {
    code: 'CA',
    posture: 'strict-nonresident-sterile',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: true,
    telehealthNotes:
      'California requires the prescriber to be licensed in California (or otherwise authorized under California telehealth rules) before a pharmacy ships a patient-specific prescription into the state.',
    licensingNotes: [
      'California Board of Pharmacy requires a nonresident pharmacy license for out-of-state pharmacies shipping into California.',
      'A separate nonresident sterile compounding license is tracked for sterile preparations shipped into California.',
      'Sterile compounding shipped without the sterile license is treated as a board-licensing defect even when the federal pathway is otherwise available.',
    ],
    boardActions: [
      {
        date: '2026-03-01',
        title: 'Nonresident sterile compounding license remains a shipping prerequisite',
        detail:
          'California continues to treat out-of-state sterile compounding as a separately licensed activity. Confirm the current Board of Pharmacy license roster before shipping.',
      },
    ],
  },
  TX: {
    code: 'TX',
    posture: 'strict-nonresident-sterile',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: true,
    telehealthNotes:
      'Texas telehealth prescribing for a Texas patient generally requires a Texas license or a recognized interstate compact privilege, plus a valid practitioner-patient relationship.',
    licensingNotes: [
      'Texas State Board of Pharmacy requires a nonresident pharmacy license (Class E or successor) to ship prescriptions into Texas.',
      'Sterile compounding into Texas is tracked as requiring sterile authorization in addition to the nonresident pharmacy license.',
      '503A pharmacies must keep the Texas license current; a federal HHS listing does not replace TSBP licensure.',
    ],
    boardActions: [
      {
        date: '2026-04-12',
        title: 'Nonresident sterile shipments remain license-gated',
        detail:
          'Texas continues to inspect and license nonresident pharmacies that ship sterile compounds. Verify the current TSBP license class before the first shipment.',
      },
    ],
  },
  FL: {
    code: 'FL',
    posture: 'strict-nonresident-sterile',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: true,
    telehealthNotes:
      'Florida Statute § 456.47 requires out-of-state telehealth providers to register with the applicable Florida board before treating Florida patients, with limited exceptions.',
    licensingNotes: [
      'Florida requires a nonresident pharmacy permit before shipping prescriptions into Florida.',
      'Sterile compounding shipped into Florida is tracked as requiring sterile compounding authorization.',
      'A telehealth registration under § 456.47 does not itself authorize a pharmacy to ship; the pharmacy still needs its Florida permit.',
    ],
    boardActions: [
      {
        date: '2026-02-18',
        title: '§ 456.47 telehealth registration remains in force',
        detail:
          'Out-of-state telehealth prescribers treating Florida patients are tracked against § 456.47 registration. Confirm the current board registration lookup before relying on a remote visit.',
      },
    ],
  },
  NY: {
    code: 'NY',
    posture: 'strict-nonresident-sterile',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: true,
    telehealthNotes:
      'New York generally requires the prescriber to be licensed in New York to treat a New York patient, including many telehealth encounters.',
    licensingNotes: [
      'New York requires nonresident pharmacy registration before shipping prescriptions into the state.',
      'Sterile compounding is tracked as a separately scrutinized activity for out-of-state pharmacies.',
      'Office-use 503B distribution follows a different New York registration path than patient-specific 503A shipments.',
    ],
    boardActions: [
      {
        date: '2026-05-06',
        title: 'Nonresident registration remains mandatory for Rx shipment',
        detail:
          'New York continues to require out-of-state pharmacies to register before shipping. Confirm sterile-compounding disclosures on the current registration form.',
      },
    ],
  },
  KY: {
    code: 'KY',
    posture: 'active-board-restriction',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: true,
    telehealthNotes:
      'Kentucky requires an appropriate Kentucky license or registration for the prescriber. A remote visit does not waive Board of Pharmacy shipping rules.',
    licensingNotes: [
      'Kentucky requires a nonresident pharmacy permit to ship prescriptions into the Commonwealth.',
      'Sterile compounding into Kentucky is tracked as requiring sterile authorization.',
      'November 2026 Board of Pharmacy action restricts HHS-policy peptides even where the federal HHS policy would otherwise apply.',
    ],
    boardActions: [
      {
        date: '2026-11-12',
        title: 'Board of Pharmacy restriction on HHS-policy peptides',
        detail:
          'Kentucky’s November 2026 board update is tracked as restricting compounding and shipment of the six HHS-policy peptides into Kentucky pending further board action. Verify the current board notice before relying on this snapshot.',
      },
    ],
    peptideOverrides: Object.fromEntries(
      ['bpc-157-acetate', 'tb-500-acetate', 'semax-free-base', 'mots-c-acetate', 'kpv-acetate', 'epitalon-acetate'].map(
        (id) => [
          id,
          {
            tone: 'restricted' as const,
            badge: 'State Board Restricted',
            where:
              'Kentucky Board of Pharmacy’s November 2026 update is tracked as restricting these HHS-policy peptides. A nonresident pharmacy permit and sterile authorization still apply to any other Rx shipment.',
            why: 'State board restriction dated 2026-11-12 overrides the federal HHS pathway for Kentucky destinations in this tracker.',
          },
        ],
      ),
    ),
  },
  AL: {
    code: 'AL',
    posture: 'active-board-restriction',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: false,
    telehealthNotes:
      'Alabama requires the prescriber to hold Alabama authority. The 2026 medical-board RUO warning is aimed at products offered for human use outside a licensed pharmacy pathway.',
    licensingNotes: [
      'Alabama requires a nonresident pharmacy license to ship prescriptions into Alabama.',
      'Confirm whether sterile compounding needs a separate Alabama authorization before the first sterile shipment.',
      'The 2026 Alabama medical board RUO warning treats research-chemical peptides labeled for human use as unapproved drugs.',
    ],
    boardActions: [
      {
        date: '2026-08-20',
        title: 'Medical board RUO warning',
        detail:
          'Alabama’s 2026 medical board warning is tracked as cautioning licensees against RUO peptides represented for human use. Licensed 503A compounding with a patient-specific prescription remains a separate pathway; verify the current board statement.',
      },
    ],
    peptideOverrides: {
      'ruo-research-vial': {
        tone: 'restricted',
        badge: 'State Board Restricted',
        where:
          'Alabama’s 2026 medical board RUO warning is tracked as restricting research-chemical peptides represented for human use.',
        why: 'State medical-board warning dated 2026-08-20, layered on the federal unapproved-drug rule for RUO products intended for human use.',
      },
    },
  },
  OH: {
    code: 'OH',
    posture: 'baseline-federal',
    nonresidentPharmacyLicense: true,
    nonresidentSterilePermit: true,
    telehealthNotes:
      'Ohio generally requires the prescriber to hold Ohio authority or a recognized compact privilege. Telehealth rules do not replace State of Ohio Board of Pharmacy licensing.',
    licensingNotes: [
      'Ohio requires a nonresident terminal distributor / pharmacy license before shipping prescriptions into Ohio.',
      'Sterile compounding into Ohio is tracked as requiring sterile authorization on the nonresident license.',
      'Ohio is otherwise on the federal baseline: HHS-policy peptides remain conditional 503A products when form, route, and prescription requirements are met.',
    ],
    boardActions: [
      {
        date: '2026-07-09',
        title: 'Nonresident sterile authorization confirmed as a shipping check',
        detail:
          'Ohio is tracked as requiring sterile authorization for out-of-state sterile compounds. No Ohio board restriction on the HHS-policy peptides is recorded in this December 2026 snapshot.',
      },
    ],
  },
}

export const STATE_RULES: StateRule[] = US_STATES.map(({ code, name }) => {
  const base = baselineState(code, name)
  const extra = KEY_STATES[code]
  return extra ? { ...base, ...extra, name } : base
})

export const CHANGELOG: ChangelogEvent[] = [
  {
    id: 'hhs-final-dec-2026',
    date: '2026-12-23',
    scope: 'federal',
    title: 'HHS finalizes its enforcement policy for six peptides',
    summary:
      'The final policy keeps the six peptides from October but covers state-licensed pharmacies only, not physicians or federal facilities. It adds sourcing, reporting and labeling conditions, and excludes material labeled “research use only”. It can be revisited at any time and is not FDA approval. HHS announced it at 91 FR 85409.',
    peptides: ['bpc-157-acetate', 'tb-500-acetate', 'semax-free-base', 'mots-c-acetate', 'kpv-acetate', 'epitalon-acetate'],
    source: HHS_FINAL,
  },
  {
    id: 'fda-503a-proposed-dec-2026',
    date: '2026-12-15',
    scope: 'federal',
    title: 'FDA proposes keeping ipamorelin, CJC-1295 and others off the 503A list',
    summary:
      'The proposed rule would leave 17 substances off the 503A bulks list, including forms of ipamorelin, CJC-1295, AOD-9604, thymosin alpha-1 and kisspeptin-10, plus MK-677. It would add oral melatonin and oral 5-HTP. Comments close February 16, 2027.',
    peptides: ['ipamorelin-compounded', 'cjc-1295-compounded', 'aod-9604-compounded', 'thymosin-alpha-1-compounded', 'kisspeptin-10-compounded', 'mk-677-compounded'],
    source: FDA_PROPOSED_RULE,
  },
  {
    id: 'hhs-oct-2026',
    date: '2026-10-30',
    scope: 'federal',
    title: 'HHS interim enforcement discretion for six peptides',
    summary:
      'HHS Appendix B names BPC-157 acetate, TB-500 acetate, Semax free base, MOTS-c acetate, KPV acetate, and epitalon acetate for interim 503A enforcement discretion under specified form and route conditions. A final policy followed on December 23, 2026.',
    peptides: ['bpc-157-acetate', 'tb-500-acetate', 'semax-free-base', 'mots-c-acetate', 'kpv-acetate', 'epitalon-acetate'],
    source: HHS_APPENDIX_B,
  },
  {
    id: 'ky-nov-2026',
    date: '2026-11-12',
    scope: 'state-board',
    title: 'Kentucky Board of Pharmacy restriction on HHS-policy peptides',
    summary:
      'Kentucky’s November 2026 board update is tracked as restricting the six HHS-policy peptides for Kentucky destinations. Confirm the current board notice; this dashboard is an informational snapshot.',
    states: ['KY'],
    peptides: ['bpc-157-acetate', 'tb-500-acetate', 'semax-free-base', 'mots-c-acetate', 'kpv-acetate', 'epitalon-acetate'],
    source: {
      label: 'Kentucky Board of Pharmacy — verify current notice',
      url: 'https://pharmacy.ky.gov/',
    },
  },
  {
    id: 'fda-ruo-2026',
    date: '2026-06-15',
    scope: 'federal',
    title: '2026 FDA warning letters on RUO peptides for human use',
    summary:
      'FDA warning letters in 2026 restated that Research Use Only peptides labeled or intended for human use are unapproved drugs. An RUO legend does not create a compounding or retail pathway.',
    peptides: ['ruo-research-vial'],
    source: FDA_RUO,
  },
  {
    id: 'al-ruo-2026',
    date: '2026-08-20',
    scope: 'state-board',
    title: 'Alabama medical board RUO warning',
    summary:
      'Alabama’s 2026 medical board warning is tracked as cautioning licensees against RUO peptides represented for human use. Verify the current board statement.',
    states: ['AL'],
    peptides: ['ruo-research-vial'],
    source: {
      label: 'Alabama Board of Medical Examiners — verify current notice',
      url: 'https://www.albme.gov/',
    },
  },
  {
    id: 'ghk-cu-route',
    date: '2026-05-14',
    scope: 'federal',
    title: 'GHK-Cu Category 1 remains non-injectable',
    summary:
      'FDA’s 503A category list continues to place GHK-Cu in Category 1 for non-injectable routes. The injectable nomination remains withdrawn.',
    peptides: ['ghk-cu-topical', 'ghk-cu-injectable'],
    source: FDA_CAT1,
  },
  {
    id: 'semaglutide-shortage',
    date: '2025-02-21',
    scope: 'federal',
    title: 'Semaglutide injection shortage resolved',
    summary:
      'FDA resolved the semaglutide injection shortage. Shortage-era enforcement discretion ended, and 503A copy restrictions apply again to essentially identical compounded products.',
    peptides: ['semaglutide-compounded', 'semaglutide-approved'],
    source: FDA_GLP1,
  },
  {
    id: 'tirzepatide-shortage',
    date: '2024-12-19',
    scope: 'federal',
    title: 'Tirzepatide injection shortage resolved',
    summary:
      'FDA resolved the tirzepatide injection shortage. Compounded copies lost the shortage-era enforcement discretion.',
    peptides: ['tirzepatide-compounded', 'tirzepatide-approved'],
    source: FDA_GLP1,
  },
  {
    id: 'fl-telehealth',
    date: '2026-02-18',
    scope: 'state-board',
    title: 'Florida § 456.47 telehealth registration remains a prescriber check',
    summary:
      'Out-of-state telehealth providers treating Florida patients remain tracked against § 456.47 registration. Pharmacy shipping still requires the Florida nonresident permit.',
    states: ['FL'],
    source: {
      label: 'Florida Statutes § 456.47',
      url: 'http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0400-0499/0456/Sections/0456.47.html',
    },
  },
  {
    id: 'ca-sterile',
    date: '2026-03-01',
    scope: 'state-board',
    title: 'California nonresident sterile compounding license',
    summary:
      'California continues to require a nonresident pharmacy license and a separate nonresident sterile compounding license for sterile shipments into the state.',
    states: ['CA'],
    source: {
      label: 'California Board of Pharmacy',
      url: 'https://www.pharmacy.ca.gov/',
    },
  },
  {
    id: 'carrier-cold-chain',
    date: '2026-09-01',
    scope: 'carrier',
    title: 'Cold-chain and adult-signature notes for peptide Rx parcels',
    summary:
      'USPS, UPS, and FedEx continue to apply their own hazardous-materials, dry-ice, and adult-signature rules. Carrier acceptance does not replace destination-state pharmacy licensure.',
    source: {
      label: 'Carrier policy pages — verify current rules',
      url: 'https://www.fda.gov/drugs/human-drug-compounding',
    },
  },
]

const PEPTIDE_BY_ID = new Map(PEPTIDE_RULES.map((p) => [p.id, p]))
const STATE_BY_CODE = new Map(STATE_RULES.map((s) => [s.code, s]))

export function peptideById(id: string): PeptideRule | undefined {
  return PEPTIDE_BY_ID.get(id)
}

export function stateByCode(code: string): StateRule | undefined {
  return STATE_BY_CODE.get(code.toUpperCase())
}

export function federalTone(status: FederalPathway): StatusTone {
  switch (status) {
    case 'fda-approved':
      return 'permitted'
    case 'hhs-policy':
    case 'category-1':
      return 'conditional'
    case 'category-2':
    case 'proposed-exclusion':
    case 'shortage-ended':
    case 'ineligible':
      return 'restricted'
    case 'ruo':
      return 'unverified'
  }
}

export function federalBadge(peptide: PeptideRule): string {
  switch (peptide.federalStatus) {
    case 'fda-approved':
      return 'FDA Approved'
    case 'hhs-policy':
      return 'Conditional (503A Only)'
    case 'category-1':
      return 'Conditional (Category 1)'
    case 'category-2':
      return 'Category 2 Restricted'
    case 'proposed-exclusion':
      return 'Not on 503A List'
    case 'shortage-ended':
      return 'Shortage Ended — Copies Restricted'
    case 'ineligible':
      return 'Federally Restricted'
    case 'ruo':
      return 'Unverified / RUO'
  }
}

function defaultWhere(state: StateRule): string {
  if (state.licensingNotes.length) return state.licensingNotes.join(' ')
  const license = state.nonresidentPharmacyLicense
    ? `${state.name} requires a nonresident pharmacy license before prescription shipment.`
    : `${state.name} is not tracked as requiring a separate nonresident pharmacy license in this snapshot.`
  const sterile = state.nonresidentSterilePermit
    ? ' A separate nonresident sterile compounding permit is tracked for sterile preparations.'
    : ' Confirm whether sterile compounding needs a permit beyond the nonresident pharmacy license.'
  return license + sterile
}

function defaultWho(peptide: PeptideRule, state: StateRule): string {
  const facility = peptide.eligible503A
    ? '503A patient-specific compounding by a licensed pharmacy is the tracked federal pathway; 503B office-stock is not covered.'
    : peptide.federalStatus === 'fda-approved'
      ? 'Dispense the FDA-approved product through a licensed pharmacy. Compounding a copy is a different legal question.'
      : 'Neither 503A nor 503B is tracked as an eligible compounding pathway for this entry.'
  const rx = peptide.patientSpecificRx
    ? ' A patient-specific prescription is required.'
    : ' An RUO sale is not a prescription pathway.'
  return `${facility}${rx} ${state.telehealthNotes}`
}

export function resolveStatus(peptideId: string, stateCode: string): Verdict | null {
  const peptide = peptideById(peptideId)
  const state = stateByCode(stateCode)
  if (!peptide || !state) return null

  const override = state.peptideOverrides?.[peptide.id]
  const tone = override?.tone ?? federalTone(peptide.federalStatus)
  const badge = override?.badge ?? federalBadge(peptide)

  return {
    peptide,
    state,
    tone,
    badge,
    what: `${peptide.federalLabel}: ${peptide.allowedFormRoute}`,
    where: override?.where ?? defaultWhere(state),
    who: override?.who ?? defaultWho(peptide, state),
    how: override?.how ?? `${peptide.shipping.coldChain} ${peptide.shipping.carriers}`,
    why: override?.why ?? peptide.source.reason,
    source: peptide.source,
  }
}

export function verdictSummary(verdict: Verdict): string {
  return [
    `PeptideStatus verdict — ${verdict.peptide.displayLabel} → ${verdict.state.name} (${verdict.state.code})`,
    `Status: ${verdict.badge}`,
    `What / Federal pathway: ${verdict.what}`,
    `Where / State rules: ${verdict.where}`,
    `Who / Prescriber & pharmacy: ${verdict.who}`,
    `How / Shipping: ${verdict.how}`,
    `Why / Source: ${verdict.why} ${verdict.source.label} (${verdict.source.url})`,
    `Last verified: ${STATUS_VERIFIED_LABEL}. Informational tracking only — not legal or medical advice.`,
  ].join('\n')
}

export function peptideStatusInState(peptide: PeptideRule, state: StateRule): { tone: StatusTone; badge: string } {
  const verdict = resolveStatus(peptide.id, state.code)
  return verdict ? { tone: verdict.tone, badge: verdict.badge } : { tone: 'unverified', badge: 'Unverified' }
}

export function matchesDirectoryFilter(peptide: PeptideRule, filter: DirectoryFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'restricted') {
    return peptide.directoryTags.includes('restricted') || federalTone(peptide.federalStatus) === 'restricted' || peptide.federalStatus === 'ruo'
  }
  return peptide.directoryTags.includes(filter)
}

export function searchCatalog(query: string): {
  peptides: PeptideRule[]
  states: StateRule[]
  events: ChangelogEvent[]
} {
  const q = query.trim().toLowerCase()
  if (!q) return { peptides: [], states: [], events: [] }
  return {
    peptides: PEPTIDE_RULES.filter((p) =>
      [p.name, p.form, p.route, p.displayLabel, p.federalLabel, p.caveat].join(' ').toLowerCase().includes(q),
    ),
    states: STATE_RULES.filter((s) => [s.code, s.name, POSTURE_LABEL[s.posture]].join(' ').toLowerCase().includes(q)),
    events: CHANGELOG.filter((e) => [e.title, e.summary, e.scope].join(' ').toLowerCase().includes(q)),
  }
}
