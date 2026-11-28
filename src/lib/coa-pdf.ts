// Browser-only PDF text extraction shared by the COA decoder and the batch analyzer.
// A short text layer means the file is probably a scan. We do not OCR it.

export const SCANNED_PDF_MIN_NON_WS_CHARS = 40

async function openPdf(data: ArrayBuffer) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = `/pdf-workers/pdf.worker-${pdfjs.version}.min.mjs`
  return pdfjs.getDocument({ data })
}

export async function extractPdfText(source: File | ArrayBuffer): Promise<{ text: string; nonWsCount: number }> {
  // PDF.js transfers the buffer to its worker. Keep the caller's copy for preview.
  const data = source instanceof ArrayBuffer ? source.slice(0) : await source.arrayBuffer()
  const task = await openPdf(data)
  try {
    const doc = await task.promise
    const pages: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      pages.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '))
    }
    const text = pages.join('\n').trim()
    return { text, nonWsCount: text.replace(/\s+/g, '').length }
  } finally {
    await task.destroy()
  }
}

export async function renderPdfFirstPage(data: ArrayBuffer, canvas: HTMLCanvasElement): Promise<void> {
  const canvasContext = canvas.getContext('2d')
  if (!canvasContext) return

  const task = await openPdf(data.slice(0))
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
