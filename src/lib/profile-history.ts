// Corrections are editorial changes. They do not reset verification or source retrieval dates.
export const profileCorrections = new Map([
  ['apitegromab', {
    date: '2026-12-23',
    note: 'Removed SRK-439 from the alias list and its study from the trial count. The apitegromab registry entry lists SRK-015 as an alternative name. SRK-439 has a separate study record. The archived December 13 download retains the earlier entry.',
    sources: ['NCT06445075', 'NCT07444294'],
  }],
])

export function profileModified(record: { slug: string; lastVerified: string }) {
  const date = profileCorrections.get(record.slug)?.date
  return date && date > record.lastVerified ? date : record.lastVerified
}
