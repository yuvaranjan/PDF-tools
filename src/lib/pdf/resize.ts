import { PDFDocument, PageSizes } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob, yieldToMain } from './common'

export type StandardPageSize = 'a4' | 'letter' | 'legal'
export type ResizeOrientation = 'auto' | 'portrait' | 'landscape'

export interface ResizeOptions {
  size: StandardPageSize
  orientation: ResizeOrientation
  marginPt: number
}

const SIZE_MAP: Record<StandardPageSize, [number, number]> = {
  a4: PageSizes.A4,
  letter: PageSizes.Letter,
  legal: PageSizes.Legal,
}

export async function resizePdfPages(
  file: File,
  options: ResizeOptions,
): Promise<Blob> {
  const src = await loadPdfLibDoc(file)
  const out = await PDFDocument.create()
  const [baseW, baseH] = SIZE_MAP[options.size]
  const total = src.getPageCount()

  for (let i = 0; i < total; i++) {
    const srcPage = src.getPage(i)
    const { width: srcW, height: srcH } = srcPage.getSize()
    const embedded = await out.embedPage(srcPage)

    const useLandscape =
      options.orientation === 'landscape' ||
      (options.orientation === 'auto' && srcW > srcH)
    const targetW = useLandscape ? baseH : baseW
    const targetH = useLandscape ? baseW : baseH

    const page = out.addPage([targetW, targetH])
    const availW = Math.max(20, targetW - options.marginPt * 2)
    const availH = Math.max(20, targetH - options.marginPt * 2)
    const scale = Math.min(availW / srcW, availH / srcH)
    const drawW = srcW * scale
    const drawH = srcH * scale

    page.drawPage(embedded, {
      x: (targetW - drawW) / 2,
      y: (targetH - drawH) / 2,
      width: drawW,
      height: drawH,
    })

    if (i % 8 === 7) await yieldToMain()
  }

  return pdfBytesToBlob(await out.save())
}
