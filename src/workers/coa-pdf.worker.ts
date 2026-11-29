/// <reference lib="webworker" />
// Dedicated worker: owns pdfjs-dist so PDF parsing never runs on the main thread
// and pdfjs never lands in a page's initial bundle. Started by src/lib/coa-pdf-client.ts.

import { handleWorkerRequest, type PdfjsLike, type WorkerRequest, type WorkerResponse } from '@/lib/coa-pdf-protocol'

const scope = self as unknown as DedicatedWorkerGlobalScope

let pdfjsPromise: Promise<PdfjsLike> | null = null
function loadPdfjs(): Promise<PdfjsLike> {
  pdfjsPromise ??= (async () => {
    const pdfjs = await import('pdfjs-dist')
    // Bundled, version-matched pdf.js worker. No CDN, so offline PWA/TWA keeps working.
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
    return pdfjs as unknown as PdfjsLike
  })()
  return pdfjsPromise
}

scope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const post = (res: WorkerResponse) => scope.postMessage(res)
  try {
    await handleWorkerRequest(await loadPdfjs(), event.data, post)
  } catch {
    post({ type: 'result', id: event.data?.id ?? -1, result: { ok: false, code: 'unavailable', error: 'PDF reading is not available in this browser. Paste the COA text instead.' } })
  }
}
