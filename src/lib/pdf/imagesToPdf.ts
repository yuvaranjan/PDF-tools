import { PDFDocument, PageSizes } from 'pdf-lib'
import { pdfBytesToBlob, yieldToMain } from './common'

export type PageSizeOption = 'a4' | 'letter' | 'fit'
export type OrientationOption = 'portrait' | 'landscape'

export interface ImagesToPdfOptions {
  pageSize: PageSizeOption
  orientation: OrientationOption
  marginPt: number
}

export async function imagesToPdf(
  files: File[],
  options: ImagesToPdfOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  if (files.length === 0) throw new Error('Select at least one image.')

  const doc = await PDFDocument.create()

  for (let i = 0; i < files.length; i++) {
    onProgress?.(i + 1, files.length)
    const file = files[i]
    const bytes = await file.arrayBuffer()
    const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')
    const embedded = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes)

    const imgW = embedded.width
    const imgH = embedded.height

    let pageW: number
    let pageH: number
    if (options.pageSize === 'fit') {
      pageW = imgW + options.marginPt * 2
      pageH = imgH + options.marginPt * 2
    } else {
      const [baseW, baseH] =
        options.pageSize === 'letter' ? PageSizes.Letter : PageSizes.A4
      if (options.orientation === 'landscape') {
        pageW = baseH
        pageH = baseW
      } else {
        pageW = baseW
        pageH = baseH
      }
    }

    const page = doc.addPage([pageW, pageH])
    const availW = Math.max(10, pageW - options.marginPt * 2)
    const availH = Math.max(10, pageH - options.marginPt * 2)
    const scale = Math.min(availW / imgW, availH / imgH)
    const drawW = imgW * scale
    const drawH = imgH * scale

    page.drawImage(embedded, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    })

    await yieldToMain()
  }

  return pdfBytesToBlob(await doc.save())
}
