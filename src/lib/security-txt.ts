// security.txt (RFC 9116, https://www.rfc-editor.org/rfc/rfc9116): tells a
// researcher where to report a vulnerability, at a well-known URL scanners
// check. Contact and scope match SECURITY.md; keep the two in step.
//
// Expires is required and must not be more than a year out. It is a fixed
// date, not computed, so the file stays a promise someone actually renewed.
// security-txt.test.ts fails within RENEW_WITHIN_DAYS of it, and Quality guard
// runs the tests nightly, so CI turns red a month before the file goes stale.
// To renew: move SECURITY_TXT_EXPIRES forward (≤ 1 year from the day you edit it).

export const SECURITY_TXT_EXPIRES = '2027-12-01T00:00:00Z'

/** CI fails once Expires is closer than this. */
export const RENEW_WITHIN_DAYS = 30

export const SECURITY_TXT_CANONICAL = [
  'https://americanpeptide.com/.well-known/security.txt',
  // The Android app build serves app.americanpeptide.com itself; the main
  // build redirects that host to the apex.
  'https://app.americanpeptide.com/.well-known/security.txt',
]

export const SECURITY_TXT = [
  'Contact: mailto:contact@americanpeptide.com',
  `Expires: ${SECURITY_TXT_EXPIRES}`,
  'Preferred-Languages: en',
  ...SECURITY_TXT_CANONICAL.map((url) => `Canonical: ${url}`),
  '',
].join('\n')
