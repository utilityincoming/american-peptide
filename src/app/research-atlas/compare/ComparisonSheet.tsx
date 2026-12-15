import { useState } from 'react'
import { Download } from 'lucide-react'
import type { Molecule } from '@/lib/map-summary'

export default function ComparisonSheet({ pair, href }: { pair: Molecule[]; href: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function download() {
    setError(false)
    setBusy(true)
    try {
      const { downloadSheet } = await import('./download-sheet')
      await downloadSheet(pair, href)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button className="reference-link" disabled={busy} aria-busy={busy} onClick={download}><Download size={16} /> Download sheet</button>
      {error && <p role="alert">Could not load both maps. Please try again.</p>}
    </>
  )
}
