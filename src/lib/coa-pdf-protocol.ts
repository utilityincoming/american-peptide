// Message protocol and extraction core for the COA PDF worker
// (src/workers/coa-pdf.worker.ts). The core takes pdfjs as a parameter so it
// can be tested with a mocked document/page API.
//
//   main ──{type:'extract', id, buffer(transferred), maxPages}──▶ worker
//   worker ──{type:'progress', id, page, total}──▶ main   (0..n times)
//   worker ──{type:'result', id, result}──▶ main          (exactly once)
//
// The main thread owns the timeout: on expiry or cancel it terminates the worker.

import { MAX_COA_PAGES, SCANNED_PDF_MIN_NON_WS_CHARS } from './coa-validation'

export type CoaPdfErrorCode =
  | 'encrypted'
  | 'corrupt'
  | 'scanned'
  | 'too_many_pages'
  | 'timeout'
  | 'cancelled'
  | 'invalid'
  | 'unavailable'

export type CoaPdfResult =
  | { ok: true; text: string; nonWsCount: number; pages: number; totalPages: number }
  | { ok: false; code: CoaPdfErrorCode; error: string; totalPages?: number }

export interface ExtractRequest {
  type: 'extract'
  id: number
  buffer: ArrayBuffer
  maxPages: number
}
export type WorkerRequest = ExtractRequest

export type WorkerResponse =
  | { type: 'progress'; id: number; page: number; total: number }
  | { type: 'result'; id: number; result: CoaPdfResult }

/** The slice of pdfjs-dist this module needs. */
export interface PdfjsLike {
  getDocument(src: { data: Uint8Array; stopAtErrors?: boolean }): {
    promise: Promise<PdfDocLike>
    destroy(): Promise<void>
  }
}
export interface PdfDocLike {
  numPages: number
  getPage(n: number): Promise<{ getTextContent(): Promise<{ items: unknown[] }> }>
}

export const COA_PDF_MESSAGES: Record<CoaPdfErrorCode, string> = {
  encrypted: 'This PDF is password-protected. Remove the password (print to PDF) or paste the COA text.',
  corrupt: 'This PDF is damaged or not a valid PDF. Re-download it from the lab or paste the COA text.',
  scanned:
    'This PDF has no selectable text (it looks like a scanned image). Paste the COA text, use a text-based COA, or enter the key figures manually.',
  too_many_pages: `This PDF is too long for a COA. Only files up to ${MAX_COA_PAGES} pages are read. Upload just the certificate pages.`,
  timeout: 'Reading this PDF took too long and was stopped. Try a smaller, text-based PDF or paste the COA text.',
  cancelled: 'PDF reading was cancelled.',
  invalid: 'That file could not be read as a COA.',
  unavailable: 'PDF reading is not available in this browser. Paste the COA text instead.',
}

export function fail(code: CoaPdfErrorCode, totalPages?: number): CoaPdfResult {
  return totalPages === undefined
    ? { ok: false, code, error: COA_PDF_MESSAGES[code] }
    : { ok: false, code, error: COA_PDF_MESSAGES[code], totalPages }
}

export function classifyPdfError(err: unknown): CoaPdfErrorCode {
  const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : ''
  if (name === 'PasswordException') return 'encrypted'
  return 'corrupt'
}

function itemText(item: unknown): string {
  return item && typeof item === 'object' && 'str' in item ? String((item as { str: unknown }).str) : ''
}

/**
 * Extract text page by page. Rejects documents over maxPages up front rather
 * than silently truncating a certificate. Never throws.
 */
export async function extractWithPdfjs(
  pdfjs: PdfjsLike,
  buffer: ArrayBuffer,
  opts: { maxPages?: number; onProgress?: (page: number, total: number) => void } = {},
): Promise<CoaPdfResult> {
  const maxPages = opts.maxPages ?? MAX_COA_PAGES
  let task: ReturnType<PdfjsLike['getDocument']>
  try {
    task = pdfjs.getDocument({ data: new Uint8Array(buffer) })
  } catch (err) {
    return fail(classifyPdfError(err))
  }
  try {
    const doc = await task.promise
    const total = doc.numPages
    if (!Number.isFinite(total) || total < 1) return fail('corrupt')
    if (total > maxPages) return fail('too_many_pages', total)
    const pages: string[] = []
    for (let i = 1; i <= total; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      pages.push(content.items.map(itemText).join(' '))
      opts.onProgress?.(i, total)
    }
    const text = pages.join('\n').trim()
    const nonWsCount = text.replace(/\s+/g, '').length
    if (nonWsCount < SCANNED_PDF_MIN_NON_WS_CHARS) return fail('scanned', total)
    return { ok: true, text, nonWsCount, pages: total, totalPages: total }
  } catch (err) {
    return fail(classifyPdfError(err))
  } finally {
    try {
      await task.destroy()
    } catch {
      /* already torn down */
    }
  }
}

/** Worker-side message handler, separated from `self` for testing. */
export async function handleWorkerRequest(
  pdfjs: PdfjsLike,
  msg: WorkerRequest,
  post: (res: WorkerResponse) => void,
): Promise<void> {
  if (!msg || msg.type !== 'extract' || !(msg.buffer instanceof ArrayBuffer)) {
    post({ type: 'result', id: msg?.id ?? -1, result: fail('invalid') })
    return
  }
  const result = await extractWithPdfjs(pdfjs, msg.buffer, {
    maxPages: msg.maxPages,
    onProgress: (page, total) => post({ type: 'progress', id: msg.id, page, total }),
  })
  post({ type: 'result', id: msg.id, result })
}
