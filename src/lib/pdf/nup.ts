import { PDFDocument, PageSizes, rgb } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob, yieldToMain } from './common'

export type NUpCount = 2 | 4 | 6
export type SheetSize = 'a4' | 'letter'

export interface NUpOptions {
  pagesPerSheet: NUpCount
  sheetSize: SheetSize
  marginPt: number
  gapPt: number
  drawBorder?: boolean
}

function getGrid(count: NUpCount): { cols: number; rows: number; landscape: boolean } {
  if (count === 2) return { cols: 2, rows: 1, landscape: true }
  if (count === 4) return { cols: 2, rows: 2, landscape: false }
  return { cols: 3, rows: 2, landscape: true }
}

export async function createNUpPdf(file: File, options: NUpOptions): Promise<Blob> {
  const src = await loadPdfLibDoc(file)
  const out = await PDFDocument.create()
  const [baseW, baseH] =
    options.sheetSize === 'letter' ? PageSizes.Letter : PageSizes.A4
  const { cols, rows, landscape } = getGrid(options.pagesPerSheet)
  const sheetW = landscape ? baseH : baseW
  const sheetH = landscape ? baseW : baseH

  const cellW = (sheetW - options.marginPt * 2 - options.gapPt * (cols - 1)) / cols
  const cellH = (sheetH - options.marginPt * 2 - options.gapPt * (rows - 1)) / rows

  const srcPages = src.getPages()
  for (let i = 0; i < srcPages.length; i += options.pagesPerSheet) {
    const sheet = out.addPage([sheetW, sheetH])
    const chunk = srcPages.slice(i, i + options.pagesPerSheet)

    for (let j = 0; j < chunk.length; j++) {
      const srcPage = chunk[j]
      const embedded = await out.embedPage(srcPage)
      const { width: srcW, height: srcH } = srcPage.getSize()

      const col = j % cols
      const row = Math.floor(j / cols)
      const cellX = options.marginPt + col * (cellW + options.gapPt)
      const cellY = sheetH - options.marginPt - (row + 1) * cellH - row * options.gapPt

      const scale = Math.min(cellW / srcW, cellH / srcH)
      const drawW = srcW * scale
      const drawH = srcH * scale

      sheet.drawPage(embedded, {
        x: cellX + (cellW - drawW) / 2,
        y: cellY + (cellH - drawH) / 2,
        width: drawW,
        height: drawH,
      })

      if (options.drawBorder) {
        sheet.drawRectangle({
          x: cellX,
          y: cellY,
          width: cellW,
          height: cellH,
          borderColor: rgb(0.75, 0.75, 0.75),
          borderWidth: 0.5,
        })
      }
    }
    await yieldToMain()
  }

  return pdfBytesToBlob(await out.save())
}
