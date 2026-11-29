import { describe, expect, it } from 'vitest'
import { MAX_COA_FILE_BYTES, hasPdfMagicBytes, validateCoaFile, validatePdfBuffer } from './coa-validation'

const bytes = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer

describe('validateCoaFile', () => {
  it('rejects 0-byte files', () => {
    expect(validateCoaFile({ name: 'a.pdf', size: 0, type: 'application/pdf' })).toMatchObject({ ok: false, code: 'empty' })
  })
  it('rejects files over the cap', () => {
    const r = validateCoaFile({ name: 'a.pdf', size: MAX_COA_FILE_BYTES + 1, type: 'application/pdf' })
    expect(r).toMatchObject({ ok: false, code: 'too_large' })
  })
  it('accepts exactly the cap', () => {
    expect(validateCoaFile({ name: 'a.pdf', size: MAX_COA_FILE_BYTES, type: 'application/pdf' })).toEqual({ ok: true, kind: 'pdf' })
  })
  it('rejects wrong extension / MIME', () => {
    expect(validateCoaFile({ name: 'a.docx', size: 10, type: 'application/msword' })).toMatchObject({ ok: false, code: 'unsupported_type' })
    expect(validateCoaFile({ name: 'a.pdf', size: 10, type: 'image/png' })).toMatchObject({ ok: false, code: 'unsupported_type' })
    expect(validateCoaFile({ name: 'a.exe', size: 10, type: '' })).toMatchObject({ ok: false, code: 'unsupported_type' })
  })
  it('accepts pdf with neutral MIME and text files', () => {
    expect(validateCoaFile({ name: 'A.PDF', size: 10, type: '' })).toEqual({ ok: true, kind: 'pdf' })
    expect(validateCoaFile({ name: 'a.txt', size: 10, type: 'text/plain' })).toEqual({ ok: true, kind: 'text' })
  })
})

describe('magic bytes', () => {
  it('accepts a %PDF- header', () => {
    expect(hasPdfMagicBytes(bytes('%PDF-1.7\n...'))).toBe(true)
    expect(validatePdfBuffer(bytes('%PDF-1.4'))).toEqual({ ok: true, kind: 'pdf' })
  })
  it('rejects renamed non-PDFs and short buffers', () => {
    expect(hasPdfMagicBytes(bytes('PK\u0003\u0004zip'))).toBe(false)
    expect(hasPdfMagicBytes(bytes('%PDF'))).toBe(false)
    expect(validatePdfBuffer(bytes('<html>'), 'x.pdf')).toMatchObject({ ok: false, code: 'not_pdf' })
    expect(validatePdfBuffer(new ArrayBuffer(0))).toMatchObject({ ok: false, code: 'empty' })
  })
})
