// Main-thread client for the COA PDF worker. Validates, transfers the buffer,
// enforces the timeout, and terminates the worker on finish/timeout/cancel.
// Never throws: every outcome is a CoaPdfResult.

import { fail, type CoaPdfResult, type WorkerRequest, type WorkerResponse } from './coa-pdf-protocol'
import { COA_EXTRACTION_TIMEOUT_MS, MAX_COA_PAGES, validatePdfBuffer } from './coa-validation'

export interface WorkerLike {
  postMessage(msg: WorkerRequest, transfer: Transferable[]): void
  terminate(): void
  onmessage: ((ev: MessageEvent<WorkerResponse>) => void) | null
  onerror: ((ev: unknown) => void) | null
}

export interface ExtractOptions {
  signal?: AbortSignal
  timeoutMs?: number
  maxPages?: number
  onProgress?: (page: number, total: number) => void
  /** Injected in tests. Defaults to the bundled module worker. */
  createWorker?: () => WorkerLike
  name?: string
}

function defaultWorker(): WorkerLike {
  return new Worker(new URL('../workers/coa-pdf.worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike
}

let nextId = 1

/**
 * Extract text from a PDF in a dedicated worker. `buffer` is transferred, so
 * it is detached afterwards: pass a copy if the caller still needs the bytes.
 */
export function extractPdfTextInWorker(buffer: ArrayBuffer, opts: ExtractOptions = {}): Promise<CoaPdfResult> {
  const check = validatePdfBuffer(buffer, opts.name)
  if (!check.ok) {
    return Promise.resolve({ ok: false, code: check.code === 'not_pdf' ? 'corrupt' : 'invalid', error: check.error })
  }
  if (opts.signal?.aborted) return Promise.resolve(fail('cancelled'))

  return new Promise<CoaPdfResult>((resolve) => {
    let worker: WorkerLike
    try {
      worker = (opts.createWorker ?? defaultWorker)()
    } catch {
      resolve(fail('unavailable'))
      return
    }
    const id = nextId++
    let done = false
    const finish = (result: CoaPdfResult) => {
      if (done) return
      done = true
      clearTimeout(timer)
      opts.signal?.removeEventListener('abort', onAbort)
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
      resolve(result)
    }
    const onAbort = () => finish(fail('cancelled'))
    const timer = setTimeout(() => finish(fail('timeout')), opts.timeoutMs ?? COA_EXTRACTION_TIMEOUT_MS)
    opts.signal?.addEventListener('abort', onAbort, { once: true })

    worker.onmessage = (ev) => {
      const msg = ev.data
      if (!msg || msg.id !== id) return
      if (msg.type === 'progress') opts.onProgress?.(msg.page, msg.total)
      else if (msg.type === 'result') finish(msg.result)
    }
    worker.onerror = () => finish(fail('unavailable'))
    try {
      worker.postMessage({ type: 'extract', id, buffer, maxPages: opts.maxPages ?? MAX_COA_PAGES }, [buffer])
    } catch {
      finish(fail('unavailable'))
    }
  })
}
