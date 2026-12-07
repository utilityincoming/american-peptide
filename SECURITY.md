# Security policy

AmericanPeptide.com is a public research reference. The catalog is CC BY 4.0
and readable without an account; the surfaces that hold anything worth
protecting are the agent endpoints (`/api/chat`, `/api/analyze-peptide`), the
Research Pass (`/api/pass/*`, Stripe), the admin usage API
(`/api/admin/usage`, see `docs/admin-api.md`), cron routes, and the `/go`
outbound redirector.

## Reporting a vulnerability

Report privately through GitHub: **Security → Report a vulnerability** on
this repository. If that form is unavailable, email
**contact@americanpeptide.com** with "Security" in the subject.

Please do not open a public issue, pull request or discussion for a
vulnerability until it is fixed.

Include what you can of: the affected URL or route, the request that
reproduces it, what an attacker gains, and whether you saw it against
production (`americanpeptide.com`, `app.americanpeptide.com`,
`americanpeptide.net`) or a preview.

We aim to acknowledge a report within 3 business days and to tell you the
planned fix or our assessment within 10. We credit reporters in the fix's
release notes unless you ask us not to.

## Scope

In scope:

- Anything on `americanpeptide.com` and its `www.` and `app.` hosts, and the
  `/go` chokepoint on `americanpeptide.net`.
- Bypassing the agent quotas, per-request budget or the Research Pass paywall;
  prompt injection through fetched literature that escapes the untrusted-text
  wrapper; open redirects through `/go`; header or CSP regressions; anything
  that exposes a secret, a payment or a visitor's data.
- This repository's GitHub Actions workflows.

Out of scope:

- `americanpeptide.org` (a separate site) and partner vendors' sites reached
  through `/go`.
- Volumetric denial of service, and findings that need a compromised device
  or browser.
- Reports from automated scanners with no demonstrated impact, missing
  headers on third-party hosts, and SPF/DMARC policy suggestions.

Please test only against your own sessions, keep automated requests modest,
and do not hit `/go/<partner>` in bulk: it records referral clicks.

## Supported versions

Only the current `main` branch, as deployed to production, is supported.
