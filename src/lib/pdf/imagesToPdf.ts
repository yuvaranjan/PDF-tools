import { PDFDocument, PageSizes } from 'pdf-lib'
import { pdfBytesToBlob, yieldToMain } from './common'

export type PageSizeOption = 'a4' | 'letter' | 'fit'
export type OrientationOption = 'portrait' | 'landscape'

export interface ImagesToPdfOptions {
  pageSize: PageSizeOption
  orientation: OrientationOption
  marginPt: number
}

async function fileToPngBytes(file: File): Promise<ArrayBuffer> {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    ctx.drawImage(bitmap, 0, 0)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    )
    if (!blob) throw new Error(`Could not convert "${file.name}".`)
    return blob.arrayBuffer()
  } finally {
    bitmap.close()
  }
}

async function embedImageFile(doc: PDFDocument, file: File) {
  const lower = file.name.toLowerCase()
  const isPng = file.type === 'image/png' || lower.endsWith('.png')
  const isJpg =
    file.type === 'image/jpeg' ||
    file.type === 'image/jpg' ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg')

  if (isPng) {
    return doc.embedPng(await file.arrayBuffer())
  }
  if (isJpg) {
    return doc.embedJpg(await file.arrayBuffer())
  }
  const pngBytes = await fileToPngBytes(file)
  return doc.embedPng(pngBytes)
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
    const embedded = await embedImageFile(doc, file)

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
