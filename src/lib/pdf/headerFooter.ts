import { StandardFonts, rgb } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export interface HeaderFooterOptions {
  headerLeft: string
  headerCenter: string
  headerRight: string
  footerLeft: string
  footerCenter: string
  footerRight: string
  fontSize: number
  margin: number
}

function resolveTokens(template: string, page: number, total: number, dateStr: string): string {
  return template
    .replace(/\{page\}/gi, String(page))
    .replace(/\{total\}/gi, String(total))
    .replace(/\{date\}/gi, dateStr)
}

export async function applyHeaderFooter(
  file: File,
  options: HeaderFooterOptions,
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const pages = doc.getPages()
  const total = pages.length
  const dateStr = new Date().toISOString().slice(0, 10)
  const color = rgb(0.22, 0.22, 0.22)

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize()
    const p = idx + 1

    const slots: { text: string; xAlign: 'left' | 'center' | 'right'; yPos: 'top' | 'bottom' }[] = [
      { text: resolveTokens(options.headerLeft, p, total, dateStr), xAlign: 'left', yPos: 'top' },
      { text: resolveTokens(options.headerCenter, p, total, dateStr), xAlign: 'center', yPos: 'top' },
      { text: resolveTokens(options.headerRight, p, total, dateStr), xAlign: 'right', yPos: 'top' },
      { text: resolveTokens(options.footerLeft, p, total, dateStr), xAlign: 'left', yPos: 'bottom' },
      { text: resolveTokens(options.footerCenter, p, total, dateStr), xAlign: 'center', yPos: 'bottom' },
      { text: resolveTokens(options.footerRight, p, total, dateStr), xAlign: 'right', yPos: 'bottom' },
    ]

    for (const slot of slots) {
      const value = slot.text.trim()
      if (!value) continue
      const tw = font.widthOfTextAtSize(value, options.fontSize)
      let x = options.margin
      if (slot.xAlign === 'center') x = (width - tw) / 2
      else if (slot.xAlign === 'right') x = width - tw - options.margin

      const y =
        slot.yPos === 'top'
          ? height - options.margin - options.fontSize
          : options.margin

      page.drawText(value, {
        x: Math.max(8, x),
        y: Math.max(8, y),
        size: options.fontSize,
        font,
        color,
      })
    }
  })

  return pdfBytesToBlob(await doc.save())
}
