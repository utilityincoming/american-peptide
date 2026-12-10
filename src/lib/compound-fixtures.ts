// Shared fixture list for the compound parity, schema and golden-file tests,
// so every suite covers the same slugs. Not imported by app code.

import { PEPTIDES } from './peptides'

/** Every catalog slug: the byte-identity and JSON-LD suites run over all of them. */
export const ALL_SLUGS: readonly string[] = PEPTIDES.map((p) => p.slug)

/** The seven priority slugs, hand-verified first, in rollout order. retatrutide exercises the unavailable path. */
export const PRIORITY_SLUGS = [
  'semaglutide',
  'tirzepatide',
  'retatrutide',
  'bpc-157',
  'ghk-cu',
  'mots-c',
  'epitalon',
] as const

/**
 * Golden-filed .md output: the priority slugs plus one of each shape the
 * seeder produces that they don't cover — a sequence still sourced only to the
 * catalog (no termini), a molecular-weight conflict, and a blend.
 */
export const GOLDEN_SLUGS = [...PRIORITY_SLUGS, 'liraglutide', 'bpc-157-tb-500'] as const
