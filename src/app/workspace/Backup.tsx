import { WATCH_LIMIT } from '@/lib/workspace'
import { useState } from 'react'
import { backupJson, MAX_BACKUP_BYTES, previewRestore, restoreWorkspace, type Workspace } from '@/lib/workspace-backup'

export default function Backup({ data, snapshot }: { data: Workspace; snapshot: string }) {
  const [pending, setPending] = useState<{ original: string; merged: Workspace } | null>(null)
  const [message, setMessage] = useState('')

  function download() {
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([backupJson(data)], { type: 'application/json' }))
      link.download = 'american-peptide-workspace.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch {
      setMessage('Unable to export. Check the 4 MB backup limit.')
    }
  }

  function confirm() {
    if (!pending) return
    try {
      restoreWorkspace(pending.original, pending.merged)
      setMessage('Workspace merged. Existing records were kept.')
    } catch {
      setMessage('Merge failed. Check storage and review the latest workspace before retrying.')
    }
    setPending(null)
  }

  return (
    <details className="library-control">
      <summary>Backup and restore</summary>
      <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
        JSON includes your watchlist, read history, library, notes and saved designs.
        Keep this unencrypted file private. Older library backups are accepted.
        Limits are {WATCH_LIMIT} compounds, 12 designs and 500 library entries up to 2 MB.
      </p>
      <div className="flex flex-wrap items-center gap-x-6">
        <button onClick={download}>Download JSON backup</button>
        <label className="min-w-0">Import JSON
          <input type="file" accept=".json" className="block w-full max-w-64 py-2" onChange={async event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            setPending(null)
            setMessage('')
            try {
              if (file.size > MAX_BACKUP_BYTES) throw new Error('Too large')
              const merged = previewRestore(data, await file.text())
              if (backupJson(merged) === backupJson(data)) setMessage('All records are already saved.')
              else setPending({ original: snapshot, merged })
            } catch {
              setMessage('Invalid backup or workspace limit exceeded. No changes made.')
            }
          }} />
        </label>
      </div>
      {pending && (snapshot === pending.original ? (
        <div className="border-t border-hairline py-3">
          <p role="status">
            After merging you will have {pending.merged.watchlist.length} compounds, {pending.merged.entries.length} library entries
            and {pending.merged.designs.length} designs. Distinct note revisions are kept.
          </p>
          <button className="mr-6" onClick={confirm}>Confirm merge</button>
          <button onClick={() => setPending(null)}>Cancel</button>
        </div>
      ) : <p role="alert">Workspace changed. Select the file again for a fresh preview.</p>)}
      <p role="status">{message}</p>
    </details>
  )
}
