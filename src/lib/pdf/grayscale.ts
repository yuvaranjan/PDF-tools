import { PDFDocument } from 'pdf-lib'
import { pdfBytesToBlob, yieldToMain } from './common'
import { loadPdfDocument } from './pdfjs'

export type GrayscaleMode = 'grayscale' | 'bw'

export async function convertPdfGrayscale(
  file: File,
  mode: GrayscaleMode,
  threshold = 175,
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  const srcDoc = await loadPdfDocument(file)
  try {
    const out = await PDFDocument.create()
    const total = srcDoc.numPages

    for (let p = 1; p <= total; p++) {
      onProgress?.(p, total)
      const page = await srcDoc.getPage(p)
      const baseVp = page.getViewport({ scale: 1 })
      const vp = page.getViewport({ scale: 1.5 })

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(vp.width))
      canvas.height = Math.max(1, Math.floor(vp.height))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D context unavailable')

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imgData.data
      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
        const val = mode === 'bw' ? (lum >= threshold ? 255 : 0) : Math.round(lum)
        data[i] = val
        data[i + 1] = val
        data[i + 2] = val
      }
      ctx.putImageData(imgData, 0, 0)

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.85),
      )
      canvas.width = 0
      canvas.height = 0
      if (!blob) throw new Error(`Failed to process page ${p}.`)

      const embedded = await out.embedJpg(await blob.arrayBuffer())
      const outPage = out.addPage([baseVp.width, baseVp.height])
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseVp.width,
        height: baseVp.height,
      })

      await yieldToMain()
    }

    return pdfBytesToBlob(await out.save({ useObjectStreams: true }))
  } finally {
    srcDoc.destroy()
  }
}
