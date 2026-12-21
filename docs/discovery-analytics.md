# Discovery analytics

How the site counts research discovery, what it never sends, and the funnel the
existing events support. Code: `src/lib/discovery-events.ts`,
`src/components/DiscoveryAnalytics.tsx`, `src/lib/ga.ts`. No other tracking
system should be added for this.

## Where events go

| Destination | Loaded when | Receives |
|---|---|---|
| Vercel Analytics | Always (`<DiscoveryAnalytics />` in the root layout) | Page views, and every event below as a custom event |
| GA4 | Only when `NEXT_PUBLIC_GA_ID` is set at build time | Page views, and every event below except `legacy_arrival` |

Vercel events wait for the SDK queue (`trackWhenReady`). Without that, early
events such as an arrival on a legacy URL are dropped. An event is not sent if
the reader has already navigated away. GA4 events go through `window.dataLayer`
and run once gtag.js loads.

## Privacy rules

- Events have names only. No query text, sequence, compound name, slug, PMID or
  NCT id is attached. The one property in use is `landing: 'catalog' | 'compound'`
  on `legacy_arrival`.
- Page URLs lose their query string and fragment before they are sent
  (`analyticsUrl`). Only `utm_*` and `gclid` survive. So a search URL such as
  `/catalog?q=…` is reported as `/catalog`.
- GA4 event `page_location` is origin plus path. `page_referrer` is the
  referrer without its query or fragment.

`src/lib/ga.test.ts` checks the URL stripping. `src/lib/discovery-events.test.ts`
checks late-hydration delivery and that an event is never sent for a page the
reader has left. The `Action` type in `discovery-events.ts` takes no free-text
properties.

## Events

| Event | Fires | Counted once per |
|---|---|---|
| `catalog_search` | `/catalog` text query that stays unchanged for 800 ms | settled query. A filter change on the same query does not count again. Typing, pausing, then typing more counts each pause. |
| `search_no_results` | With `catalog_search`, when the catalog shows zero results at that moment (query **and** active filters) | settled query |
| `profile_view` | `/catalog/[slug]` render | profile (keyed by slug, so moving between profiles counts each) |
| `comparison_started` | Compare button in the catalog compare bar, or the pair picker form on `/catalog/compare` | click or submit |
| `comparison_completed` | `/catalog/compare` with two or more valid compounds | compound set (keyed by the selected slugs) |
| `citation_click` | Any link to `pubmed.ncbi.nlm.nih.gov`, `pmc.ncbi.nlm.nih.gov`, `doi.org` or `clinicaltrials.gov` | click (capture phase, so it counts before navigation) |
| `legacy_search_started`, `legacy_match_found`, `legacy_arrival` | Arrival from a retired URL (`LegacyArrivalNotice`) | arrival |

### Known gaps (by design or to decide)

- Curated guides at `/compare/[pair]` send no comparison event. They show up as
  page views only.
- Links into `/catalog/compare` from a profile ("Compare X and Y in the tool")
  skip `comparison_started`, so `comparison_completed` can exceed
  `comparison_started`. Compare the two as rates, not as a strict subset.
- `citation_click` does not count PubChem, UniProt, `www.clinicaltrials.gov`,
  or the legacy `www.ncbi.nlm.nih.gov/pubmed/` paths. A middle-click
  (`auxclick`) is not counted. Ctrl- and Cmd-clicks are.
- In development, React Strict Mode runs effects twice. Production does not.

## Discovery funnel

Built from the events above. Each step is a share of sessions with the step
before it.

1. **Arrive**: page view on `/`, `/catalog`, `/comparison-guides` or a profile.
2. **Search**: `catalog_search`. Watch `search_no_results ÷ catalog_search`. A
   rising share points at missing aliases. The empty state now suggests close
   catalog names, so this rate should fall for misspellings.
3. **Profile**: `profile_view`.
4. **Compare**: `comparison_completed`, plus page views on `/compare/[pair]`.
5. **Source check**: `citation_click`, the reader opening a primary record.

Read it per landing type (catalog, compound, legacy). Do not treat any step as
a conversion goal for sales. The site is a research reference.
