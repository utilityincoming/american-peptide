// Client-side guards run before a COA file's bytes reach the PDF worker.
// Pure functions: no DOM, no pdfjs, safe to unit test in node.

export const MAX_COA_FILE_BYTES = 10 * 1024 * 1024
export const MAX_COA_PAGES = 20
export const COA_EXTRACTION_TIMEOUT_MS = 15_000
/** Fewer non-whitespace characters than this means the PDF is probably a scan. */
export const SCANNED_PDF_MIN_NON_WS_CHARS = 40

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] // "%PDF-"
const PDF_MIMES = new Set(['application/pdf', 'application/x-pdf'])
// Browsers often report '' or octet-stream for files from some OS pickers.
const NEUTRAL_MIMES = new Set(['', 'application/octet-stream', 'binary/octet-stream'])

export type CoaFileKind = 'pdf' | 'text'

export type CoaValidationCode = 'empty' | 'too_large' | 'unsupported_type' | 'not_pdf'

export type CoaValidation =
  | { ok: true; kind: CoaFileKind }
  | { ok: false; code: CoaValidationCode; error: string }

export interface CoaFileLike {
  name: string
  size: number
  type: string
}

function formatMb(bytes: number): string {
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`
}

/** Size + extension/MIME check. Call before reading the file's bytes. */
export function validateCoaFile(file: CoaFileLike): CoaValidation {
  if (file.size <= 0) {
    return { ok: false, code: 'empty', error: `${file.name || 'That file'} is empty (0 bytes). Choose the COA file again.` }
  }
  if (file.size > MAX_COA_FILE_BYTES) {
    return {
      ok: false,
      code: 'too_large',
      error: `${file.name || 'That file'} is ${formatMb(file.size)}. COA files are limited to ${formatMb(MAX_COA_FILE_BYTES)}. Export a smaller PDF or paste the text.`,
    }
  }
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  const pdfExt = name.endsWith('.pdf')
  const txtExt = name.endsWith('.txt')
  if (pdfExt && (PDF_MIMES.has(type) || NEUTRAL_MIMES.has(type))) return { ok: true, kind: 'pdf' }
  if (!pdfExt && !txtExt && PDF_MIMES.has(type)) return { ok: true, kind: 'pdf' }
  if (txtExt && (type === 'text/plain' || NEUTRAL_MIMES.has(type))) return { ok: true, kind: 'text' }
  return {
    ok: false,
    code: 'unsupported_type',
    error: `${file.name || 'That file'} is not a PDF or plain-text COA. Upload a .pdf or .txt file, or paste the text.`,
  }
}

/** True when the first five bytes are "%PDF-". */
export function hasPdfMagicBytes(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < PDF_MAGIC.length) return false
  const head = new Uint8Array(buffer, 0, PDF_MAGIC.length)
  return PDF_MAGIC.every((byte, i) => head[i] === byte)
}

/** Magic-byte check on the bytes actually read. Catches renamed non-PDF files. */
export function validatePdfBuffer(buffer: ArrayBuffer, name = 'That file'): CoaValidation {
  if (buffer.byteLength === 0) return { ok: false, code: 'empty', error: `${name} is empty (0 bytes).` }
  if (buffer.byteLength > MAX_COA_FILE_BYTES) {
    return { ok: false, code: 'too_large', error: `${name} is larger than ${formatMb(MAX_COA_FILE_BYTES)}.` }
  }
  if (!hasPdfMagicBytes(buffer)) {
    return {
      ok: false,
      code: 'not_pdf',
      error: `${name} is named like a PDF but is not one (missing the %PDF- header). It may be renamed or damaged. Re-export it as a PDF or paste the text.`,
    }
  }
  return { ok: true, kind: 'pdf' }
}
