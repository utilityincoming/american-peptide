import { AA_BY_CODE } from './amino-acids'
import { chargeAtPH, isoelectricPoint } from './peptide-properties'

export const residueClasses = {
  hydrophobic: { label: 'Hydrophobic', codes: 'AVILMFYW', mark: '●' },
  polar: { label: 'Polar uncharged', codes: 'STNQC', mark: '○' },
  basic: { label: 'Basic / positively charged', codes: 'KRH', mark: '+' },
  acidic: { label: 'Acidic / negatively charged', codes: 'DE', mark: '−' },
  special: { label: 'Turn-prone (glycine / proline)', codes: 'GP', mark: '◆' },
  unknown: { label: 'Non-standard or unknown', codes: '', mark: '?' },
}

type ResidueClass = keyof typeof residueClasses

export function classifyResidue(code: string): ResidueClass {
  if (code.length === 1) {
    for (const [category, group] of Object.entries(residueClasses)) {
      if (group.codes.includes(code.toUpperCase())) return category as ResidueClass
    }
  }
  return 'unknown'
}

// Neutral monoisotopic residue masses in Da (free amino acid minus water).
const residueMass: Record<string, number> = {
  A: 71.03711, R: 156.10111, N: 114.04293, D: 115.02694, C: 103.00919,
  E: 129.04259, Q: 128.05858, G: 57.02146, H: 137.05891, I: 113.08406,
  L: 113.08406, K: 128.09496, M: 131.04049, F: 147.06841, P: 97.05276,
  S: 87.03203, T: 101.04768, W: 186.07931, Y: 163.06333, V: 99.06841,
}

const byThree = new Map(Object.values(AA_BY_CODE).map((aa) => [aa.three.toLowerCase(), aa.code]))

export function inspectSequence(raw?: string | null, estimateCharge = true) {
  const source = raw?.trim()
  if (!source) return null
  const text = source.split(/\r?\n/).filter((line) => !line.trimStart().startsWith('>')).join('\n').trim()
  const suffix = text.match(/\s+\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/)
  const annotation = suffix?.[1]
  const body = annotation ? text.slice(0, suffix?.index).trim() : text
  const nCap = body.match(/^Ac\s*-/i) ? 'Ac' : null
  const cCap = body.match(/-\s*(NH2|NHEt)$/i)?.[1]
  const chain = body.replace(/^Ac\s*-/i, '').replace(/-\s*(?:NH2|NHEt)$/i, '').trim()

  // Keep ambiguous topology as source notation rather than flattening chains.
  if (!chain || /[():;+/\[\]{}]/.test(chain) || /\b(?:cyclo|cyclic|stapled)\b/i.test(chain)) return null

  const normalized = chain.replace(/\s*-\s*/g, '-')
  const words = normalized.split(/\s+/)
  const named = words.every((token) => byThree.has(token.toLowerCase()))
    && (words.length > 1 || /[a-z]/.test(normalized))
  let tokens: string[]
  if (/^(?:pGlu|Aib|Dmt|Nle)$/i.test(normalized)) {
    tokens = [normalized]
  } else if (named) {
    tokens = words
  } else if (/^[A-Z?\s]+$/.test(normalized) || /^[acdefghiklmnpqrstvwyxbzuj?]+$/i.test(normalized)) {
    tokens = Array.from(normalized.replace(/\s+/g, '').toUpperCase())
  } else {
    tokens = normalized.match(/(?:[DL]-(?:\d+-)?[A-Za-z][A-Za-z\d]{1,}|γ-[A-Za-z]+|[A-Za-z][A-Za-z\d]*|\?)/gu) ?? []
    if (!tokens.length || tokens.join('').replaceAll('-', '') !== normalized.replace(/[-\s]/g, '')) return null
  }

  const residues = tokens.map((token) => {
    const code = token.length === 1 ? token.toUpperCase() : byThree.get(token.toLowerCase())
    const category = code ? classifyResidue(code) : 'unknown'
    const aa = category === 'unknown' || !code ? undefined : AA_BY_CODE[code]
    return {
      label: aa?.code ?? token,
      code: aa?.code,
      three: aa?.three ?? token,
      name: aa?.name ?? (/^[X?]$/i.test(token) ? 'Unknown residue' : 'Non-standard or ambiguous residue'),
      category,
      mass: aa ? residueMass[aa.code] : null,
      hydropathy: aa?.hydropathy ?? null,
    }
  })

  const codes = residues.flatMap(({ code }) => code ? [code] : [])
  const complete = codes.length === residues.length
  const nonlinear = /cycl|stapl|lactam|disulfide|branched|cross.link/i.test(annotation ?? '')
  const backboneOnly = Boolean(annotation || !complete || cCap?.toUpperCase() === 'NHET')
  const charge = backboneOnly || !estimateCharge ? null : chargeAtPH(codes, 7.4, { acetylN: Boolean(nCap), amideC: Boolean(cCap) })

  return {
    residues,
    annotation,
    nCap,
    cCap,
    nonlinear,
    rawCopy: complete && !backboneOnly ? codes.join('') : source,
    rawCopyLabel: complete && !backboneOnly
      ? nCap || cCap ? 'Copy 1-letter backbone' : 'Copy 1-letter sequence'
      : 'Copy source notation',
    threeCopy: complete && !backboneOnly ? [nCap, ...residues.map(({ three }) => three), cCap].filter(Boolean).join('-') : null,
    charge,
    pI: charge === null ? null : isoelectricPoint(codes, { acetylN: Boolean(nCap), amideC: Boolean(cCap) }),
    hydrophobicRatio: complete ? residues.filter(({ category }) => category === 'hydrophobic').length / residues.length : null,
  }
}
