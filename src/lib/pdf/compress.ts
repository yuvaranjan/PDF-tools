import { PDFDocument } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob, yieldToMain } from './common'
import { loadPdfDocument } from './pdfjs'

export type CompressPreset = 'clean' | 'light' | 'balanced' | 'strong'

const RASTER_SETTINGS: Record<
  Exclude<CompressPreset, 'clean'>,
  { scale: number; quality: number }
> = {
  light: { scale: 1.5, quality: 0.82 },
  balanced: { scale: 1.2, quality: 0.65 },
  strong: { scale: 0.95, quality: 0.45 },
}

export async function compressPdf(
  file: File,
  preset: CompressPreset,
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  if (preset === 'clean') {
    onProgress?.(1, 1)
    const doc = await loadPdfLibDoc(file)
    doc.setTitle('')
    doc.setAuthor('')
    doc.setSubject('')
    doc.setKeywords([])
    doc.setCreator('')
    doc.setProducer('')
    const bytes = await doc.save({ useObjectStreams: true })
    return pdfBytesToBlob(bytes)
  }

  const { scale, quality } = RASTER_SETTINGS[preset]
  const srcDoc = await loadPdfDocument(file)
  try {
    const out = await PDFDocument.create()
    const total = srcDoc.numPages

    for (let p = 1; p <= total; p++) {
      onProgress?.(p, total)
      const page = await srcDoc.getPage(p)
      const baseViewport = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(viewport.width))
      canvas.height = Math.max(1, Math.floor(viewport.height))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D context unavailable')

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, canvas, viewport }).promise

      const jpgBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality),
      )
      canvas.width = 0
      canvas.height = 0
      if (!jpgBlob) throw new Error(`Failed to compress page ${p}.`)

      const jpgBytes = await jpgBlob.arrayBuffer()
      const embedded = await out.embedJpg(jpgBytes)
      const outPage = out.addPage([baseViewport.width, baseViewport.height])
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      })

      await yieldToMain()
    }

    const bytes = await out.save({ useObjectStreams: true })
    return pdfBytesToBlob(bytes)
  } finally {
    srcDoc.destroy()
  }
}
