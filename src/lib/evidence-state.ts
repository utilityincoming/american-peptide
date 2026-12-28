import { kv } from './kv'
import type { Report } from './evidence-monitor'

export const REPORT_KEY = 'evidence:pubmed:v1'

export async function readReport(): Promise<Report | null> {
  const raw = await kv.get(REPORT_KEY)
  if (!raw) return null
  const report = JSON.parse(raw)
  if (!Array.isArray(report?.findings) || !report.invalidated) throw Error('Invalid monitor state')
  return report
}

export async function citationCacheSafe(body: Record<string, unknown>, savedAt: number) {
  const ids = new Set<string>()
  for (const match of JSON.stringify([body.content, body.sources]).matchAll(/(?:\bPMID["\\:\s]*|pubmed\.ncbi\.nlm\.nih\.gov\/|\bPMID\s*\[)0*(\d{1,9})\b/gi)) ids.add(match[1])
  if (!ids.size) return true
  const report = await readReport()
  if (!report) return true
  if (report.findings.some(row => ids.has(row.id) && row.priority <= 2)) return false
  for (const id of ids) if ((report.invalidated[id] ?? -1) >= savedAt) return false
  return true
}
