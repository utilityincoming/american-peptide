// Shared fixture list for the compound parity, schema and golden-file tests,
// so every suite covers the same slugs. Not imported by app code.

import { PEPTIDES } from './peptides'
import { COMPOUND_RECORDS } from './compound-records'

/** Every catalog slug: the byte-identity and JSON-LD suites run over all of them. */
export const ALL_SLUGS: readonly string[] = PEPTIDES.map((p) => p.slug)

/** Slugs with a canonical data/compounds/{slug}.json record (golden files, adapter parity). */
export const SEEDED_SLUGS: readonly string[] = [...COMPOUND_RECORDS.keys()]

/** The seven priority slugs, in rollout order. retatrutide exercises the unavailable path. */
export const PRIORITY_SLUGS = [
  'semaglutide',
  'tirzepatide',
  'retatrutide',
  'bpc-157',
  'ghk-cu',
  'mots-c',
  'epitalon',
] as const
