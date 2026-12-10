// Where a compound's record comes from: the canonical JSON when it exists,
// otherwise the legacy adapter (TODO(rollout)). Callers never choose; they ask
// for a slug. compound-parity.test.ts asserts every seeded slug resolves to its
// JSON record here, so a broken record can't hide behind the fallback.

import type { CompoundRecord } from './compound-record'
import { COMPOUND_RECORDS } from './compound-records'
import { adapterRecordFor, LEGACY_SLUGS } from './compound-adapter'

export type RecordOrigin = 'canonical' | 'adapter'

export function getCompoundRecord(slug: string): { record: CompoundRecord; origin: RecordOrigin } | undefined {
  const canonical = COMPOUND_RECORDS.get(slug)
  if (canonical) return { record: canonical, origin: 'canonical' }
  const legacy = adapterRecordFor(slug)
  return legacy ? { record: legacy, origin: 'adapter' } : undefined
}

/** Catalog slugs still served through the legacy adapter. Rollout is done when this is empty. */
export const ADAPTER_SLUGS: readonly string[] = LEGACY_SLUGS.filter((s) => !COMPOUND_RECORDS.has(s))
