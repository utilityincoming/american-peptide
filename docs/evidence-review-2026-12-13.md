# Evidence review · 13 December 2026

## Calculator records

The audit found 70 distinct presets, each with the same two historical fields. All 140 came from the 26 October 2026 aggregate and exceeded the 30-day commercial review window. The preset file supplies examples and no per-product source for either field.

| Field | Records | Decision | Evidence needed for reconsideration |
| --- | ---: | --- | --- |
| `common_vial_strength` | 70 | Keep withdrawn | Dated, product-specific listings and a defined sample supporting a frequency claim |
| `typical_reconstitution_volume` | 70 | Keep withdrawn | Product-specific documentation and a defined basis for calling a volume typical |

The original timestamps remain intact. The reference amount retains its separate community classification. A future review should distinguish an individual listing from a claim about what is typical across listings.

## Certificate records

This review checked the repository records and public pages. It did not authenticate individual laboratory reports. No date applies to an entire vendor's inventory.

| Record | Finding | Decision |
| --- | --- | --- |
| [Amino Club](https://aminoclub.com/) | The stored record describes lot matching. The public response provided no usable certificate information during this check. | Retain lot-specific scope. |
| [ABSIM](https://absimpeptides.com/) | The saved product-page evidence lacks a verified issue date. The public request returned HTTP 403. | Keep undated. |
| [Paramount](https://paramountpeptides.com/coa/) | Lookup accepts a lot number or product name. | Retain lot-specific scope. |
| [Peptide Pro](https://peptidepro.io/product-certificates/) | The directory links individual reports. A file path or upload month cannot establish an issue date. | Retain lot-specific scope. |
| [BioLongevity](https://biolongevitylabs.com/coa) | A public batch library exists. The referral-only record has no authenticated report on file. | Keep the record outside the dated evidence set pending review of a specific report. |

For a future lot review, record the product, lot, issuing laboratory, report identifier, issue date and source together. Preserve the distinction between vendor statements and independently verified results.

## Reproduction

Run `npm run audit:evidence -- --json` to list every affected slug and field under `reviewQueue`. The release check uses `--check` to fail on publication findings, normative violations or failed evidence floors. The raw report retains all exclusions.

The methods comparison against american-peptide-org at `fea68c1` matched 207 reconstitution cases, 150 pharmacokinetic cases and four shared constants. The external source pin `d35605d664` predates six changes. Threshold equality alone cannot establish full implementation parity. The external reference requires its own review before advancing that pin.
