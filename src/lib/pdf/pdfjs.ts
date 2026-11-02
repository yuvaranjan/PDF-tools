import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

export async function loadPdfDocument(file: File): Promise<PDFDocumentProxy> {
  const data = new Uint8Array(await file.arrayBuffer())
  try {
    const task = pdfjsLib.getDocument({ data })
    return await task.promise
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('password')) {
      throw new Error('This PDF is password-protected and cannot be opened here.')
    }
    throw new Error('Could not read this PDF file. It may be damaged or invalid.')
  }
}

export async function renderPageToCanvas(
  doc: PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale = 0.5,
  rotationDelta = 0,
): Promise<{ width: number; height: number }> {
  const page = await doc.getPage(pageNumber)
  const totalRotation = (page.rotate + rotationDelta) % 360
  const viewport = page.getViewport({ scale, rotation: totalRotation })
  const dpr = Math.min(window.devicePixelRatio || 1, 2)

  canvas.width = Math.floor(viewport.width * dpr)
  canvas.height = Math.floor(viewport.height * dpr)
  canvas.style.width = `${Math.floor(viewport.width)}px`
  canvas.style.height = `${Math.floor(viewport.height)}px`

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  await page.render({ canvasContext: ctx, canvas, viewport }).promise

  return { width: viewport.width, height: viewport.height }
}
