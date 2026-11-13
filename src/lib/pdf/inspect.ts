import { loadPdfLibDoc } from './common'

export interface PageDimensionInfo {
  pageNumber: number
  widthPt: number
  heightPt: number
  widthMm: number
  heightMm: number
  rotation: number
}

export interface PdfInspectionReport {
  fileName: string
  fileSize: number
  pageCount: number
  title: string
  author: string
  subject: string
  creator: string
  producer: string
  pages: PageDimensionInfo[]
}

const PT_TO_MM = 25.4 / 72

export async function inspectPdf(file: File): Promise<PdfInspectionReport> {
  const doc = await loadPdfLibDoc(file)
  const pages = doc.getPages().map((page, idx) => {
    const { width, height } = page.getSize()
    return {
      pageNumber: idx + 1,
      widthPt: Math.round(width * 10) / 10,
      heightPt: Math.round(height * 10) / 10,
      widthMm: Math.round(width * PT_TO_MM),
      heightMm: Math.round(height * PT_TO_MM),
      rotation: page.getRotation().angle,
    }
  })

  return {
    fileName: file.name,
    fileSize: file.size,
    pageCount: doc.getPageCount(),
    title: doc.getTitle() ?? '',
    author: doc.getAuthor() ?? '',
    subject: doc.getSubject() ?? '',
    creator: doc.getCreator() ?? '',
    producer: doc.getProducer() ?? '',
    pages,
  }
}
