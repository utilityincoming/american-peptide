import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const manifest = require.resolve('pdfjs-dist/package.json')
const { version } = JSON.parse(await readFile(manifest, 'utf8'))
const worker = require.resolve('pdfjs-dist/build/pdf.worker.min.mjs')
const destination = fileURLToPath(new URL('../public/pdf-workers/', import.meta.url))
await mkdir(destination, { recursive: true })
await copyFile(worker, join(destination, `pdf.worker-${version}.min.mjs`))
