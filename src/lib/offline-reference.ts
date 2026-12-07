import { CATEGORIES, PEPTIDES } from './peptides'
import { RESEARCH_AREAS } from './research-areas'
import { GLOSSARY } from './glossary'

/**
 * Every route that makes up the offline reference, handed to the service
 * worker by <OfflineReference>. Built server-side from the data libs so it
 * stays in sync as the catalog and glossary grow, without shipping them.
 */
export function referenceUrls(): string[] {
  return [
    '/',
    '/catalog',
    '/glossary',
    '/research-areas',
    '/tools/reconstitution-calculator',
    ...CATEGORIES.map((c) => `/catalog/category/${c.id}`),
    ...RESEARCH_AREAS.map((a) => `/research-areas/${a.slug}`),
    ...PEPTIDES.map((p) => `/catalog/${p.slug}`),
    ...GLOSSARY.map((t) => `/glossary/${t.slug}`),
  ]
}
