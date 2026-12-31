# Changelog

## Unreleased

- A sequence analysis that ends without a usable model answer no longer uses one of the visitor's daily analyses. It still counts toward the site-wide ceiling.
- Sequence analysis no longer says it is paused for cost when the model declined or gave no usable answer. It says AI analysis wasn't available for that sequence, and usage metering counts it as `provider:reference` and `no_answer:anthropic`, not `answered`.
- Raised the per-call model limit for Peptide Agent and sequence analysis from 8s to 30s. Final answers routinely take 9–15s, so the old limit cut them off and served the reference fallback. Usage metering now counts each provider that returns no answer as `no_answer:<provider>`.
- Environment — added optional `AGENT_MODEL_TIMEOUT_MS` (default 30000).
- Rejoined the environment variable table and verified the daily allowance client still uses `/api/pass`.

## 6.3.1 — 2026-12-28

- Aligned the developer limits paragraph and machine-readable guidance with the daily allowance and cited fallback. The checkout comparison describes the limit, not a purchase flow.
- Files changed — `src/app/developers/page.tsx` and `src/lib/llms.ts` (#555).
- Environment — no variables added or removed.
- Rollback — revert #555 to restore the previous descriptions.

## 6.3 — 2026-12-28

- Removed Stripe payments, pass redemption and the purchase page. Reworked public copy and kept the daily allowance endpoint. Added provider thresholds, a shared answer cache, calculator routing and optional Turnstile checks.
- Files changed in #553 and #554
  - `src/app/` — home, about, methodology, press, privacy, research, auth.md and the admin usage, pass, analysis and chat routes. Removed the purchase and claim handlers and the related pages.
  - `src/lib/` — retired pass sales and claims. Updated quota, pass client and flow, CSP, KV, provider and tool code. Added answer caching, direct answers, source attribution and Turnstile modules.
  - Also updated middleware, `HideOnAppRoute.tsx`, tests, smoke scripts, `.env.example`, README, security and project notes.
- Environment — added `AGENT_SOFT_1`, `AGENT_SOFT_2`, `AGENT_ANSWER_CACHE`, `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Lowered the default `AGENT_DAILY_CEILING` from 1,200 to 400.
- Removed `STRIPE_SECRET_KEY`, `STRIPE_API_BASE`, `AGENT_PASS_CODE_SECRET`, `AGENT_PASS_PRICE_CENTS`, `AGENT_PASS_DAYS` and `AGENT_PASS_DAILY_MAX`.
- Rollback — revert #554 then #553 and review the restored payment configuration before deploying.
