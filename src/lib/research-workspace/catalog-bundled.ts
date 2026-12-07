// The catalog bundled with the build, for when /api/v2/catalog and the session
// cache both fail. catalog-client.ts imports this lazily.

import { LISTED_PEPTIDES } from '@/lib/peptides'
import { getAreasForPeptide } from '@/lib/research-areas'
import type { CatalogRecord } from './catalog-client'

export function bundledCatalog(): CatalogRecord[] {
  return LISTED_PEPTIDES.map((peptide) => ({
    slug: peptide.slug,
    name: peptide.name,
    aliases: peptide.aliases ?? [],
    categories: peptide.categories,
    categoryLabels: peptide.categories,
    researchAreas: peptide.researchAreas ?? [],
    areaSlugs: getAreasForPeptide(peptide).map((area) => area.slug),
    sequence: peptide.sequence ?? null,
    molecularWeight: peptide.molecularWeight ?? null,
    molecularFormula: peptide.molecularFormula ?? null,
    pubchemCid: peptide.pubchemCid ?? null,
    uniprotId: peptide.uniprotId ?? null,
    fdaApproved: Boolean(peptide.fdaApproved),
  }))
}
