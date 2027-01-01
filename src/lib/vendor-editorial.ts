// Reader-facing copy for the commission-free directory. Scores, tiers, and
// shipping still come from the vendor record. These strings are the findings
// the directory prints beside that arithmetic.

export const EDITORIAL_BODIES: Record<string, string> = {
  'paramount-peptides':
    'Offers certificate lookup by product or batch number. Check the batch number and assay date on the report. The shipping policy allows carrier changes. One BPC-157 report matches Accumark’s record. Other lots remain unconfirmed.',
  'absim-peptides':
    'ABSIM says it publishes a certificate of analysis on every product listing and that its manufacturing is cGMP-compliant. We have verified neither. Its points come from the stated certificates and a published refund policy. The earlier record describes a seven-day claims window with photos. It identifies no independent lab or guaranteed reshipment. Current terms remain unconfirmed.',
  'biolongevity-labs':
    'Publishes a public COA library of batch certificates and names AV Analytics as the current independent lab. Says every batch is third-party tested. Reships when the carrier confirms a lost package. Shipped research compounds are not returnable. Ships to the US and a limited set of countries including Canada.',
}

// Reviewer byline on /vendors and each vendor profile. No named reviewer or
// credential is on record yet; replace these once there is one.
export const EDITORIAL_LEAD = 'Editorial team'
export const EDITORIAL_CREDENTIAL = 'Research reference'

export const COA_LOOKUP: Record<string, string> = {
  'paramount-peptides': 'By product or batch number',
  'absim-peptides': 'On each product listing',
  'biolongevity-labs': 'Public batch library',
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** "{month YYYY}" from an ISO date already on the vendor record. Missing dates stay a placeholder. */
export function reviewedMonth(iso: string | undefined): string {
  const match = iso ? /^(\d{4})-(\d{2})-\d{2}$/.exec(iso) : null
  if (!match) return '[date]'
  const month = MONTHS[Number(match[2]) - 1]
  return month ? `${month} ${match[1]}` : '[date]'
}

export function latestReviewedMonth(dates: (string | undefined)[]): string {
  const valid = dates.filter((d): d is string => Boolean(d)).sort()
  return reviewedMonth(valid.at(-1))
}
