import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Lock } from 'lucide-react'
import { PEPTIDES } from '@/lib/peptides'
import { studyCompounds } from '@/lib/connected-citations'
import ResearchLibrary from './ResearchLibrary'
import './workspace.css'

// Send the same small set of maps to every browser. Fetching individual
// images for mapped studies would disclose which compounds are saved.
const thumbnails = Object.fromEntries(studyCompounds.map(slug => {
  const svg = readFileSync(join(process.cwd(), 'public/graphics/atlas', slug + '-thumb.svg'))
  return [slug, 'data:image/svg+xml;base64,' + svg.toString('base64')]
}))

export default function WorkspacePage() {
  return (
    <div className="saved-workspace min-h-screen bg-surface text-ink">
      <section className="directory-band">
        <div className="md:max-w-[64%]">
          <p className="directory-label">Saved workspace</p>
          <h1>Your research workspace</h1>
          <p>Keep compounds, comparisons and sources together.</p>
          <p className="mt-3 flex items-center gap-2 text-sm text-[var(--crest-wave)]">
            <Lock aria-hidden="true" className="size-4" /> Saved in this browser only
          </p>
        </div>
        <svg className="directory-art" aria-hidden="true" viewBox="0 0 400 200" fill="none" stroke="var(--crest-wave)" strokeLinejoin="round">
          {Array.from({ length: 13 }, (_, i) => (
            <path key={i} d={`M2 ${90 + i * 4}Q90 ${20 + i * 5} 185 ${105 + i * 3}T390 ${91 + i * 3}`} opacity=".64" />
          ))}
          <circle cx="200" cy="100" r="92" strokeDasharray="2 6" strokeWidth="3" opacity=".6" />
          <g fill="var(--crest-paper)" strokeWidth="2.3">
            <path d="M96 69Q150 42 200 70Q250 42 304 69V168Q250 145 200 172Q150 145 96 168Z" />
            <path d="M105 51Q164 26 200 58Q236 26 295 51V153Q239 126 200 161Q161 126 105 153Z" stroke="var(--ink)" />
            <path d="M200 58V161" />
            <path d="M247 42V107L260 94L273 107V43" stroke="var(--crest-coral)" fill="var(--crest-coral)" />
          </g>
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} transform={`translate(0 ${i * 10})`} d="M122 70Q153 59 184 76M216 76Q225 70 237 69" strokeWidth="1.7" />
          ))}
        </svg>
      </section>
      <ResearchLibrary thumbnails={thumbnails} names={Object.fromEntries(PEPTIDES.map(p => [p.slug, p.name]))} />
    </div>
  )
}
