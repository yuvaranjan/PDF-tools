import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export interface CropInsets {
  top: number // 0..0.45 fraction
  right: number
  bottom: number
  left: number
}

export async function cropPdfPages(
  file: File,
  insets: CropInsets,
  scope: 'all' | 'current',
  currentPage: number,
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  const pages = doc.getPages()

  pages.forEach((page, idx) => {
    if (scope === 'current' && idx + 1 !== currentPage) return
    const { x, y, width, height } = page.getMediaBox()
    const newX = x + width * insets.left
    const newY = y + height * insets.bottom
    const newW = Math.max(20, width * (1 - insets.left - insets.right))
    const newH = Math.max(20, height * (1 - insets.top - insets.bottom))
    page.setCropBox(newX, newY, newW, newH)
    page.setMediaBox(newX, newY, newW, newH)
  })

  return pdfBytesToBlob(await doc.save())
}
