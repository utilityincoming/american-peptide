import type { Peptide } from './peptides'

/**
 * The fields the catalog browser needs from each record: enough to render a
 * card or row, filter by facet, match names/aliases/short descriptions, run
 * motif search and draw the sequence profiles. The /catalog server page maps
 * PEPTIDES to these so the client bundle never carries full monographs.
 */
export type CatalogCard = Pick<
  Peptide,
  | 'slug'
  | 'name'
  | 'aliases'
  | 'components'
  | 'categories'
  | 'shortDescription'
  | 'molecularWeight'
  | 'sequence'
  | 'fdaApproved'
  | 'syntheticFeatures'
  | 'synthesisDifficulty'
>

export function toCatalogCard(p: Peptide): CatalogCard {
  const card: CatalogCard = {
    slug: p.slug,
    name: p.name,
    categories: p.categories,
    shortDescription: p.shortDescription,
  }
  // Omit absent optionals instead of sending `undefined` keys to the client.
  if (p.aliases?.length) card.aliases = p.aliases
  if (p.components?.length) card.components = p.components
  if (p.molecularWeight != null) card.molecularWeight = p.molecularWeight
  if (p.sequence) card.sequence = p.sequence
  if (p.fdaApproved) card.fdaApproved = true
  if (p.syntheticFeatures?.length) card.syntheticFeatures = p.syntheticFeatures
  if (p.synthesisDifficulty) card.synthesisDifficulty = p.synthesisDifficulty
  return card
}
