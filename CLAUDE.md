# AmericanPeptide.com

## Project Overview
AI-powered peptide drug discovery research platform.
Next.js 16 + TypeScript + Tailwind CSS + App Router.

## Tech Stack
- Framework: Next.js 16 with App Router
- Language: TypeScript (strict mode). TypeScript 7 (native compiler) runs
  `tsc` / `npm run typecheck`; the `typescript` package itself is aliased to
  `@typescript/typescript6` because TS 7 ships no JS API yet and
  typescript-eslint and Next's build import it. Keep both aliases in
  package.json until typescript-eslint supports TS 7 (expected with 7.1).
- Styling: Tailwind CSS
- Charts: Recharts
- Icons: Lucide React
- AI: provider ladder on /api/chat, ordered by cost per search — Venice AI
  (uncensored, primary) → xAI Grok (GROK_MODELS, cheapest model first) →
  Anthropic Claude (claude-opus-5-6, reasoning backup) → published reference
  floor. All raw fetch (no SDK). Grok and Claude go through Vercel AI Gateway
  (src/lib/providers/gateway.ts: AI_GATEWAY_API_KEY, model ids become xai/… and
  anthropic/…), falling back to XAI_API_KEY / ANTHROPIC_API_KEY when no gateway
  credential is set; Venice is not on the gateway and stays direct. Venice and
  Grok speak OpenAI's wire format; the
  shared translation + agent loop is src/lib/providers/openai-compat.ts, with thin
  wrappers in venice.ts and grok.ts. Grounding tools (PubChem/ClinicalTrials/
  PubMed/UniProt, src/lib/agent-tools.ts) are provider-neutral and shared by all.
  The Anthropic path uses adaptive thinking + cached system blocks; Venice and
  Grok get the same system content as one uncached string. Structured routes
  (/api/analyze-peptide, /api/jobs/fact-qa) stay on Claude.

- Spend safeguards: /api/chat and /api/analyze-peptide only serve same-origin
  browsers and go through src/lib/agent-quota.ts — 5 free uses per visitor per
  UTC day (a cited reference answer when chat is spent, HTTP 402 for analysis),
  a session-fingerprint cap, a per-IP cap, and a
  site-wide daily ceiling on free runs whose circuit breaker serves reference
  content. At 60% of that ceiling Claude drops out; at 85% only Venice runs.
  Three concurrent model requests per IP are allowed. Deterministic-first
  questions (MW, formula, sequence properties, reconstitution, cost-per-dose)
  resolve in src/lib/agent-direct.ts before quota or a model call, and exact
  single-turn answers cache for 24h. Per request, output is capped at 1,200
  tokens, tool loops at 3 rounds, input at 2,000 characters, and each model
  call at 30s (AGENT_MODEL_TIMEOUT_MS; calls are not streamed, so this covers
  the whole reply). src/lib/agent-budget.ts caps wall-clock, tokens and tool calls across
  the whole provider ladder; a spent cap serves the reference floor (refunded),
  never an error. Lookup text (PubMed, CT.gov, UniProt,
  PubChem) passes src/lib/agent-untrusted.ts before it enters the prompt, and
  the request body is a strict zod schema with a byte cap. There is no paid tier.
  Usage is metered and exposed at GET /api/admin/usage (auth contract:
  docs/admin-api.md). Automation (npm run eval) sends `x-agent-key`.

## Architecture
- src/app/ — pages and API routes
- src/components/ — reusable React components
- src/lib/ — utility functions and API helpers

## Coding Conventions
- Functional React components with hooks
- Server components by default, 'use client' only when needed
- async/await, never .then() chains
- Environment variables in .env.local, never hardcoded
- State machines are explicit. A flow with more than two interdependent flags
  (loading/error/result, multi-step, anything involving payment) is a pure
  reducer over a discriminated union in src/lib/*-flow.ts, with the transition
  diagram in the file header, selectors for what the page renders, and a
  *.test.ts. Components hold it in useReducer and only dispatch events; fetches
  live in a sibling *-client.ts and never throw. Reference: src/lib/pass-flow.ts
  (agent daily-allowance access, used by /research).
- API errors carry a machine-readable `code` next to the human `error`
  (e.g. quota_exhausted, capacity, unpaid, invalid, expired, unavailable).
- Accessibility is held at zero axe violations (WCAG 2.2 AA, light and dark).
  CI runs scripts/smoke-a11y.mjs; add a path to its PAGES list for each new kind
  of page.
- Client bundles never import @/lib/peptides (the full catalog, ~150 KB gzip).
  A 'use client' page gets slim records from its server page.tsx (see
  catalog-card.ts, peptide-ref.ts, coa-core.ts). CI's scripts/smoke-bundle.mjs
  crawls every page linked from / and fails on catalog text in first-load JS
  and on size budgets (its BUDGETS, else a site-wide default). Libraries only
  needed after an interaction load on demand, e.g. Markdown through
  src/components/markdown/Markdown.tsx.
- Text colours come from theme tokens (text-ink, text-ink-muted,
  text-ink-subtle, text-accent*, var(--hue-*)), never low-opacity ink/accent or
  fixed hex; eslint flags those.

## External APIs (all free, no keys required)
- PubChem: https://pubchem.ncbi.nlm.nih.gov/rest/pug/
- UniProt: https://rest.uniprot.org/
- ClinicalTrials.gov: https://clinicaltrials.gov/api/v2/
- PubMed E-utilities: https://eutils.ncbi.nlm.nih.gov/entrez/eutils/

## Key Constraint
This is a research platform, NOT a medical device. All AI outputs are computational hypotheses requiring validation. Include disclaimers on user-facing pages.
