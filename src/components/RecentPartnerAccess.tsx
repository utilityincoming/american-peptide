'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { clearRecentCompounds, recentCompounds, rememberCompound } from '@/lib/recent-compounds'
import { IS_APP_BUILD } from '@/lib/platform'
import MindfulPartnerBridge from './MindfulPartnerBridge'

export function RecordCompound({ slug }: { slug: string }) {
  useEffect(() => { if (!IS_APP_BUILD) rememberCompound(slug) }, [slug])
  return null
}

export function RecentPartnerAccess({ names, shared }: { names: Record<string, string>; shared?: string }) {
  const [recent, setRecent] = useState<string[]>([])
  const [selected, setSelected] = useState(shared ?? '')
  useEffect(() => {
    const refresh = () => setRecent(recentCompounds().filter(slug => Object.hasOwn(names, slug)))
    refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [names])
  const choices = shared ? [...new Set([shared, ...recent])] : recent
  if (!choices.length) return <MindfulPartnerBridge variant="resource-hub" />
  const slug = choices.includes(selected) ? selected : choices[0]
  return <section className="bench-panel p-5">
    <h2 className="text-xl font-semibold">{shared ? 'Saved compound link' : 'Recently viewed compounds'}</h2>
    <p className="my-2 text-sm text-ink-muted">Recent views stay in this browser. Bookmark or share the selected compound link to resume on another device.</p>
    <div className="flex flex-wrap items-center gap-3">
      <label>Compound <select className="rounded border border-hairline bg-panel p-2" value={slug} onChange={e => setSelected(e.target.value)}>
        {choices.map(s => <option key={s} value={s}>{names[s]}</option>)}
      </select></label>
      <Link className="underline" href={'/catalog/' + slug}>Open monograph</Link>
      <Link className="underline" href={'/buy?compound=' + slug}>Shareable compound link</Link>
      {recent.length > 0 && <button className="text-sm underline" onClick={() => { clearRecentCompounds(); setRecent([]) }}>Clear history</button>}
    </div>
    <MindfulPartnerBridge variant={shared === slug ? "resource-hub" : "recent"} slug={slug} compoundName={names[slug]} />
  </section>
}
