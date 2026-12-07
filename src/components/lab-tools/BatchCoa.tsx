'use client'

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { extractPdfTextInWorker } from '@/lib/coa-pdf'
import { validateCoaFile, validatePdfBuffer } from '@/lib/coa-validation'
import { signalsForText, type PolicyFlags } from '@/lib/lab-tools/signals'
import type { CoaPeptide } from '@/lib/coa-core'
import { ATTRIBUTION, rowsToCsv } from '@/lib/research-workspace/sequence'
import MethodsPanel from '@/components/research-workspace/MethodsPanel'
import { TRUST_RUBRIC } from '@/lib/vendor-trust'

interface Block {
  id: string
  label: string
  text: string
  note: string
}

export default function BatchCoa({ coaCatalog }: { coaCatalog: CoaPeptide[] }) {
  const [raw, setRaw] = useState('')
  const [files, setFiles] = useState<Block[]>([])
  const [busy, setBusy] = useState(false)
  const [fileError, setFileError] = useState('')
  const [progress, setProgress] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  useEffect(() => () => abortRef.current?.abort(), [])
  const [policies, setPolicies] = useState<PolicyFlags>({ reshipPolicy: false, refundPolicy: false })
  const deferred = useDeferredValue(raw)
  const stamped = new Date().toISOString()

  const blocks = useMemo(() => {
    const pasted = deferred
      .split(/\n---\n/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((text, index) => ({ id: `paste-${index}`, label: `Paste ${index + 1}`, text, note: 'pasted text' }))
    return [...pasted, ...files]
  }, [deferred, files])

  const rows = useMemo(
    () => blocks.map((block) => ({ block, scored: signalsForText(block.text, policies, coaCatalog) })),
    [blocks, policies, coaCatalog],
  )

  const average = rows.length
    ? Math.round(rows.reduce((sum, row) => sum + row.scored.sourcingScore, 0) / rows.length)
    : null

  async function onFiles(list: FileList | null) {
    if (!list?.length) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setBusy(true)
    setFileError('')
    const next: Block[] = []
    const errors: string[] = []
    for (const file of Array.from(list).slice(0, 8)) {
      if (controller.signal.aborted) break
      const check = validateCoaFile(file)
      if (!check.ok) {
        errors.push(check.error)
        continue
      }
      try {
        if (check.kind === 'pdf') {
          const buffer = await file.arrayBuffer()
          const bytes = validatePdfBuffer(buffer, file.name)
          if (!bytes.ok) {
            errors.push(bytes.error)
            continue
          }
          const result = await extractPdfTextInWorker(buffer, {
            signal: controller.signal,
            name: file.name,
            onProgress: (page, total) => setProgress(`${file.name}: page ${page} of ${total}`),
          })
          if (result.ok) {
            next.push({ id: `${file.name}-${file.size}`, label: file.name, text: result.text, note: 'PDF text extracted in the browser. Not uploaded.' })
          } else if (result.code === 'scanned') {
            next.push({
              id: `${file.name}-${file.size}`,
              label: file.name,
              text: '',
              note: 'PDF had almost no text layer. Treated as a scan, not scored as a readable COA. Paste its text to score it.',
            })
          } else if (result.code !== 'cancelled') {
            errors.push(`${file.name}: ${result.error}`)
          }
        } else {
          next.push({
            id: `${file.name}-${file.size}`,
            label: file.name,
            text: await file.text(),
            note: 'Text file read in the browser.',
          })
        }
      } catch {
        errors.push(`Could not read ${file.name}.`)
      }
    }
    if (abortRef.current === controller) abortRef.current = null
    if (controller.signal.aborted) return
    setFileError(errors.join(' '))
    setFiles((current) => [...current, ...next].slice(0, 12))
    setProgress('')
    setBusy(false)
  }

  function exportMarkdown() {
    const lines = [
      '# COA batch review',
      '',
      `Reviewed at ${stamped}.`,
      '',
      'This is a transparency reading of supplied documents. It is not a purchase recommendation and not a lab result.',
      '',
      ...rows.flatMap(({ block, scored }) => [
        `## ${block.label}`,
        '',
        `- Source note: ${block.note}`,
        `- COA checklist: ${scored.report.score.points}/${scored.report.score.max} (${scored.report.score.grade})`,
        `- Sourcing signals: ${scored.sourcingScore}/100`,
        `- Missing signals: ${scored.missing.join(', ') || 'none of the five'}`,
        `- Readable certificate: ${scored.unrecognized ? 'no' : 'yes'}`,
        '',
      ]),
      ATTRIBUTION,
    ]
    download('coa-batch.md', lines.join('\n'), 'text/markdown')
  }

  function exportCsv() {
    const csv = rowsToCsv(
      ['label', 'source_note', 'coa_points', 'coa_max', 'grade', 'sourcing_score', 'missing', 'reviewed_at'],
      rows.map(({ block, scored }) => [
        block.label,
        block.note,
        String(scored.report.score.points),
        String(scored.report.score.max),
        scored.report.score.grade,
        String(scored.sourcingScore),
        scored.missing.join('; '),
        stamped,
      ]),
    )
    download('coa-batch.csv', csv, 'text/csv')
  }

  return (
    <div className="space-y-6">
      <label className="block text-sm" htmlFor="coa-batch">
        Paste one or more COAs. Separate reports with a line that is only <span className="font-mono">---</span>.
        <textarea
          id="coa-batch"
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
          rows={8}
          className="mt-2 w-full rounded-xl border border-hairline bg-fill p-3 font-mono text-xs"
          placeholder="Certificate of Analysis…"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="rounded-lg border border-hairline px-3 py-1.5">
          Add PDF or text files
          <input type="file" accept=".pdf,.txt,application/pdf,text/plain" multiple className="sr-only" onChange={(event) => onFiles(event.target.files)} />
        </label>
        {busy && <span role="status">{progress ? `Reading ${progress}…` : 'Reading files…'}</span>}
        {fileError && <span role="alert" className="text-rose-300">{fileError}</span>}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={policies.reshipPolicy} onChange={(event) => setPolicies((p) => ({ ...p, reshipPolicy: event.target.checked }))} />
          Reship policy is published
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={policies.refundPolicy} onChange={(event) => setPolicies((p) => ({ ...p, refundPolicy: event.target.checked }))} />
          Refund policy is published
        </label>
      </div>
      <p className="text-xs text-ink-subtle">Policy boxes apply to every report in this batch. A COA does not prove a shipping policy, so those points stay off until you check them.</p>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-hairline p-8 text-center text-sm text-ink-subtle">No reports yet.</p>
      ) : (
        <>
          <p className="text-sm text-ink/70">
            {rows.length} report{rows.length === 1 ? '' : 's'}. Mean sourcing score {average}/100. That mean is a summary of this batch, not a ranking of suppliers.
          </p>
          <div className="flex gap-2">
            <button type="button" className="rounded-lg border border-hairline px-3 py-1.5 text-sm" onClick={exportMarkdown}>Download markdown</button>
            <button type="button" className="rounded-lg border border-hairline px-3 py-1.5 text-sm" onClick={exportCsv}>Download CSV</button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-hairline">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-fill text-xs uppercase tracking-wide text-ink-subtle">
                <tr>
                  <th className="px-3 py-2">Report</th>
                  <th className="px-3 py-2">COA checklist</th>
                  <th className="px-3 py-2">Sourcing signals</th>
                  <th className="px-3 py-2">Missing</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ block, scored }) => (
                  <tr key={block.id} className="border-t border-hairline">
                    <td className="px-3 py-2">
                      <p className="font-medium">{block.label}</p>
                      <p className="text-xs text-ink-subtle">{block.note}</p>
                      {scored.unrecognized && <p className="text-xs text-amber-200">Not enough text to read as a certificate.</p>}
                    </td>
                    <td className="px-3 py-2">{scored.report.score.points}/{scored.report.score.max} · {scored.report.score.grade}</td>
                    <td className="px-3 py-2">{scored.sourcingScore}/100</td>
                    <td className="px-3 py-2 text-ink/70">{scored.missing.join(', ') || 'None of the five signals'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <MethodsPanel items={[
        { term: 'COA checklist', text: 'analyzeCoa() from the COA decoder. It grades pasted text for purity, mass spec, content, water, counterion, endotoxin, lot, and methods. It does not read a scan.' },
        { term: 'Sourcing score', text: `trustScore() with the published weights: ${TRUST_RUBRIC.map((row) => `${row.label} ${row.pts}`).join(', ')}. Independent testing is credited only when the text names a third-party lab pattern. Reship and refund are the checkboxes above.` },
        { term: 'What this is not', text: 'Not a vendor ranking, not a purity assay, and not an offer to sell.' },
      ]} />
    </div>
  )
}

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}
