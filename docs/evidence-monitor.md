# PubMed evidence monitor

The web deployment checks the committed catalog, citation index, correction notices, literature snapshot and inline editorial PMID references daily at 07:17 UTC. The Play deployment skips this job. New compact ID tables must be registered in `citation-inventory.ts`. Live searches and user questions are outside this inventory.

## Private review

Read `GET /api/admin/evidence-monitor` with the admin bearer credential. The no-store JSON report lives in the web project's persistent Redis. No report exists before the first scan. A separate cron bearer credential runs `GET /api/jobs/evidence-monitor`. Its response contains counts only. Do not put either credential in a URL.

`checked` counts assessed IDs. An ID omitted twice alongside a successfully returned control stays in the review queue as missing. An empty batch or failed control is a scan failure.

Review `complete`, `lastComplete` and `failed` first. A partial scan returns HTTP 502 from the job and retains earlier findings for failed batches. The admin report marks a missing or older-than-36-hour complete scan stale. Retry an incomplete scan after the upstream service recovers. An unreachable service is not evidence of a withdrawal.

| Priority | Editorial action |
| --- | --- |
| 1 | Check retraction, withdrawal or expression of concern against PubMed and the publisher immediately. Review every listed source. |
| 2 | Resolve a missing record or changed identifier before reuse. |
| 3 | Compare a correction, update, republication or removed notice with the previous flags. Check affected claims and figures. |
| 4 | The correction matches a reviewed notice in `correction-reviews.ts`. Retain as context. |

Open each original PMID and linked notice in PubMed. A missing linked PMID can mean a journal-only reference. Confirm scope in the publisher record and submit any copy or correction registry update for human review in a separate PR. The monitor never changes editorial text or decides whether a claim is valid.

## Cache behavior

The first deployment starts a new chat cache namespace. For the web Redis store, answers citing a changed PMID become cache misses on the next read. Urgent and missing PMIDs remain excluded while flagged. Unaffected answers retain the one-day TTL. Detection is limited to identifiers in the answer or source metadata and PubMed's indexed notices. This job does not suppress static pages or block new model output.

The GitHub coverage check reads PubMed without production credentials and logs aggregate coverage only. Use the authenticated report for individual findings.
