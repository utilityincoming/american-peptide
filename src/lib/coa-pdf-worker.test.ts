import { afterEach, describe, expect, it, vi } from 'vitest'
import { extractWithPdfjs, handleWorkerRequest, type PdfjsLike, type WorkerResponse } from './coa-pdf-protocol'
import { extractPdfTextInWorker, type WorkerLike } from './coa-pdf-client'

const LONG = 'Purity HPLC 99.2% Mass 1419.5 Da Lot BPC-157-0425 Endotoxin <1 EU/mg'
const pdfBuf = () => new TextEncoder().encode('%PDF-1.7 fake').buffer as ArrayBuffer

function mockPdfjs(pages: string[] | Error, destroy = vi.fn(async () => {})): PdfjsLike & { destroy: typeof destroy } {
  return {
    destroy,
    getDocument: () => ({
      destroy,
      promise:
        pages instanceof Error
          ? Promise.reject(pages)
          : Promise.resolve({
              numPages: pages.length,
              getPage: async (n: number) => ({ getTextContent: async () => ({ items: [{ str: pages[n - 1] }, { notText: 1 }] }) }),
            }),
    }),
  }
}

describe('extractWithPdfjs', () => {
  it('extracts multi-page text with progress and destroys the task', async () => {
    const pdfjs = mockPdfjs([LONG, 'page two'])
    const progress: number[] = []
    const r = await extractWithPdfjs(pdfjs, pdfBuf(), { onProgress: (p) => progress.push(p) })
    expect(r).toMatchObject({ ok: true, pages: 2 })
    if (r.ok) expect(r.text).toContain('page two')
    expect(progress).toEqual([1, 2])
    expect(pdfjs.destroy).toHaveBeenCalled()
  })
  it('enforces the page limit without reading pages', async () => {
    const r = await extractWithPdfjs(mockPdfjs(Array(21).fill(LONG)), pdfBuf(), { maxPages: 20 })
    expect(r).toMatchObject({ ok: false, code: 'too_many_pages', totalPages: 21 })
  })
  it('detects scanned / empty-text PDFs', async () => {
    expect(await extractWithPdfjs(mockPdfjs(['', '  ']), pdfBuf())).toMatchObject({ ok: false, code: 'scanned' })
  })
  it('classifies encrypted and corrupt PDFs', async () => {
    const pw = Object.assign(new Error('pw'), { name: 'PasswordException' })
    expect(await extractWithPdfjs(mockPdfjs(pw), pdfBuf())).toMatchObject({ code: 'encrypted' })
    const bad = Object.assign(new Error('bad'), { name: 'InvalidPDFException' })
    expect(await extractWithPdfjs(mockPdfjs(bad), pdfBuf())).toMatchObject({ code: 'corrupt' })
  })
})

describe('handleWorkerRequest', () => {
  it('posts progress then exactly one result with the request id', async () => {
    const out: WorkerResponse[] = []
    await handleWorkerRequest(mockPdfjs([LONG]), { type: 'extract', id: 7, buffer: pdfBuf(), maxPages: 20 }, (m) => out.push(m))
    expect(out.map((m) => m.type)).toEqual(['progress', 'result'])
    expect(out.every((m) => m.id === 7)).toBe(true)
  })
  it('rejects malformed messages', async () => {
    const out: WorkerResponse[] = []
    await handleWorkerRequest(mockPdfjs([LONG]), { type: 'nope' } as never, (m) => out.push(m))
    expect(out[0]).toMatchObject({ type: 'result', result: { ok: false, code: 'invalid' } })
  })
})

class FakeWorker implements WorkerLike {
  onmessage: WorkerLike['onmessage'] = null
  onerror: WorkerLike['onerror'] = null
  terminate = vi.fn()
  posted: { msg: unknown; transfer: Transferable[] }[] = []
  constructor(private respond?: (w: FakeWorker, id: number) => void) {}
  postMessage(msg: { id: number }, transfer: Transferable[]) {
    this.posted.push({ msg, transfer })
    this.respond?.(this, msg.id)
  }
  emit(data: WorkerResponse) {
    this.onmessage?.({ data } as MessageEvent<WorkerResponse>)
  }
}

describe('extractPdfTextInWorker', () => {
  afterEach(() => vi.useRealTimers())

  it('transfers the buffer, relays progress, resolves and terminates', async () => {
    const w = new FakeWorker((w, id) => {
      queueMicrotask(() => {
        w.emit({ type: 'progress', id: id + 999, page: 9, total: 9 }) // foreign id ignored
        w.emit({ type: 'progress', id, page: 1, total: 1 })
        w.emit({ type: 'result', id, result: { ok: true, text: LONG, nonWsCount: 50, pages: 1, totalPages: 1 } })
      })
    })
    const buf = pdfBuf()
    const progress: number[] = []
    const r = await extractPdfTextInWorker(buf, { createWorker: () => w, onProgress: (p) => progress.push(p) })
    expect(r.ok).toBe(true)
    expect(w.posted[0].transfer).toEqual([buf])
    expect(progress).toEqual([1])
    expect(w.terminate).toHaveBeenCalledTimes(1)
  })

  it('times out and terminates a hung worker', async () => {
    vi.useFakeTimers()
    const w = new FakeWorker()
    const p = extractPdfTextInWorker(pdfBuf(), { createWorker: () => w, timeoutMs: 15_000 })
    await vi.advanceTimersByTimeAsync(15_000)
    expect(await p).toMatchObject({ ok: false, code: 'timeout' })
    expect(w.terminate).toHaveBeenCalled()
    expect(w.onmessage).toBeNull()
  })

  it('cancels via AbortSignal and terminates', async () => {
    const w = new FakeWorker()
    const ac = new AbortController()
    const p = extractPdfTextInWorker(pdfBuf(), { createWorker: () => w, signal: ac.signal })
    ac.abort()
    expect(await p).toMatchObject({ ok: false, code: 'cancelled' })
    expect(w.terminate).toHaveBeenCalled()
  })

  it('never starts a worker for a non-PDF buffer', async () => {
    const create = vi.fn(() => new FakeWorker())
    const r = await extractPdfTextInWorker(new TextEncoder().encode('GIF89a').buffer as ArrayBuffer, { createWorker: create })
    expect(r).toMatchObject({ ok: false, code: 'corrupt' })
    expect(create).not.toHaveBeenCalled()
  })

  it('maps worker errors to unavailable', async () => {
    const w = new FakeWorker((w) => queueMicrotask(() => w.onerror?.(new Error('boom'))))
    expect(await extractPdfTextInWorker(pdfBuf(), { createWorker: () => w })).toMatchObject({ code: 'unavailable' })
  })
})
