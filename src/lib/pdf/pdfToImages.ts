import JSZip from 'jszip'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { stripExtension } from '../../utils/format'
import { yieldToMain } from './common'

export type ImageExportFormat = 'png' | 'jpeg'

export interface PdfToImagesOptions {
  format: ImageExportFormat
  scale: number
  quality: number
}

export async function exportPdfToImages(
  doc: PDFDocumentProxy,
  filename: string,
  options: PdfToImagesOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<{ blob: Blob; outputName: string }> {
  const total = doc.numPages
  const base = stripExtension(filename)
  const mime = options.format === 'png' ? 'image/png' : 'image/jpeg'
  const ext = options.format === 'png' ? 'png' : 'jpg'

  const renderPageBlob = async (pageNum: number): Promise<Blob> => {
    const page = await doc.getPage(pageNum)
    const viewport = page.getViewport({ scale: options.scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')

    if (options.format === 'jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }

    await page.render({ canvasContext: ctx, canvas, viewport }).promise
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, options.quality),
    )
    canvas.width = 0
    canvas.height = 0
    if (!blob) throw new Error(`Failed to render page ${pageNum}.`)
    return blob
  }

  if (total === 1) {
    onProgress?.(1, 1)
    const blob = await renderPageBlob(1)
    return { blob, outputName: `${base}.${ext}` }
  }

  const zip = new JSZip()
  const padWidth = String(total).length
  for (let p = 1; p <= total; p++) {
    onProgress?.(p, total)
    const blob = await renderPageBlob(p)
    const numStr = String(p).padStart(padWidth, '0')
    zip.file(`${base}_page_${numStr}.${ext}`, blob)
    await yieldToMain()
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' })
  return { blob: zipBlob, outputName: `${base}_images.zip` }
}
