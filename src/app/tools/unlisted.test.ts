import { globSync, readFileSync, statSync } from 'node:fs'
import { expect, it } from 'vitest'
import sitemap from '../sitemap'

const slugs = ['merchant-policy-readiness-bench', 'vendor-launch-economics-sandbox']
it.each(slugs)('includes one dated sitemap entry for %s', (slug) => {
  const matches = sitemap().filter((route) => route.url === 'https://americanpeptide.com/tools/' + slug)
  expect(matches).toHaveLength(1)
  expect(new Date(matches[0].lastModified!).getTime()).toBeGreaterThan(0)
})
it('keeps utility slugs out of links and discovery registries', () => {
  const offenders: string[] = []
  for (const path of globSync('**/*.{ts,tsx,js,jsx,mjs,cjs,json,html,md,mdx,txt,xml}', {
    exclude: ['node_modules/**', '.next/**', 'coverage/**'],
  })) {
    if (path === 'src/app/sitemap.ts' || path === 'src/app/tools/unlisted.test.ts') continue
    if (!statSync(path).isFile()) continue
    const text = readFileSync(path, 'utf8')
    for (const slug of slugs) {
      if (!text.includes(slug)) continue
      // Allow only the two path constants in the post-build discovery test.
      if (
        path === 'scripts/smoke-discovery.mjs' &&
        !text.replace("  '/tools/" + slug + "',", '').includes(slug)
      )
        continue
      const source =
        path === `src/app/tools/${slug}/page.tsx`
          ? text.replace(`canonical: 'https://americanpeptide.com/tools/${slug}'`, '')
          : text
      if (source.includes(slug)) offenders.push(path)
    }
  }
  expect(offenders).toEqual([])
})
