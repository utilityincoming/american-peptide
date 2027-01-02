# Changelog

## Unreleased

- Play Store compound screenshots show semaglutide, an FDA-approved drug, in place of enicepatide.
- Enicepatide comparisons now give both weight estimates for each drug. They had set enicepatide's efficacy estimate beside the lower estimates that count people who stopped treatment, which made it look further ahead.
- Comparison guides fit both compounds in the summary table on phones. The second column used to sit off screen.
- Play Store and install-prompt screenshots now show the phone and tablet layouts. They had captured the desktop layout shrunk to phone size.
- Enicepatide comparison evidence panels now list GLP-1R and GIP-R. The tirzepatide pair shares both receptors; the semaglutide pair shares GLP-1R.
- Enicepatide comparison pages now describe NCT07889648 and NCT07988188 as type 2 diabetes HbA1c trials. Those studies will not rank the Phase 2 obesity poster against SURMOUNT-1 or STEP 1.
- About, `/research`, the research-use gate, the contact form, and leftover tool controls now use Atlantic action colours in place of mint fills.

## 6.4 — 2027-01-01

- Recaptured PWA install screenshots, Play Store listing shots and the feature graphic from the live Atlantic interface. Listing art no longer shows the old mint homepage or a 116 catalog count.
- Guide, learn, glossary, methodology and developer heroes now use the Spectral masthead and solid Atlantic accent in place of mint gradient titles.
- Added `/compare/enicepatide-vs-tirzepatide` and `/compare/enicepatide-vs-semaglutide`. Both pages keep the Phase 2 poster figures beside the approved comparators and refuse to rank those separate trials. Direct comparisons are registered as NCT07889648 and NCT07988188.
- `design/marks-style.md` now lists the Atlantic palette. Squash merges should use the finished pull request title.
- Rewrote `/american-peptides` as American Peptide’s own reading of the phrase. The page no longer lists or links other businesses. Homepage, About, FAQ, and catalog recovery now point to that essay.
- Text on `/research` no longer jumps on Linux when the web fonts load. Fallback fonts now match the real ones in size there too.
- Added `/catalog/enicepatide` (CT-388), Roche's Phase 3 GIP and GLP-1 agonist. The page shows both Phase 2 estimands, labels poster and company-release results, and withholds the Chemistry verified badge because PubChem has no compound record. Its molecular map is drawn from the WHO INN structure.
- Catalog storage fields no longer hurry people without a reason: "use quickly" and "within a short window" are gone from the compounds with nothing to cite, and a test now blocks urgency wording unless the compound carries a cited stability note. hMG keeps its prompt-use wording, which the Menopur label states.
- Storage guidance is now exception-based. A short, cited list covers the compounds that genuinely keep badly in solution (glucagon, insulin, growth hormone, copper peptides, elabela) and the few with real in-use windows on FDA labels; everything else gets no stability claim at all. Removes the unsourced "use within weeks" line from the catalog's storage fields.
- New Year brand refresh: the Atlantic lockup adds a hairline between crest and wordmark, browser icons sit the crest on navy or ivory tiles, the About hero uses the same Spectral masthead as the rest of the site, and installed-app splash screens use Atlantic navy instead of the old basalt surface.
- Peptide Agent answers two questions our pages suggest, reading a certificate of analysis and storing a reconstituted peptide, from written, cited text. They need no model call and use none of the daily allowance. The calculators no longer claim 4–6 weeks of stability, which had no source.
- The CagriSema profile names Glemway in its title and search aliases, and adds REDEFINE 5, REIMAGINE 2, REDEFINE 9 and side-effect rates from the FDA label. REDEFINE 1 figures now match across comparison pages, and the cagrilintide profile explains why 11.3% and 11.8% both appear for the same group. Comparison trial cards show PubMed correction notices.
- Added `/compare/cagrisema-vs-semaglutide` (Glemway and Wegovy, with direct results from REDEFINE 1, REDEFINE 5 and REIMAGINE 2) and `/compare/cagrilintide-vs-pramlintide`. Comparison pages can now list sources other than trial papers, such as FDA labels. CagriSema and pramlintide now list their receptor targets, so the shared-target panel no longer says none is documented.
- Policy pages now describe the final HHS enforcement policy for six peptides (announced December 23, 2026) and FDA's December 15 proposal to keep ipamorelin, CJC-1295, AOD-9604, kisspeptin-10, thymosin alpha-1 and MK-677 off the 503A bulks list. Compounding records were re-reviewed on December 31, 2026.
- CagriSema is recorded as FDA-approved (Glemway, NDA220573, December 17, 2026). Cagrilintide alone stays not approved. The cagrilintide page now answers whether it is a GLP-1 and how it compares with pramlintide.
- Corrected two CagriSema comparisons that said no direct trial against tirzepatide existed. REDEFINE 4 compared them.
- `/bpc-157` is now the plain guide and `/catalog/bpc-157` the data record. Corrected its anti-doping category (WADA S0, not S2) and its claim that no human studies exist: there are three small uncontrolled ones.
- The reconstitution calculator has worked examples for semaglutide, bacteriostatic water and dilution, with FDA's dosing-error warning.
- The homepage says the site is independent, sells nothing and isn't connected to American Peptides.
- Added `/american-peptides`, a name guide for people who searched the plural “American Peptides”. It separates this research reference from the americanpeptides.us store, the listed americanpeptides.com domain, and the former American Peptide Company. Catalog searches for those names point to the guide. The homepage and catalog headings use the plural “research peptides”.
- A sequence analysis that ends without a usable model answer no longer uses one of the visitor's daily analyses. It still counts toward the site-wide ceiling.
- Sequence analysis no longer says it is paused for cost when the model declined or gave no usable answer. It says AI analysis wasn't available for that sequence, and usage metering counts it as `provider:reference` and `no_answer:anthropic`, not `answered`.
- Raised the per-call model limit for Peptide Agent and sequence analysis from 8s to 30s. Final answers routinely take 9–15s, so the old limit cut them off and served the reference fallback. Usage metering now counts each provider that returns no answer as `no_answer:<provider>`.
- Environment — added optional `AGENT_MODEL_TIMEOUT_MS` (default 30000).
- Rejoined the environment variable table and verified the daily allowance client still uses `/api/pass`.
- Files changed — branding, storage, CagriSema, compounding policy, agent timeouts, enicepatide, comparison pages, listing screenshots, guide heroes and the American peptides essay (#593, #600–#611, and this follow-up).
- Environment — no variables added or removed beyond `AGENT_MODEL_TIMEOUT_MS`.
- Rollback — revert this follow-up, then #611 through #593 in reverse order if the 6.4 set must come off `main`.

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
