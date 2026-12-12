'use client'
import { useMemo, useState } from 'react'
import { audit, dossier, fixtures, groups, weights } from './audit'
import { download } from '../download'
import ui from '../utility.module.css'
export default function Bench() {
  const [snapshot, setSnapshot] = useState<string>(Object.values(fixtures)[0])
  const [target, setTarget] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All')
  const result = useMemo(() => audit(snapshot, target), [snapshot, target])
  const visible = result.findings.filter((f) => filter === 'All' || f.severity === filter)
  async function save(format: string) {
    try {
      const { data, markdown } = await dossier(snapshot, target)
      const name = 'readiness-' + data.timestamp.slice(0, 10)
      if (format === 'JSON') download(name + '.json', JSON.stringify(data, null, 2), 'application/json')
      else download(name + '.md', markdown, 'text/markdown')
      setError('')
    } catch {
      setError('SHA-256 export requires a secure browser connection.')
    }
  }
  function load(text: string) {
    setSnapshot(text)
    setFilter('All')
    setError('')
  }
  return (
    <>
      <div className={ui.split}>
        <section>
          <h2>Storefront snapshot</h2>
          <label>
            Load a draft
            <select
              value={
                Object.keys(fixtures).find((k) => fixtures[k as keyof typeof fixtures] === snapshot) ??
                ''
              }
              onChange={(e) => load(fixtures[e.target.value as keyof typeof fixtures])}
            >
              <option disabled value="">
                Custom snapshot
              </option>
              {Object.keys(fixtures).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Target URL · optional
            <input
              type="url"
              placeholder="https://example.org/catalog/"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
          <label>
            HTML, Markdown or text
            <textarea
              spellCheck={false}
              rows={10}
              value={snapshot}
              onChange={(e) => load(e.target.value)}
            />
          </label>
          <div className={ui.bar}>
            <label className={ui.upload}>
              Upload snapshot
              <input
                type="file"
                accept=".html,.md,.txt"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file)
                    try {
                      load(await file.text())
                    } catch {
                      setError('Could not read this snapshot.')
                    }
                }}
              />
            </label>
            <button onClick={() => load('')}>Clear</button>
          </div>
          <p>
            Checked locally as you edit. URLs are used only for path resolution and report metadata. Link
            availability is unverified.
          </p>
        </section>
        <section>
          <div className={ui.bar}>
            <h2>Readiness</h2>
            <small>Rules v{result.version}</small>
          </div>
          <div className={ui.score} aria-live="polite">
            <strong>{result.score}</strong> / 100 <b data-level="blocker">{result.blockers} blockers</b>
          </div>
          {groups.map((g, i) => (
            <div key={g} className={ui.gauge}>
              <div className={ui.bar}>
                <span>
                  {g} · {weights[i]}%
                </span>
                <b>{result.scores[i]}</b>
              </div>
              <progress max={100} value={result.scores[i]} />
            </div>
          ))}
          <p>
            Each category starts at 100 and stops at zero. Each blocker costs 50 points, review 20 and
            info 5. The total is the weighted average.
          </p>
          <p>These heuristic checks cannot predict underwriting or ad platform approval.</p>
          <div className={ui.bar}>
            {['JSON', 'Markdown'].map((f) => (
              <button key={f} disabled={!snapshot.trim()} onClick={() => save(f)}>
                Export {f}
              </button>
            ))}
          </div>
        </section>
      </div>
      {error && <p role="alert">{error}</p>}
      <section>
        <div className={ui.bar}>
          <h2>Findings · {visible.length}</h2>
          <div className={ui.bar}>
            {['All', 'blocker', 'review', 'info'].map((level) => (
              <button key={level} aria-pressed={filter === level} onClick={() => setFilter(level)}>
                {level}
              </button>
            ))}
          </div>
        </div>
        <p>
          Lots found — {result.lots.join(', ') || 'None'}
          <br />
          COA references — {result.links.join(', ') || 'None'}
        </p>
        {visible.length ? (
          <div className={ui.scroll}>
            <table>
              <thead>
                <tr>
                  {['Line', 'Severity', 'Category', 'Match', 'Suggested edit'].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((f, i) => (
                  <tr key={i}>
                    <td>{f.line ?? '—'}</td>
                    <td data-level={f.severity}>{f.severity}</td>
                    <td>{f.category}</td>
                    <td>{f.excerpt}</td>
                    <td>{f.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No matching findings.</p>
        )}
      </section>
    </>
  )
}
