# Evidence review, December 14, 2026

## Calculator examples

All 70 presets share the October 26 curation date. The 30-day window elapsed for both historical commercial fields on each preset, accounting for all 140 overdue entries. No product-level source accompanies those figures. Keep both fields in the raw audit and out of published evidence. A user can edit an example without changing the evidence record. The calculator and catalog publish only the community reference amount.

Reproduce the inventory with `npm run audit:evidence -- --json`. Inspect `reviewQueue.presets` and `reviewQueue.certificates`. The five missing dates remain raw validation findings. A website check cannot supply an assay date.

## Vendor review

| Source | Observation | Decision |
| --- | --- | --- |
| [Amino Club](https://aminoclub.com/) | The public landing page redirected to researcher verification. | No independent confirmation of a purity percentage. |
| [ABSIM](https://absimpeptides.com/) | The storefront and 19 product destinations returned HTTP 403 from the check environment. | Availability remains unverified. Preserve the links and the undated status. |
| [Paramount](https://paramountpeptides.com/coa/) | The homepage states at least 99% purity. The certificate lookup accepts a lot number or product name. | A marketing statement cannot supply the assay date. |
| [Peptide Pro](https://peptidepro.io/product-certificates/) | [COA9864](https://peptidepro.io/wp-content/uploads/2026/10/COA9864.pdf) lists October 14, 2026 as the issue date for lot SLUBAM-041026. | The date belongs to that lot alone. |
| [BioLongevity](https://biolongevitylabs.com/coa) | The public library indexes individual batches. Its page update date describes the library. | The catalog has no matched assay on file. |

The live partner check reached 59 of 79 destinations. No link met the broken-link criteria. The remaining 20 all returned the same access restriction. See [outbound link checks](outbound-links.md).

## Calculator comparison

The public reference at `utilityincoming/american-peptide-org` revision `fea68c1` points to `d35605d664`. Six later commits touched the monitored files. Against the merged .com revision `17b936a`, all four shared thresholds and 138 arithmetic comparisons passed. The checks cover charge, isoelectric point and hydropathy for plain inputs. Catalog lookup, blend expansion and modification-aware scoring remain specific to .com. A separate reference revision is required to update the pin.
