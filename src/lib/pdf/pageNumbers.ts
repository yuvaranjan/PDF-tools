import { StandardFonts, rgb } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export type NumberPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

export type NumberFormat = 'plain' | 'of' | 'page'

export interface PageNumbersOptions {
  position: NumberPosition
  format: NumberFormat
  startNumber: number
  fontSize: number
  margin: number
}

function formatLabel(format: NumberFormat, current: number, total: number): string {
  if (format === 'of') return `${current} / ${total}`
  if (format === 'page') return `Page ${current}`
  return String(current)
}

export async function addPageNumbers(
  file: File,
  options: PageNumbersOptions,
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const pages = doc.getPages()
  const total = pages.length

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize()
    const num = options.startNumber + idx
    const label = formatLabel(options.format, num, options.startNumber + total - 1)
    const textWidth = font.widthOfTextAtSize(label, options.fontSize)

    const [vertical, horizontal] = options.position.split('-') as [
      'top' | 'bottom',
      'left' | 'center' | 'right',
    ]

    let x = options.margin
    if (horizontal === 'center') x = (width - textWidth) / 2
    else if (horizontal === 'right') x = width - textWidth - options.margin

    const y =
      vertical === 'top'
        ? height - options.margin - options.fontSize
        : options.margin

    page.drawText(label, {
      x: Math.max(8, x),
      y: Math.max(8, y),
      size: options.fontSize,
      font,
      color: rgb(0.2, 0.2, 0.2),
    })
  })

  return pdfBytesToBlob(await doc.save())
}
