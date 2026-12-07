import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  CATALOG_COUNT,
  CATALOG_COUNT_ROUNDED,
  CATEGORY_COUNT,
  CATEGORIES,
  LISTED_PEPTIDES,
  TOTAL_PEPTIDE_RECORDS,
  PEPTIDES,
} from '@/lib/peptides'
import { RESEARCH_AREAS_MAPPED_COUNT, RESEARCH_AREAS, getPeptidesForArea } from '@/lib/research-areas'
import { llmsFullMarkdown, llmsIndexMarkdown } from '@/lib/llms'

// Catalog counts have one source: the constants in src/lib/peptides.ts (and
// RESEARCH_AREAS_MAPPED_COUNT, derived from the same records). Pages, metadata
// and the machine surfaces render those constants. This test fails when a
// count is typed into copy as a number instead ("Browse 120 peptides"), since
// such a number drifts the day a monograph is added.

const ROOT = join(__dirname, '..', '..')
const SCANNED = ['src/app', 'src/components', 'src/lib', 'public']
const TEXT_FILE = /\.(tsx?|mdx?|txt|json|webmanifest)$/
const SKIP = /(\.test\.tsx?|\/peptides\.ts|\/data\/|\.generated\.)/

// A number of 20 or more (optionally "+" or "~") directly qualifying a catalog
// noun: "116 peptides", "100+ research compounds", "14 research areas".
const LITERAL_COUNT =
  /[~≈]?\b([2-9]\d|[1-9]\d{2})\+?[ -](?:research |catalog |verified |peptide )?(?:peptides|compounds|monographs|entries|research areas|categories)\b/gi

// Counts that are not ours (another vendor's range), with the reason.
const ALLOWED: Array<[file: string, text: string]> = [
  ['src/lib/vendors.ts', '~40-compound'], // a vendor's own catalog size, in a comment
]

function files(dir: string): string[] {
  let out: string[] = []
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const name of entries) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out = out.concat(files(path))
    else if (TEXT_FILE.test(name)) out.push(path)
  }
  return out
}

describe('catalog counts', () => {
  it('derives every exported count from the records', () => {
    expect(CATALOG_COUNT).toBe(LISTED_PEPTIDES.length)
    expect(TOTAL_PEPTIDE_RECORDS).toBe(PEPTIDES.length)
    expect(CATEGORY_COUNT).toBe(CATEGORIES.length)
    expect(CATALOG_COUNT_ROUNDED).toBe(`${Math.floor(CATALOG_COUNT / 10) * 10}+`)
    expect(RESEARCH_AREAS_MAPPED_COUNT).toBe(
      new Set(RESEARCH_AREAS.flatMap((a) => getPeptidesForArea(a).map((p) => p.slug))).size,
    )
    expect(RESEARCH_AREAS_MAPPED_COUNT).toBeLessThanOrEqual(CATALOG_COUNT)
  })

  it('renders the live count in llms.txt and llms-full.txt', () => {
    expect(llmsIndexMarkdown()).toContain(`catalog of ${CATALOG_COUNT} research peptides`)
    expect(llmsFullMarkdown()).toContain(`${CATALOG_COUNT} research peptides`)
  })

  it('has no catalog count typed into copy as a literal', () => {
    const hits: string[] = []
    for (const dir of SCANNED) {
      for (const path of files(join(ROOT, dir))) {
        const rel = relative(ROOT, path)
        if (SKIP.test('/' + rel)) continue
        const text = readFileSync(path, 'utf8')
        for (const m of text.matchAll(LITERAL_COUNT)) {
          if (ALLOWED.some(([f, t]) => f === rel && m[0].includes(t))) continue
          const line = text.slice(0, m.index).split('\n').length
          hits.push(`${rel}:${line}: "${m[0]}" (render CATALOG_COUNT / CATALOG_COUNT_ROUNDED from @/lib/peptides)`)
        }
      }
    }
    expect(hits).toEqual([])
  })
})
