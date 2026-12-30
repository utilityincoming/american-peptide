import { useState } from 'react'
import Link from 'next/link'
import type { AgentSource } from '@/lib/agent-source-records'
import { answerStructures, comparisonFor } from '../research-atlas/structures/handoffs'
import { names, pairHref, timelinePath, type Entry } from '../research-atlas/structures/models'

const link = 'inline-flex min-h-11 items-center gap-1 font-medium text-accent hover:underline underline-offset-4'
const tab = { target: '_blank', rel: 'noopener noreferrer' }

function Picker({ records }: { records: Entry[] }) {
  const [pair, setPair] = useState([records[0], records[1]])
  function choose(index: number, id: string) {
    const entry = records.find(m => m.pdb === id)
    if (!entry) return
    setPair(current => current[1 - index] === entry
      ? [...current].reverse()
      : current.map((m, i) => i === index ? entry : m))
  }
  return (
    <div className="mt-2">
      {records.length > 2 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {pair.map((entry, i) => (
            <label key={i} className="grid min-w-0 gap-1 text-xs font-medium">
              Structure {i ? 'B' : 'A'}
              <select className="min-h-11 w-full min-w-0 rounded-md border border-hairline-strong bg-surface px-2 text-base"
                value={entry.pdb} onChange={event => choose(i, event.target.value)}>
                {records.map(m => <option key={m.pdb} value={m.pdb}>{m.pdb} · {m.receptor}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}
      <Link className={link} prefetch={false} {...tab} href={pairHref(pair.map(m => m.pdb))}>
        Compare {pair[0].pdb} and {pair[1].pdb} in 3D ↗
      </Link>
    </div>
  )
}

export default function AnswerStructures({ sources }: { sources: AgentSource[] }) {
  const records = answerStructures(sources)
  if (!records.length) return null
  const partner = records.length === 1 && comparisonFor(records[0])
  return (
    <section aria-label="Structural atlas" className="mt-5 rounded-xl border border-hairline bg-panel px-3 py-3 sm:px-4">
      <h2 className="font-serif text-xl leading-tight">Structures from cited papers</h2>
      <p className="mt-1 text-xs leading-relaxed text-ink-muted">Each record links to the experiment and its publication history. Links open in a new tab.</p>
      <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
        {records.map(m => (
          <li key={m.pdb} className="pt-3">
            <p className="font-semibold">{names[m.slug]} · {m.receptor}</p>
            <p className="mt-1 text-xs tabular-nums text-ink-muted">{m.method} · {m.resolution} Å · PMID {m.pmid}</p>
            <div className="flex flex-wrap items-center gap-x-5">
              <a className={link} {...tab} href={'https://www.rcsb.org/structure/' + m.pdb}>PDB {m.pdb} ↗</a>
              <Link className={link} {...tab} prefetch={false} href={timelinePath + '?pdb=' + m.pdb + '#structure-details'}>
                {m.pdb} timeline ↗
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {records.length > 1 && <Picker key={records.map(r => r.pdb).join()} records={records} />}
      {partner && (
        <div className="mt-3">
          <p className="text-xs leading-relaxed text-ink-muted">
            Related atlas record from {partner.other.pmid === records[0].pmid ? 'the same' : 'a separate'} paper · {names[partner.other.slug]} · {partner.other.receptor} · PMID {partner.other.pmid}
          </p>
          <Link className={link} {...tab} prefetch={false} href={partner.href}>
            Compare {records[0].pdb} and {partner.other.pdb} in 3D ↗
          </Link>
        </div>
      )}
    </section>
  )
}
