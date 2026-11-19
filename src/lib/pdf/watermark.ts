import { StandardFonts, degrees, rgb } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob } from './common'
import { parsePageRanges } from './split'

export type WatermarkKind = 'text' | 'image'
export type WatermarkLayout = 'center' | 'tile'

export interface WatermarkOptions {
  kind: WatermarkKind
  text: string
  imageFile: File | null
  opacity: number
  rotation: number
  fontSize: number
  imageScale: number
  layout: WatermarkLayout
  pageRange: string
}

export async function applyWatermark(
  file: File,
  options: WatermarkOptions,
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  const totalPages = doc.getPageCount()
  const targetPages = options.pageRange.trim()
    ? new Set(parsePageRanges(options.pageRange, totalPages))
    : new Set(Array.from({ length: totalPages }, (_, i) => i + 1))

  if (targetPages.size === 0) {
    throw new Error('No pages matched the page range.')
  }

  if (options.kind === 'text') {
    const text = options.text.trim()
    if (!text) throw new Error('Enter watermark text.')
    const font = await doc.embedFont(StandardFonts.HelveticaBold)
    const textWidth = font.widthOfTextAtSize(text, options.fontSize)

    doc.getPages().forEach((page, idx) => {
      if (!targetPages.has(idx + 1)) return
      const { width, height } = page.getSize()
      const color = rgb(0.35, 0.35, 0.35)

      if (options.layout === 'center') {
        page.drawText(text, {
          x: (width - textWidth) / 2,
          y: height / 2,
          size: options.fontSize,
          font,
          color,
          opacity: options.opacity,
          rotate: degrees(options.rotation),
        })
      } else {
        const stepX = Math.max(160, textWidth + 70)
        const stepY = Math.max(130, options.fontSize * 3)
        for (let y = 40; y < height; y += stepY) {
          for (let x = 20; x < width; x += stepX) {
            page.drawText(text, {
              x,
              y,
              size: options.fontSize,
              font,
              color,
              opacity: options.opacity,
              rotate: degrees(options.rotation),
            })
          }
        }
      }
    })
  } else {
    if (!options.imageFile) throw new Error('Select a watermark image.')
    const imgBytes = await options.imageFile.arrayBuffer()
    const isPng =
      options.imageFile.type === 'image/png' ||
      options.imageFile.name.toLowerCase().endsWith('.png')
    const embedded = isPng
      ? await doc.embedPng(imgBytes)
      : await doc.embedJpg(imgBytes)

    doc.getPages().forEach((page, idx) => {
      if (!targetPages.has(idx + 1)) return
      const { width, height } = page.getSize()
      const drawW = Math.min(width * options.imageScale, embedded.width)
      const drawH = (drawW / embedded.width) * embedded.height

      if (options.layout === 'center') {
        page.drawImage(embedded, {
          x: (width - drawW) / 2,
          y: (height - drawH) / 2,
          width: drawW,
          height: drawH,
          opacity: options.opacity,
          rotate: degrees(options.rotation),
        })
      } else {
        const stepX = Math.max(140, drawW + 50)
        const stepY = Math.max(140, drawH + 50)
        for (let y = 20; y < height; y += stepY) {
          for (let x = 20; x < width; x += stepX) {
            page.drawImage(embedded, {
              x,
              y,
              width: drawW,
              height: drawH,
              opacity: options.opacity,
              rotate: degrees(options.rotation),
            })
          }
        }
      }
    })
  }

  return pdfBytesToBlob(await doc.save())
}
