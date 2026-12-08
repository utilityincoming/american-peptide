// Marker for a visit that arrived through a legacy /commerce/*.jsp redirect
// (src/lib/legacy-redirects.ts). Kept apart from that module, which imports the
// full catalog, so the client notice can read it without the catalog in its
// bundle. The marker only adds a query string; the destination's canonical
// URL is unchanged, and LegacyArrivalNotice strips it from the address bar.

export const LEGACY_ARRIVAL_PARAM = 'from'
export const LEGACY_ARRIVAL_VALUE = 'legacy'

/** The redirect destination with the arrival marker appended. */
export function markLegacyArrival(path: string): string {
  const sep = path.includes('?') ? '&' : '?'
  return `${path}${sep}${LEGACY_ARRIVAL_PARAM}=${LEGACY_ARRIVAL_VALUE}`
}

/** True when a query string carries the arrival marker. */
export function isLegacyArrival(search: string): boolean {
  return new URLSearchParams(search).get(LEGACY_ARRIVAL_PARAM) === LEGACY_ARRIVAL_VALUE
}
