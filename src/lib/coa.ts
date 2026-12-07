import { PEPTIDES } from './peptides'
import { analyzeCoaWith, toCoaPeptide, type CoaReport } from './coa-core'

export * from './coa-core'

const COA_CATALOG = PEPTIDES.map(toCoaPeptide)

/** Grades COA text against the full peptide catalog. */
export function analyzeCoa(rawText: string): CoaReport {
  return analyzeCoaWith(rawText, COA_CATALOG)
}
