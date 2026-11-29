// Browser-only PDF helpers shared by the COA decoder and the batch analyzer.
// Text extraction runs in a dedicated worker (src/lib/coa-pdf-client.ts).
// Only the scanned-page preview renders here, because it needs a <canvas>.

export { SCANNED_PDF_MIN_NON_WS_CHARS } from './coa-validation'
export { extractPdfTextInWorker } from './coa-pdf-client'

export async function renderPdfFirstPage(data: ArrayBuffer, canvas: HTMLCanvasElement): Promise<void> {
  const canvasContext = canvas.getContext('2d')
  if (!canvasContext) return

  const pdfjs = await import('pdfjs-dist')
  // Bundled, version-matched pdf.js worker; no external CDN.
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const task = pdfjs.getDocument({ data: data.slice(0) })
  try {
    const doc = await task.promise
    const page = await doc.getPage(1)
    const baseViewport = page.getViewport({ scale: 1 })
    const scale = Math.min(2.0, Math.max(1.1, 760 / Math.max(1, baseViewport.width)))
    const viewport = page.getViewport({ scale })
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    await page.render({ canvasContext, canvas, viewport }).promise
  } finally {
    await task.destroy()
  }
}
