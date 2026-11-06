import { PDFDocument } from 'pdf-lib'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { loadPdfLibDoc, pdfBytesToBlob, yieldToMain } from './common'

export async function detectBlankPages(
  doc: PDFDocumentProxy,
  maxNonWhiteRatio = 0.005,
  onProgress?: (current: number, total: number) => void,
): Promise<number[]> {
  const blanks: number[] = []
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  for (let p = 1; p <= doc.numPages; p++) {
    onProgress?.(p, doc.numPages)
    const page = await doc.getPage(p)
    const vp = page.getViewport({ scale: 0.3 })
    canvas.width = Math.max(1, Math.floor(vp.width))
    canvas.height = Math.max(1, Math.floor(vp.height))

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let nonWhite = 0
    const totalPixels = canvas.width * canvas.height
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
        nonWhite++
      }
    }
    if (nonWhite / totalPixels <= maxNonWhiteRatio) {
      blanks.push(p)
    }
    await yieldToMain()
  }

  canvas.width = 0
  canvas.height = 0
  return blanks
}

export async function removePagesFromPdf(
  file: File,
  pagesToRemove: Set<number>,
): Promise<Blob> {
  const src = await loadPdfLibDoc(file)
  const keepIndices = src
    .getPageIndices()
    .filter((idx) => !pagesToRemove.has(idx + 1))

  if (keepIndices.length === 0) {
    throw new Error('Cannot remove every page from the PDF.')
  }

  const out = await PDFDocument.create()
  const copied = await out.copyPages(src, keepIndices)
  for (const p of copied) out.addPage(p)
  return pdfBytesToBlob(await out.save())
}
