import { useState } from 'react'
import Link from 'next/link'
import { Star } from 'lucide-react'
import SaveResearch from '@/components/SaveResearch'
import type { LatestResearch } from '@/lib/freshness'
import { markSeen, removeWatch } from '@/lib/workspace'
import { entryHref } from '@/lib/research-library'

export default function CompoundRow({ slug, name, seen }: { slug: string; name: string; seen: string[] }) {
  const [research, setResearch] = useState<LatestResearch | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function checkResearch() {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/freshness?slugs=' + encodeURIComponent(slug))
      if (!response.ok) throw new Error()
      const result = (await response.json()).results?.[0]
      if (result?.slug !== slug || !Array.isArray(result.trials) || !Array.isArray(result.articles)) throw new Error()
      setResearch(result)
    } catch {
      setError('Research updates are unavailable. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  function save(change: () => void) {
    try {
      change()
      setError('')
    } catch {
      setError('Update failed. Check your browser storage.')
    }
  }

  const records = research ? [
    ...research.trials.map(t => ({
      kind: 'trial' as const, id: t.nctId, title: t.title,
      meta: [t.status, t.phase, t.nctId].filter(Boolean).join(' · '),
    })),
    ...research.articles.map(a => ({
      kind: 'article' as const, id: a.pmid, title: a.title,
      meta: [a.journal, a.date, 'PMID ' + a.pmid].filter(Boolean).join(' · '),
    })),
  ] : []

  return (
    <div className="library-row">
      <Star className="library-icon" aria-hidden="true" />
      <Link className="library-title" prefetch={false} href={'/catalog/' + slug}>{name}</Link>
      <span className="library-type">Compound</span>
      <details>
        <summary>Watchlist</summary>
        <p>Checking for studies sends only this compound’s identifier to American Peptide.</p>
        <div className="flex flex-wrap gap-x-6">
          <button disabled={loading} onClick={checkResearch}>{loading ? 'Checking…' : 'Check for studies'}</button>
          <Link className="library-action" href="/tools/coa-decoder">Check a COA</Link>
          <button onClick={() => {
            if (window.confirm(`Remove ${name} and its read history? Saved citations will stay in your library.`)) {
              save(() => removeWatch(slug))
            }
          }}>Remove from watchlist</button>
        </div>
        {error && <p role="alert">{error}</p>}
        {research && !records.length && <p role="status">No recent results returned. Sources may be unavailable.</p>}
        <ul>
          {records.map(item => (
            <li key={item.id} className="border-t border-hairline pt-3">
              <a className="text-base text-ink hover:underline" target="_blank" rel="noopener noreferrer"
                href={entryHref({ kind: item.kind, value: item.id })}>
                {!seen.includes(item.id) && <span className="text-accent">New · </span>}{item.title}
              </a>
              <p>{item.meta}</p>
              <SaveResearch kind={item.kind} value={item.id} title={item.title} />
            </li>
          ))}
        </ul>
        {records.some(record => !seen.includes(record.id)) && (
          <button onClick={() => save(() => markSeen(slug, records.map(item => item.id)))}>Mark all as seen</button>
        )}
      </details>
    </div>
  )
}
