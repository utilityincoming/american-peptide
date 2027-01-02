# Contributing to AmericanPeptide.com

[Suggest a citation correction](https://github.com/utilityincoming/american-peptide/issues/new?template=citation-correction.yml)
with the compound slug, field, current value, proposed value and source URL.
Prefer the primary publication, registry record or regulator's decision. Include
a page or table number where possible. Issues are public. Use the
[contact form](https://americanpeptide.com/about/contact) for private reports.

Original catalog content is CC BY 4.0. Application code is all rights reserved
except where separately licensed. See [LICENSE](LICENSE).

## Verify documentation

With Node.js 24+, run `npm ci`, then
`node scripts/capture-catalog.mjs` to refresh the full developer example,
then `npm test`. The test replays the capture time for the request timestamp.
Run `npm run lint` and `npm run build` before publishing.

## Merge titles

Squash-merge with the finished pull request title. Do not leave auto-merge
set to an early WIP commit title. The squash subject on `main` should match
what shipped, so `git log` stays usable for review and rollback.

## Publish a dataset release

1. Run `node scripts/capture-catalog.mjs YYYY.MM.DD "Summary of changes"`
   with the release date. The script captures the unpaginated API, freezes
   the field dictionary and updates CITATION.cff. Existing release directories
   cannot be overwritten.
2. Import the dated manifest in `src/app/data/releases.ts` and prepend it to
   `releases`. Keep all older manifests and downloads. Review the listed
   count in `src/app/developers/page.tsx` if the curated collection changed.
3. Check the archive page and all formats, validate CITATION.cff against
   the [CFF schema](https://citation-file-format.github.io/1.2.0/schema.json),
   and commit. From the published commit run
   `gh release create data-YYYY.MM.DD public/data/YYYY.MM.DD/catalog.* --target "$(git rev-parse HEAD)" --notes "https://americanpeptide.com/data/YYYY.MM.DD"`
   with the same date. Never move a published dataset tag.

With the site running, use `PARITY_BASE_URL=http://localhost:3000 npm test -- src/app/data/snapshot.http.test.ts`
to compare the rendered example with the live API and verify every download.
